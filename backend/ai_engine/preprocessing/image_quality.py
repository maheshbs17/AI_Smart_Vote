import base64
from dataclasses import dataclass

import cv2
import numpy as np
from app.core.config import get_settings
from app.core.exceptions import AppError


@dataclass
class ImageQualityReport:
    ok: bool
    quality_score: float
    reason: str


def decode_base64_image(image_base64: str) -> np.ndarray:
    raw_b64 = image_base64.split(",", 1)[-1].strip()
    max_bytes = get_settings().max_biometric_image_bytes
    if len(raw_b64) > 4 * ((max_bytes + 2) // 3):
        raise AppError(400, "IMAGE_SIZE_OUT_OF_BOUNDS", f"Image size exceeds {max_bytes} bytes.")
    try:
        raw_bytes = base64.b64decode(raw_b64, validate=True)
    except ValueError as exc:
        raise AppError(400, "INVALID_IMAGE_ENCODING", "Invalid base64 image payload.") from exc

    if len(raw_bytes) == 0 or len(raw_bytes) > max_bytes:
        raise AppError(
            400,
            "IMAGE_SIZE_OUT_OF_BOUNDS",
            f"Image size must be between 1 byte and {max_bytes} bytes.",
        )

    arr = np.frombuffer(raw_bytes, dtype=np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if img is None:
        raise AppError(400, "UNDECODABLE_IMAGE", "Could not decode image bytes.")
    if img.shape[0] * img.shape[1] > 8_294_400:
        raise AppError(400, "IMAGE_DIMENSIONS_OUT_OF_BOUNDS", "Use an image no larger than 8.3 megapixels.")
    return img


def assess_image_quality(img: np.ndarray) -> ImageQualityReport:
    height, width = img.shape[:2]
    if height < 160 or width < 160:
        return ImageQualityReport(
            ok=False,
            quality_score=0.0,
            reason="Image resolution is below minimum 160x160 requirement.",
        )

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    mean_brightness = float(np.mean(gray))
    if mean_brightness < 35.0 or mean_brightness > 235.0:
        return ImageQualityReport(
            ok=False,
            quality_score=0.2,
            reason="Lighting is outside acceptable range (too dark or overexposed).",
        )

    laplacian_var = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    if laplacian_var < 25.0:
        return ImageQualityReport(
            ok=False,
            quality_score=0.3,
            reason="Image is too blurry for biometric processing.",
        )

    score = min(1.0, round((laplacian_var / 250.0) * 0.7 + 0.3, 3))
    return ImageQualityReport(ok=True, quality_score=score, reason="Acceptable quality.")
