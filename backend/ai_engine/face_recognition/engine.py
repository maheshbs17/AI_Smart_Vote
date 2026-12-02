from dataclasses import dataclass
from hashlib import file_digest
from pathlib import Path
from threading import Lock

import cv2
import numpy as np
from app.core.config import get_settings

# The five points define the ArcFace 112 × 112 aligned crop.
_ARCFACE_LANDMARKS = np.array(
    [[38.2946, 51.6963], [73.5318, 51.5014], [56.0252, 71.7366], [41.5493, 92.3655], [70.7299, 92.2041]],
    dtype=np.float32,
)


@dataclass
class FaceEngineResult:
    status: str  # passed | rejected | insufficient_quality | unavailable
    detail: str
    quality_score: float = 0.0
    similarity: float | None = None
    embedding: np.ndarray | None = None
    model_version: str = "unconfigured"


def cosine_similarity(a: np.ndarray, b: np.ndarray) -> float:
    denom = float(np.linalg.norm(a) * np.linalg.norm(b))
    if denom == 0.0:
        return 0.0
    return float(np.dot(a, b) / denom)


class ArcFaceEngine:
    """ONNX Runtime ArcFace-compatible adapter that fails closed when unconfigured."""

    def __init__(self) -> None:
        self._session = None
        self._detector = None
        self._detector_lock = Lock()
        self._model_version = "unconfigured"
        self._load_error: str | None = None
        self._try_load()

    def _try_load(self) -> None:
        settings = get_settings()
        model = Path(settings.face_model_path)
        detector = Path(settings.face_detector_model_path)
        if not model.is_file() or not detector.is_file():
            self._load_error = "Licensed ArcFace embedding and YuNet detector models must be configured."
            return
        try:
            import onnxruntime as ort

            self._session = ort.InferenceSession(str(model), providers=["CPUExecutionProvider"])
            self._detector = cv2.FaceDetectorYN.create(str(detector), "", (320, 320))
            fingerprints = []
            for path in (model, detector):
                with path.open("rb") as artifact:
                    fingerprints.append(file_digest(artifact, "sha256").hexdigest()[:12])
            self._model_version = "arcface-rgb112-v1:" + ":".join(fingerprints)
            self._load_error = None
        except Exception:  # noqa: BLE001 - OpenCV and ONNX Runtime raise provider-specific errors.
            self._session = None
            self._detector = None
            self._load_error = "The configured ONNX face models could not be initialized."

    @property
    def is_available(self) -> bool:
        return self._session is not None and self._detector is not None

    def extract_embedding(self, img: np.ndarray, quality_score: float) -> FaceEngineResult:
        if self._session is None or self._detector is None:
            return FaceEngineResult(
                status="unavailable",
                detail=self._load_error or "ArcFace model is unavailable.",
                quality_score=quality_score,
            )

        try:
            height, width = img.shape[:2]
            with self._detector_lock:
                self._detector.setInputSize((width, height))
                _, faces = self._detector.detect(img)
            if faces is None or len(faces) != 1 or min(faces[0, 2:4]) < 112:
                return FaceEngineResult("rejected", "Capture one clearly visible face closer to the camera.", quality_score)
            landmarks = faces[0, 4:14].reshape(5, 2)
            transform, _ = cv2.estimateAffinePartial2D(landmarks, _ARCFACE_LANDMARKS)
            if transform is None:
                return FaceEngineResult("rejected", "The face could not be aligned. Look directly at the camera.", quality_score)
            aligned = cv2.warpAffine(img, transform, (112, 112))
            rgb = cv2.cvtColor(aligned, cv2.COLOR_BGR2RGB).astype(np.float32)
            normalized = (rgb - 127.5) / 127.5
            blob = np.transpose(normalized, (2, 0, 1))[None, ...]
            input_name = self._session.get_inputs()[0].name
            outputs = self._session.run(None, {input_name: blob})
            emb = np.asarray(outputs[0], dtype=np.float32).flatten()
            norm = float(np.linalg.norm(emb))
            if emb.size != 512 or not np.isfinite(norm) or norm == 0.0:
                raise ValueError("Invalid ArcFace embedding")
        except Exception:  # noqa: BLE001 - Treat all native inference failures as unavailable.
            return FaceEngineResult("unavailable", "The configured face models could not process this frame.", quality_score)

        return FaceEngineResult(
            status="passed",
            detail="Facial embedding extracted.",
            quality_score=quality_score,
            embedding=emb / norm,
            model_version=self._model_version,
        )
