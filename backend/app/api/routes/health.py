import logging
from pathlib import Path
from typing import Any

from alembic.config import Config
from alembic.script import ScriptDirectory
from fastapi import APIRouter, Depends, HTTPException, status

from app.db import get_db

logger = logging.getLogger(__name__)
router = APIRouter(tags=["health"])
database_dependency = Depends(get_db)


def _expected_migration_heads() -> set[str]:
    project_root = Path(__file__).resolve().parents[4]
    config = Config(str(project_root / "backend" / "alembic.ini"))
    return set(ScriptDirectory.from_config(config).get_heads())


@router.get("/health", summary="Check whether the API process is running")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "api"}


@router.get("/health/ready", summary="Check whether the API and database are ready")
def readiness(db: Any = database_dependency) -> dict[str, str]:
    try:
        from sqlalchemy import text
        from sqlalchemy.exc import SQLAlchemyError
    except ImportError as exc:
        logger.exception("Database dependencies are unavailable")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="database_unavailable",
        ) from exc

    try:
        db.execute(text("SELECT 1"))
    except SQLAlchemyError as exc:
        logger.exception("Database readiness check failed")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="database_unavailable",
        ) from exc

    try:
        current_heads = set(
            db.execute(text("SELECT version_num FROM alembic_version")).scalars().all(),
        )
    except SQLAlchemyError as exc:
        logger.exception("Database migration status check failed")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="database_migrations_unavailable",
        ) from exc

    if current_heads != _expected_migration_heads():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="database_migrations_not_current",
        )

    return {
        "status": "ready",
        "service": "api",
        "database": "connected",
        "migrations": "current",
    }
