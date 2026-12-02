import httpx

from app.core.config import get_settings
from app.core.exceptions import AppError


def _get_supabase_auth_user(access_token: str) -> dict:
    settings = get_settings()
    api_key = settings.supabase_publishable_key or settings.supabase_secret_key
    if not settings.supabase_url or not api_key:
        raise AppError(
            503,
            "AUTH_VERIFICATION_UNAVAILABLE",
            "Authentication verification is unavailable until the Supabase API key is configured.",
        )

    try:
        response = httpx.get(
            f"{settings.supabase_url.rstrip('/')}/auth/v1/user",
            headers={
                "apikey": api_key,
                "Authorization": f"Bearer {access_token}",
            },
            timeout=5.0,
        )
    except httpx.HTTPError as exc:
        raise AppError(
            503,
            "AUTH_VERIFICATION_UNAVAILABLE",
            "Supabase authentication verification could not be reached.",
        ) from exc

    if response.status_code in {401, 403}:
        raise AppError(
            403,
            "AUTH_VERIFICATION_REQUIRED",
            "Complete Supabase authentication verification before continuing.",
        )
    if response.status_code != 200:
        raise AppError(
            503,
            "AUTH_VERIFICATION_UNAVAILABLE",
            "Supabase authentication verification could not be confirmed.",
        )

    try:
        auth_user = response.json()
    except ValueError as exc:
        raise AppError(
            503,
            "AUTH_VERIFICATION_UNAVAILABLE",
            "Supabase returned an invalid authentication verification response.",
        ) from exc

    if not isinstance(auth_user, dict):
        raise AppError(
            503,
            "AUTH_VERIFICATION_UNAVAILABLE",
            "Supabase returned an invalid authentication verification response.",
        )
    return auth_user


def verify_supabase_email_ownership(access_token: str, expected_email: str) -> None:
    auth_user = _get_supabase_auth_user(access_token)
    if (
        not isinstance(auth_user.get("email"), str)
        or auth_user["email"].strip().lower() != expected_email.strip().lower()
        or not auth_user.get("email_confirmed_at")
    ):
        raise AppError(
            403,
            "EMAIL_VERIFICATION_REQUIRED",
            "Confirm this email address through Supabase before continuing.",
        )


