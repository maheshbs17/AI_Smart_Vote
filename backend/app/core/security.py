import secrets
import time
from collections import defaultdict
from threading import Lock

from cryptography.fernet import Fernet, InvalidToken

from app.core.config import get_settings
from app.core.exceptions import AppError

def generate_token(nbytes: int = 32) -> str:
    return secrets.token_urlsafe(nbytes)


def _get_fernet() -> Fernet:
    key = get_settings().template_encryption_key.strip()
    if not key:
        raise AppError(
            status_code=503,
            code="ENCRYPTION_KEY_UNCONFIGURED",
            detail="Biometric template encryption key is not configured.",
        )
    try:
        return Fernet(key.encode("utf-8"))
    except Exception as exc:
        raise AppError(
            status_code=503,
            code="ENCRYPTION_KEY_INVALID",
            detail="Biometric template encryption key is invalid.",
        ) from exc


def encrypt_template(plaintext: bytes) -> bytes:
    return _get_fernet().encrypt(plaintext)


def decrypt_template(ciphertext: bytes) -> bytes:
    try:
        return _get_fernet().decrypt(ciphertext)
    except InvalidToken as exc:
        raise AppError(
            status_code=500,
            code="TEMPLATE_DECRYPTION_FAILED",
            detail="Stored biometric template could not be decrypted.",
        ) from exc


class SlidingWindowRateLimiter:
    """In-memory sliding window rate limiter for local/prototype enforcement."""

    def __init__(self) -> None:
        self._hits: dict[str, list[float]] = defaultdict(list)
        self._lock = Lock()

    def check(self, key: str, limit: int, window_seconds: int = 60) -> None:
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            entries = [t for t in self._hits[key] if t > cutoff]
            if len(entries) >= limit:
                raise AppError(
                    status_code=429,
                    code="RATE_LIMIT_EXCEEDED",
                    detail="Too many requests. Please wait before trying again.",
                )
            entries.append(now)
            self._hits[key] = entries

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


rate_limiter = SlidingWindowRateLimiter()
