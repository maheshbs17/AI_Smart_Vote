from datetime import UTC, datetime, timedelta
from uuid import uuid4

import jwt
import pytest
from app.core.config import Settings
from app.core.exceptions import AppError
from app.security import supabase_tokens
from cryptography.hazmat.primitives.asymmetric import rsa
from jwt.exceptions import PyJWKClientConnectionError


@pytest.fixture
def signing_key(monkeypatch):
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    supabase_url = "https://sample-project.supabase.co"

    class SigningKey:
        key = private_key.public_key()

    class JwksClient:
        def get_signing_key_from_jwt(self, _token):
            return SigningKey()

    monkeypatch.setattr(
        supabase_tokens,
        "get_settings",
        lambda: Settings(
            supabase_url=supabase_url,
            supabase_jwt_audience="authenticated",
        ),
    )
    monkeypatch.setattr(supabase_tokens, "_jwks_client", lambda _url: JwksClient())
    return private_key, supabase_url


def make_token(private_key, issuer, **overrides):
    now = datetime.now(UTC)
    claims = {
        "sub": str(uuid4()),
        "iss": f"{issuer}/auth/v1",
        "aud": "authenticated",
        "role": "authenticated",
        "iat": now,
        "exp": now + timedelta(minutes=5),
    }
    claims.update(overrides)
    return jwt.encode(claims, private_key, algorithm="RS256", headers={"kid": "test-key"})


def test_supabase_access_token_signature_issuer_audience_and_subject_are_validated(signing_key):
    private_key, issuer = signing_key
    claims = supabase_tokens.verify_supabase_access_token(make_token(private_key, issuer))
    assert claims["role"] == "authenticated"
    assert len(claims["sub"]) == 36

    invalid_tokens = [
        make_token(private_key, issuer, exp=datetime.now(UTC) - timedelta(seconds=5)),
        make_token(private_key, issuer, aud="wrong-audience"),
        make_token(private_key, "https://untrusted.supabase.co"),
        make_token(private_key, issuer, sub="not-a-uuid"),
        make_token(private_key, issuer, role="service_role"),
    ]
    forged_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    invalid_tokens.append(make_token(forged_key, issuer))
    for token in invalid_tokens:
        with pytest.raises(AppError) as error:
            supabase_tokens.verify_supabase_access_token(token)
        assert error.value.status_code == 401


def test_supabase_jwks_outage_is_reported_as_unavailable(signing_key, monkeypatch):
    private_key, issuer = signing_key

    class OfflineJwksClient:
        def get_signing_key_from_jwt(self, _token):
            raise PyJWKClientConnectionError("offline")

    monkeypatch.setattr(supabase_tokens, "_jwks_client", lambda _url: OfflineJwksClient())
    with pytest.raises(AppError) as error:
        supabase_tokens.verify_supabase_access_token(make_token(private_key, issuer))
    assert error.value.status_code == 503
    assert error.value.code == "SUPABASE_AUTH_UNAVAILABLE"
