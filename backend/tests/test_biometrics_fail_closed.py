import base64

import cv2
import numpy as np
from ai_engine.face_recognition.engine import ArcFaceEngine
from ai_engine.iris_recognition.engine import IrisEngine, compare_templates
from ai_engine.liveness_detection.engine import LivenessEngine
from ai_engine.preprocessing.image_quality import (
    assess_image_quality,
    decode_base64_image,
)
from app.core.config import get_settings


def test_biometric_engines_fail_closed_when_models_unconfigured(monkeypatch):
    for setting in ("face_model_path", "face_detector_model_path", "iris_model_path", "iris_python_path"):
        monkeypatch.setattr(get_settings(), setting, "")
    img = np.full((240, 240, 3), 128, dtype=np.uint8)

    face = ArcFaceEngine()
    assert face.is_available is False
    face_res = face.extract_embedding(img, 0.8)
    assert face_res.status == "unavailable"

    iris = IrisEngine()
    assert iris.is_configured is False
    iris_res = iris.extract_template(img)
    assert iris_res.status == "unavailable"

    liveness = LivenessEngine()
    if not liveness.is_available:
        live_res = liveness.evaluate_challenge("blink", [img])
        assert live_res.status == "unavailable"


def test_image_quality_rejects_low_resolution_and_decodes_valid_png():
    small = np.zeros((64, 64, 3), dtype=np.uint8)
    report = assess_image_quality(small)
    assert report.ok is False

    valid = np.random.randint(60, 180, (200, 200, 3), dtype=np.uint8)
    ok, buf = cv2.imencode(".png", valid)
    assert ok
    b64 = base64.b64encode(buf.tobytes()).decode("ascii")
    decoded = decode_base64_image(b64)
    assert decoded.shape[:2] == (200, 200)


def test_iris_comparison_rejects_mismatch_and_insufficient_shared_mask():
    code = bytes(2048)
    mask = b"\xff" * 2048
    assert compare_templates(code + mask, code + mask) == 0.0
    assert compare_templates(code + mask, mask + mask) == 1.0
    assert compare_templates(code + mask, code + code) == 1.0
