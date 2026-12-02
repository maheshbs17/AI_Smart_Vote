import json
import os
import subprocess
from base64 import b64decode
from dataclasses import dataclass
from hashlib import sha256
from pathlib import Path

import cv2
import numpy as np
from app.core.config import get_settings

_CODE_BYTES = 2048  # Two 16x256 filters with two bits per response.


@dataclass
class IrisResult:
    status: str  # extracted | rejected | unavailable
    detail: str
    template: bytes | None = None
    model_version: str = "unconfigured"


def masked_hamming_distance(code_a: np.ndarray, mask_a: np.ndarray, code_b: np.ndarray, mask_b: np.ndarray) -> float:
    combined_mask = np.logical_and(mask_a, mask_b)
    valid_bits = int(np.sum(combined_mask))
    if valid_bits == 0:
        return 1.0
    xor_diff = np.logical_xor(code_a, code_b)
    return float(np.sum(np.logical_and(xor_diff, combined_mask)) / valid_bits)


def compare_templates(candidate: bytes, enrolled: bytes) -> float:
    if len(candidate) != 2 * _CODE_BYTES or len(enrolled) != 2 * _CODE_BYTES:
        raise ValueError("Invalid iris template length.")
    code_a, mask_a = np.split(np.unpackbits(np.frombuffer(candidate, dtype=np.uint8)), 2)
    code_b, mask_b = np.split(np.unpackbits(np.frombuffer(enrolled, dtype=np.uint8)), 2)
    if np.count_nonzero(mask_a & mask_b) < code_a.size // 4:
        return 1.0
    return masked_hamming_distance(code_a, mask_a, code_b, mask_b)


class IrisEngine:
    """Runs Open-IRIS in its own Python environment for dependency isolation."""

    def __init__(self) -> None:
        settings = get_settings()
        self._command: list[str] | None = None
        self._model_fingerprint = ""
        interpreter = Path(settings.iris_python_path)
        config = Path(settings.iris_model_path)
        if not interpreter.is_file() or not config.is_file():
            return
        worker = Path(__file__).with_name("open_iris_worker.py")
        try:
            self._model_fingerprint = sha256(config.read_bytes()).hexdigest()[:12]
            self._command = [str(interpreter.resolve()), "-I", str(worker), str(config.resolve())]
        except OSError:
            return

    @property
    def is_configured(self) -> bool:
        return self._command is not None

    def extract_template(self, img: np.ndarray) -> IrisResult:
        if self._command is None:
            return IrisResult("unavailable", "The Open-IRIS runtime and infrared capture configuration are required.")

        ok, encoded = cv2.imencode(".png", cv2.cvtColor(img, cv2.COLOR_BGR2GRAY))
        if not ok:
            return IrisResult("rejected", "The iris frame could not be encoded.")
        environment = {
            name: value
            for name, value in os.environ.items()
            if name.upper() in {"PATH", "SYSTEMROOT", "WINDIR", "TMP", "TEMP", "USERPROFILE", "HOME", "HF_HOME", "XDG_CACHE_HOME"}
        }
        environment["HF_HUB_OFFLINE"] = "1"
        try:
            process = subprocess.run(
                self._command,
                input=encoded.tobytes(),
                stdout=subprocess.PIPE,
                stderr=subprocess.DEVNULL,
                env=environment,
                timeout=30,
                check=True,
            )
            output = json.loads(process.stdout)
            if output["status"] == "rejected":
                return IrisResult("rejected", "Iris quality checks rejected the capture. Try a sharp infrared image of your right eye.")
            if output["status"] != "extracted":
                raise ValueError("Invalid Open-IRIS response")
            codes = b64decode(output["codes"], validate=True)
            mask = b64decode(output["mask"], validate=True)
            version = output["version"]
            if len(codes) != _CODE_BYTES or len(mask) != _CODE_BYTES or not isinstance(version, str) or not 0 < len(version) <= 40:
                raise ValueError("Unsupported Open-IRIS template format")
        except (OSError, subprocess.SubprocessError, KeyError, TypeError, ValueError):
            return IrisResult("unavailable", "Open-IRIS could not process the capture. Check the configured runtime and model assets.")
        if sum(value.bit_count() for value in mask) < _CODE_BYTES * 2:
            return IrisResult("rejected", "The iris capture does not contain enough usable detail.")
        return IrisResult(
            "extracted",
            "The iris passed template extraction.",
            template=codes + mask,
            model_version=f"open-iris:{version}:{self._model_fingerprint}",
        )
