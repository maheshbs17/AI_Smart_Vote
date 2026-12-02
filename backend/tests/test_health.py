from app.db import get_db
from app.main import app
from fastapi import HTTPException, status
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

client = TestClient(app)


def _client_with_migration_version(version: str) -> TestClient:
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    with engine.begin() as connection:
        connection.execute(
            text("CREATE TABLE alembic_version (version_num VARCHAR(32) NOT NULL)"),
        )
        connection.execute(
            text("INSERT INTO alembic_version (version_num) VALUES (:version)"),
            {"version": version},
        )

    test_session = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

    def override_get_db():
        with test_session() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    return TestClient(app)


def test_health_reports_running_api():
    response = client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "service": "api"}


def test_readiness_does_not_report_ready_when_database_is_unavailable():
    def unavailable_database():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="database_unavailable",
        )

    app.dependency_overrides[get_db] = unavailable_database
    try:
        response = client.get("/api/v1/health/ready")
    finally:
        app.dependency_overrides.pop(get_db)

    assert response.status_code == 503
    assert response.json() == {"detail": "database_unavailable"}


def test_readiness_reports_current_database_migrations():
    test_client = _client_with_migration_version("20261201_0006")
    try:
        response = test_client.get("/api/v1/health/ready")
    finally:
        app.dependency_overrides.pop(get_db)

    assert response.status_code == 200
    assert response.json() == {
        "status": "ready",
        "service": "api",
        "database": "connected",
        "migrations": "current",
    }


def test_readiness_rejects_database_behind_migration_head():
    test_client = _client_with_migration_version("20261201_0004")
    try:
        response = test_client.get("/api/v1/health/ready")
    finally:
        app.dependency_overrides.pop(get_db)

    assert response.status_code == 503
    assert response.json() == {"detail": "database_migrations_not_current"}


def test_health_includes_configured_cors_origin():
    response = client.options(
        "/api/v1/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"
