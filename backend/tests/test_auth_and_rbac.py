from uuid import uuid4

from app.api.v1.auth import router as auth_router
from app.core.exceptions import AppError
from app.core.permissions import UserRole
from app.db import get_db
from app.dependencies.auth import (
    get_current_user,
    get_supabase_access_token,
    get_supabase_claims,
)
from app.main import app
from app.models import Base, User
from app.models.citizen import CitizenProfile
from app.models.locations import CitizenAddress
from fastapi import Depends
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool


def make_test_client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    test_session = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

    def override_get_db():
        with test_session() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    return TestClient(app), test_session


def test_registration_uses_confirmed_supabase_email_and_rejects_self_assigned_roles(monkeypatch):
    client, test_session = make_test_client()
    user_id = str(uuid4())
    app.dependency_overrides[get_supabase_claims] = lambda: {
        "sub": user_id,
    }
    app.dependency_overrides[get_supabase_access_token] = lambda: "verified-test-token"
    monkeypatch.setattr(
        auth_router,
        "verify_supabase_email_ownership",
        lambda token, email: None,
    )
    payload = {
        "fullName": "Test Citizen",
        "dateOfBirth": "1996-05-10",
        "voterId": "ABC1234567",
        "email": " Citizen@Example.com ",
        "privacyAccepted": True,
    }
    try:
        escalation = client.post(
            "/api/v1/auth/register",
            json={**payload, "role": "election_authority"},
        )
        assert escalation.status_code == 422

        response = client.post("/api/v1/auth/register", json=payload)
        assert response.status_code == 201
        result = response.json()["user"]
        assert result["id"] == user_id
        assert result["role"] == UserRole.CITIZEN.value
        assert result["email"] == "citizen@example.com"
        assert result["contactEmail"] == "citizen@example.com"
        assert result["mobile"] is None
        assert result["electoralRollStatus"] == "pending_verification"
        with test_session() as db:
            profile = db.query(CitizenProfile).filter_by(user_id=user_id).one()
            assert profile.contact_verified is True
            assert profile.contact_email == "citizen@example.com"
            assert profile.mobile is None
    finally:
        app.dependency_overrides.clear()


def test_registration_keeps_legacy_epic_in_authorized_review_and_blocks_duplicates(monkeypatch):
    client, test_session = make_test_client()
    user_id = str(uuid4())
    app.dependency_overrides[get_supabase_claims] = lambda: {"sub": user_id}
    app.dependency_overrides[get_supabase_access_token] = lambda: "verified-test-token"
    monkeypatch.setattr(auth_router, "verify_supabase_email_ownership", lambda token, email: None)
    payload = {
        "fullName": "Synthetic Citizen",
        "dateOfBirth": "1995-02-01",
        "voterId": "OLD/12345",
        "email": "citizen@example.com",
        "mobile": "9876543211",
        "legacyEpicReviewRequested": True,
        "privacyAccepted": True,
    }
    try:
        response = client.post("/api/v1/auth/register", json=payload)
        assert response.status_code == 201
        registered = response.json()["user"]
        assert registered["mobile"] == "+919876543211"
        assert registered["legacyEpicReviewRequested"] is True
        assert registered["epicReviewStatus"] == "pending_authorized_review"
        assert registered["electoralRollStatus"] == "pending_verification"
        with test_session() as db:
            profile = db.query(CitizenProfile).filter_by(user_id=user_id).one()
            assert profile.contact_verified is True
        user_id = str(uuid4())
        duplicate = client.post(
            "/api/v1/auth/register",
            json={
                **payload,
                "voterId": "DEF1234567",
                "mobile": None,
            },
        )
        assert duplicate.status_code == 409
        assert duplicate.json()["code"] == "REGISTRATION_CONFLICT"
        duplicate_mobile = client.post(
            "/api/v1/auth/register",
            json={
                **payload,
                "voterId": "DEF1234568",
                "email": "different@example.com",
            },
        )
        assert duplicate_mobile.status_code == 409
        assert duplicate_mobile.json()["code"] == "REGISTRATION_CONFLICT"
    finally:
        app.dependency_overrides.clear()


def test_registration_rejects_invalid_profile_inputs(monkeypatch):
    client, _ = make_test_client()
    app.dependency_overrides[get_supabase_claims] = lambda: {"sub": str(uuid4())}
    app.dependency_overrides[get_supabase_access_token] = lambda: "verified-test-token"

    def unexpected_verification(token, email):
        raise AssertionError("Invalid registration reached the Supabase verifier")

    monkeypatch.setattr(auth_router, "verify_supabase_email_ownership", unexpected_verification)
    profile = {
        "fullName": "Synthetic Citizen",
        "dateOfBirth": "1995-02-01",
        "voterId": "ABC1234567",
        "privacyAccepted": True,
    }
    try:
        missing_email = client.post("/api/v1/auth/register", json=profile)
        assert missing_email.status_code == 422
        assert missing_email.json()["detail"]

        for invalid_field in (
            {"email": "not-an-email"},
            {"voterId": "NOT-AN-EPIC"},
            {"dateOfBirth": "2995-02-01"},
            {"mobile": "+12025550123"},
            {"mobile": "+911140123456"},
            {"password": "never-send-a-password"},
        ):
            response = client.post(
                "/api/v1/auth/register",
                json={**profile, "email": "citizen@example.com", **invalid_field},
            )
            assert response.status_code == 422
    finally:
        app.dependency_overrides.clear()


def test_registration_saves_manual_address_with_verified_email(monkeypatch):
    client, test_session = make_test_client()
    user_id = str(uuid4())
    app.dependency_overrides[get_supabase_claims] = lambda: {"sub": user_id}
    app.dependency_overrides[get_supabase_access_token] = lambda: "verified-test-token"
    monkeypatch.setattr(auth_router, "verify_supabase_email_ownership", lambda token, email: None)
    address = {
        "countryCode": "IN",
        "stateName": "Synthetic State",
        "districtName": "Synthetic District",
        "settlementType": "city",
        "settlementName": "Synthetic City",
        "areaType": "urban",
        "pinCode": "560001",
        "fullAddress": "10 Synthetic Street, Synthetic City",
        "locationMethod": "manual",
    }
    try:
        response = client.post(
            "/api/v1/auth/register",
            json={
                "fullName": "Synthetic Citizen",
                "dateOfBirth": "1995-02-01",
                "voterId": "ABC1234567",
                "email": "citizen@example.com",
                "privacyAccepted": True,
                "address": address,
            },
        )
        assert response.status_code == 201
        with test_session() as db:
            saved = db.query(CitizenAddress).filter_by(user_id=user_id).one()
            assert saved.state_name == "Synthetic State"
            assert saved.pin_code == "560001"
            assert saved.location_method == "manual"
    finally:
        app.dependency_overrides.clear()


def test_registration_rejects_email_without_confirmed_ownership(monkeypatch):
    client, test_session = make_test_client()
    user_id = str(uuid4())
    app.dependency_overrides[get_supabase_claims] = lambda: {"sub": user_id}
    app.dependency_overrides[get_supabase_access_token] = lambda: "verified-test-token"

    def reject_unconfirmed_email(token, email):
        assert token == "verified-test-token"
        assert email == "citizen@example.com"
        raise AppError(403, "EMAIL_VERIFICATION_REQUIRED", "Confirm this email address.")

    monkeypatch.setattr(auth_router, "verify_supabase_email_ownership", reject_unconfirmed_email)
    try:
        response = client.post(
            "/api/v1/auth/register",
            json={
                "fullName": "Synthetic Citizen",
                "dateOfBirth": "1995-02-01",
                "voterId": "ABC1234567",
                "email": " Citizen@Example.com ",
                "privacyAccepted": True,
            },
        )
        assert response.status_code == 403
        assert response.json()["code"] == "EMAIL_VERIFICATION_REQUIRED"
        with test_session() as db:
            assert db.get(User, user_id) is None
    finally:
        app.dependency_overrides.clear()


def test_confirm_email_requires_verified_supabase_email_and_persists_it(monkeypatch):
    client, test_session = make_test_client()
    user_id = str(uuid4())
    user = User(
        id=user_id,
        email=None,
        role=UserRole.CITIZEN.value,
        is_active=True,
    )
    with test_session() as db:
        db.add(user)
        db.add(
            CitizenProfile(
                user_id=user_id,
                full_name="Synthetic Citizen",
                date_of_birth="1995-02-01",
                voter_id="ABC1234567",
                mobile="+919876543211",
                contact_verified=True,
            ),
        )
        db.commit()
        db.refresh(user)
    def override_current_user(db: Session = Depends(get_db)) -> User | None:  # noqa: B008
        return db.get(User, user_id)

    app.dependency_overrides[get_current_user] = override_current_user
    app.dependency_overrides[get_supabase_access_token] = lambda: "verified-test-token"
    monkeypatch.setattr(
        auth_router,
        "verify_supabase_email_ownership",
        lambda token, email: None,
    )
    try:
        response = client.post(
            "/api/v1/auth/confirm-email",
            json={"email": "citizen@example.com"},
        )
        assert response.status_code == 200
        assert response.json()["user"]["email"] == "citizen@example.com"
        assert response.json()["user"]["contactEmail"] == "citizen@example.com"
        with test_session() as db:
            saved_user = db.get(User, user_id)
            saved_profile = db.query(CitizenProfile).filter_by(user_id=user_id).one()
            assert saved_user is not None and saved_user.email == "citizen@example.com"
            assert saved_profile.contact_email == "citizen@example.com"
    finally:
        app.dependency_overrides.clear()


def test_protected_routes_require_identity_and_enforce_server_role():
    client, test_session = make_test_client()
    with test_session() as db:
        citizen = User(
            id=str(uuid4()),
            email="citizen@example.com",
            role=UserRole.CITIZEN.value,
            is_active=True,
        )
        db.add(citizen)
        db.commit()
        db.refresh(citizen)

    try:
        unauthenticated = client.get("/api/v1/auth/me")
        assert unauthenticated.status_code == 401

        app.dependency_overrides[get_current_user] = lambda: citizen
        forbidden = client.get("/api/v1/admin/overview")
        assert forbidden.status_code == 403

        consent = client.post(
            "/api/v1/consents",
            json={"accepted": True, "policyVersion": "2026.1"},
        )
        assert consent.status_code == 200
        assert consent.json()["consentGranted"] is True
    finally:
        app.dependency_overrides.clear()
