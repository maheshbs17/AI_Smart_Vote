import base64
from uuid import uuid4

import cv2
import numpy as np
import pytest
from ai_engine.face_recognition.engine import FaceEngineResult
from ai_engine.iris_recognition.engine import IrisResult
from app.api.v1.biometrics import router
from app.core.config import get_settings
from app.core.security import decrypt_template
from app.db import get_db
from app.dependencies.auth import get_current_user
from app.main import app
from app.models import Base, User
from app.models.biometrics import BiometricTemplate
from cryptography.fernet import Fernet
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool


@pytest.fixture
def enrollment_client():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    sessions = sessionmaker(engine)
    user = User(id=str(uuid4()), role="citizen", is_active=True)
    with sessions() as db:
        db.add(User(id=user.id, role=user.role, is_active=True))
        db.commit()

    def get_test_db():
        with sessions() as session:
            yield session

    app.dependency_overrides[get_db] = get_test_db
    app.dependency_overrides[get_current_user] = lambda: user
    try:
        with TestClient(app) as client:
            yield client, sessions, user
    finally:
        app.dependency_overrides.pop(get_db)
        app.dependency_overrides.pop(get_current_user)
        engine.dispose()


def image_payload() -> str:
    frame = np.random.default_rng(123).integers(60, 180, size=(200, 200, 3), dtype=np.uint8)
    ok, encoded = cv2.imencode(".png", frame)
    assert ok
    return base64.b64encode(encoded.tobytes()).decode("ascii")


def test_enrollment_requires_real_citizen_consent_and_configuration(enrollment_client, monkeypatch):
    client, sessions, user = enrollment_client
    sample = {"imageBase64": image_payload()}
    url = "/api/v1/biometrics/enrollment"
    user.role = "administrator"
    assert client.post(url, json={**sample, "modality": "face"}).status_code == 403
    user.role = "citizen"
    assert client.post(url, json={**sample, "modality": "face"}).json()["code"] == "BIOMETRIC_CONSENT_REQUIRED"
    assert client.post("/api/v1/consents", json={"accepted": True, "policyVersion": "2026.1"}).status_code == 200

    monkeypatch.setattr(router._face_engine, "_session", None)
    monkeypatch.setattr(router._iris_engine, "_command", None)
    for modality in ("face", "iris"):
        assert client.post(url, json={**sample, "modality": modality}).status_code == 503

    with sessions() as db:
        assert not db.scalars(select(BiometricTemplate)).all()


def test_enrollment_replaces_encrypted_templates_and_withdrawal_deletes_them(enrollment_client, monkeypatch):
    client, sessions, _ = enrollment_client
    monkeypatch.setattr(get_settings(), "template_encryption_key", Fernet.generate_key().decode("ascii"))
    embedding = np.full(512, 1 / np.sqrt(512), dtype=np.float32)
    iris_template = bytes(2048) + b"\xff" * 2048

    class FaceProvider:
        is_available = True

        def extract_embedding(self, _image, quality):
            return FaceEngineResult("passed", "Test embedding", quality, embedding=embedding, model_version="test-face")

    class IrisProvider:
        is_configured = True

        def extract_template(self, _image):
            return IrisResult("extracted", "Test iris template", iris_template, "test-iris")

    monkeypatch.setattr(router, "_face_engine", FaceProvider())
    monkeypatch.setattr(router, "_iris_engine", IrisProvider())
    assert client.post("/api/v1/consents", json={"accepted": True, "policyVersion": "2026.1"}).status_code == 200
    payload = {"imageBase64": image_payload()}
    for modality in ("face", "iris", "face"):
        res = client.post("/api/v1/biometrics/enrollment", json={**payload, "modality": modality})
        assert res.status_code == 200 and res.json()["enrolled"] is True
        assert "template" not in res.json()

    with sessions() as db:
        rows = {row.modality: row.encrypted_template for row in db.scalars(select(BiometricTemplate))}
        assert rows.keys() == {"face", "iris"}
        assert rows["face"] != embedding.tobytes()
        assert rows["iris"] != iris_template
        assert decrypt_template(rows["face"]) == embedding.tobytes()
        assert decrypt_template(rows["iris"]) == iris_template

    assert client.delete("/api/v1/biometrics").json() == {"deleted": True}
    with sessions() as db:
        assert not db.scalars(select(BiometricTemplate)).all()
    assert client.post("/api/v1/biometrics/enrollment", json={**payload, "modality": "face"}).status_code == 403
