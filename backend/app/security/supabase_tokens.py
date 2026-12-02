from functools import lru_cache
from urllib.parse import urlsplit
from uuid import UUID

import jwt
from app.core.config import get_settings
from app.core.exceptions import AppError
from jwt import PyJWKClient
from jwt.exceptions import PyJWKClientConnectionError, PyJWKClientError

_ALLOWED_ALGORITHMS = ("ES256", "RS256")


@lru_cache(maxsize=4)
def _jwks_client(url: str) -> PyJWKClient:
    return PyJWKClient(
        f"{url.rstrip('/')}/auth/v1/.well-known/jwks.json",
        cache_keys=True,
        cache_jwk_set=True,
        lifespan=300,
        timeout=5,
    )


def verify_supabase_access_token(token: str) -> dict:
    settings = get_settings()
    supabase_url = settings.supabase_url.strip().rstrip("/")
    if not supabase_url:
        raise AppError(
            503,
            "SUPABASE_NOT_CONFIGURED",
            "Supabase authentication is not configured.",
        )
    parsed_url = urlsplit(supabase_url)
    local_http = parsed_url.scheme == "http" and parsed_url.hostname in {"localhost", "127.0.0.1"}
    if (
        not parsed_url.hostname
        or parsed_url.username
        or parsed_url.password
        or parsed_url.path not in ("", "/")
        or parsed_url.query
        or parsed_url.fragment
        or (parsed_url.scheme != "https" and not local_http)
    ):
        raise AppError(
            503,
            "SUPABASE_URL_INVALID",
            "SUPABASE_URL must be an HTTPS project URL.",
        )

    issuer = f"{supabase_url}/auth/v1"
    try:
        header = jwt.get_unverified_header(token)
    except jwt.InvalidTokenError as exc:
        raise AppError(401, "INVALID_ACCESS_TOKEN", "Access token is invalid.") from exc

    algorithm = header.get("alg")
    if algorithm not in _ALLOWED_ALGORITHMS:
        raise AppError(401, "INVALID_ACCESS_TOKEN", "Access token algorithm is not accepted.")

    try:
        signing_key = _jwks_client(supabase_url).get_signing_key_from_jwt(token).key
    except PyJWKClientConnectionError as exc:
        raise AppError(
            503,
            "SUPABASE_AUTH_UNAVAILABLE",
            "Could not retrieve Supabase signing keys.",
        ) from exc
    except PyJWKClientError as exc:
        raise AppError(401, "INVALID_ACCESS_TOKEN", "Access token signing key is invalid.") from exc

    try:
        claims = jwt.decode(
            token,
            signing_key,
            algorithms=[algorithm],
            audience=settings.supabase_jwt_audience,
            issuer=issuer,
            options={"require": ["exp", "iss", "aud", "sub"]},
        )
    except jwt.InvalidTokenError as exc:
        raise AppError(401, "INVALID_ACCESS_TOKEN", "Access token is invalid or expired.") from exc

    try:
        claims["sub"] = str(UUID(claims["sub"]))
    except (ValueError, TypeError, AttributeError) as exc:
        raise AppError(401, "INVALID_ACCESS_TOKEN", "Access token subject is invalid.") from exc

    if claims.get("role") != "authenticated":
        raise AppError(401, "INVALID_ACCESS_TOKEN", "Access token role is not accepted.")

    return claims
