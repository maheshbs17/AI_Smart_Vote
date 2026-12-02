import logging
from collections.abc import Generator
from typing import Any

from fastapi import HTTPException, status

logger = logging.getLogger(__name__)


def get_db() -> Generator[Any, None, None]:
    from app.core.config import get_settings

    if not get_settings().database_url:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="database_not_configured",
        )

    try:
        from app.db_session import SessionLocal
    except ImportError as exc:
        logger.exception("Database driver initialization failed")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="database_unavailable",
        ) from exc

    if SessionLocal is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="database_unavailable",
        )

    with SessionLocal() as session:
        yield session
