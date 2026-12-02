from types import SimpleNamespace

import httpx
import pytest
from app.core.exceptions import AppError
from app.services import supabase_email_verification


def test_requires_server_credentials(monkeypatch):
    monkeypatch.setattr(
        supabase_email_verification,
        "get_settings",
        lambda: SimpleNamespace(supabase_url="", supabase_publishable_key="", supabase_secret_key=""),
    )

    with pytest.raises(AppError) as error:
        supabase_email_verification.verify_supabase_email_ownership(
            "access-token",
            "citizen@example.test",
        )

    assert error.value.status_code == 503
    assert error.value.code == "AUTH_VERIFICATION_UNAVAILABLE"


def test_accepts_matching_confirmed_supabase_email(monkeypatch):
    monkeypatch.setattr(
        supabase_email_verification,
        "get_settings",
        lambda: SimpleNamespace(
            supabase_url="https://project.supabase.co",
            supabase_publishable_key="sb_publishable_test",
            supabase_secret_key="server-only-key",
        ),
    )

    def get_auth_user(url, *, headers, timeout):
        assert url == "https://project.supabase.co/auth/v1/user"
        assert headers == {
            "apikey": "sb_publishable_test",
            "Authorization": "Bearer access-token",
        }
        assert timeout == 5.0
        return SimpleNamespace(
            status_code=200,
            json=lambda: {
                "email": "Citizen@Example.test",
                "email_confirmed_at": "2026-01-01T00:00:00Z",
            },
        )

    monkeypatch.setattr(supabase_email_verification.httpx, "get", get_auth_user)

    assert supabase_email_verification.verify_supabase_email_ownership(
        "access-token",
        "citizen@example.test",
    ) is None


@pytest.mark.parametrize(
    "auth_user",
    [
        {"email": "other@example.test", "email_confirmed_at": "2026-01-01T00:00:00Z"},
        {"email": "citizen@example.test", "email_confirmed_at": None},
    ],
)
def test_rejects_mismatched_or_unconfirmed_supabase_email(monkeypatch, auth_user):
    monkeypatch.setattr(
        supabase_email_verification,
        "get_settings",
        lambda: SimpleNamespace(
            supabase_url="https://project.supabase.co",
            supabase_publishable_key="",
            supabase_secret_key="server-only-key",
        ),
    )
    monkeypatch.setattr(
        supabase_email_verification.httpx,
        "get",
        lambda *args, **kwargs: SimpleNamespace(
            status_code=200,
            json=lambda: auth_user,
        ),
    )

    with pytest.raises(AppError) as error:
        supabase_email_verification.verify_supabase_email_ownership(
            "access-token",
            "citizen@example.test",
        )

    assert error.value.status_code == 403
    assert error.value.code == "EMAIL_VERIFICATION_REQUIRED"


def test_maps_supabase_transport_failures(monkeypatch):
    monkeypatch.setattr(
        supabase_email_verification,
        "get_settings",
        lambda: SimpleNamespace(
            supabase_url="https://project.supabase.co",
            supabase_publishable_key="",
            supabase_secret_key="server-only-key",
        ),
    )

    def raise_transport_error(*args, **kwargs):
        raise httpx.ConnectError("connection refused")

    monkeypatch.setattr(
        supabase_email_verification.httpx,
        "get",
        raise_transport_error,
    )

    with pytest.raises(AppError) as error:
        supabase_email_verification.verify_supabase_email_ownership(
            "access-token",
            "citizen@example.test",
        )

    assert error.value.status_code == 503
    assert error.value.code == "AUTH_VERIFICATION_UNAVAILABLE"
