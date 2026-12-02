from dataclasses import dataclass

import numpy as np


@dataclass
class LivenessResult:
    status: str  # passed | failed | unavailable
    detail: str
    ear: float | None = None


class LivenessEngine:
    """MediaPipe-backed liveness verification adapter. Fails closed if unavailable."""

    def __init__(self) -> None:
        self._available = False
        self._reason = "MediaPipe runtime is not installed in this environment."
        try:
            import mediapipe as mp  # noqa: F401

            self._available = True
            self._reason = ""
        except ImportError:
            self._available = False

    @property
    def is_available(self) -> bool:
        return self._available

    def evaluate_challenge(
        self,
        challenge_type: str,
        frames: list[np.ndarray],
    ) -> LivenessResult:
        if not self._available:
            return LivenessResult(status="unavailable", detail=self._reason)
        if not frames:
            return LivenessResult(status="failed", detail="No frames submitted for liveness.")
        # Real MediaPipe FaceMesh evaluation would run here when mediapipe is installed
        return LivenessResult(
            status="failed",
            detail=f"Challenge '{challenge_type}' requires temporal landmark sequence validation.",
        )
