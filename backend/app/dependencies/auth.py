# ruff: noqa: B008

from app.core.exceptions import AppError
from app.core.permissions import UserRole
from app.db import get_db
from app.models.auth import User
from app.security.supabase_tokens import verify_supabase_access_token
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

_bearer_scheme = HTTPBearer(auto_error=False)


def get_supabase_access_token(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
) -> str:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise AppError(401, "UNAUTHENTICATED", "A Supabase access token is required.")
    return credentials.credentials


def get_supabase_claims(
    token: str = Depends(get_supabase_access_token),
) -> dict:
    return verify_supabase_access_token(token)


def get_current_user(
    claims: dict = Depends(get_supabase_claims),
    db: Session = Depends(get_db),
) -> User:
    user = db.get(User, claims["sub"])
    if user is None:
        raise AppError(403, "PROFILE_NOT_PROVISIONED", "An authorized application profile is required.")
    if not user.is_active:
        raise AppError(403, "ACCOUNT_INACTIVE", "This application account is inactive.")
    return user


def require_csrf(
    user: User = Depends(get_current_user),
) -> User:
    return user


def require_roles(*allowed_roles: UserRole):
    allowed_values = {r.value for r in allowed_roles}

    def _guard(user: User = Depends(get_current_user)) -> User:
        if user.role not in allowed_values:
            raise AppError(403, "FORBIDDEN", "Insufficient permissions for this operation.")
        return user

    return _guard


def require_roles_csrf(*allowed_roles: UserRole):
    allowed_values = {r.value for r in allowed_roles}

    def _guard(user: User = Depends(require_csrf)) -> User:
        if user.role not in allowed_values:
            raise AppError(403, "FORBIDDEN", "Insufficient permissions for this operation.")
        return user

    return _guard
