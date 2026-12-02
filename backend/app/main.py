from fastapi import FastAPI, Response
from fastapi.middleware.cors import CORSMiddleware
from prometheus_client import CONTENT_TYPE_LATEST, generate_latest

from app.api.routes.health import router as health_router
from app.api.v1.admin.router import router as admin_router
from app.api.v1.auth.router import router as auth_router
from app.api.v1.biometrics.router import router as biometrics_router
from app.api.v1.elections.router import router as elections_router
from app.api.v1.governance.router import router as governance_router
from app.api.v1.locations.router import router as locations_router
from app.api.v1.operations.router import router as operations_router
from app.core.config import get_settings
from app.core.exceptions import AppError, app_error_handler


def create_app() -> FastAPI:
    settings = get_settings()
    application = FastAPI(
        title=settings.app_name,
        version="0.2.0",
        description=(
            "AI Smart Vote REST API. Public-election deployment requires "
            "independent security validation, legal authorization, and election certification."
        ),
    )
    application.add_exception_handler(AppError, app_error_handler)
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "X-CSRF-Token"],
    )

    prefix = settings.api_v1_prefix
    application.include_router(health_router, prefix=prefix)
    application.include_router(auth_router, prefix=prefix)
    application.include_router(biometrics_router, prefix=prefix)
    application.include_router(elections_router, prefix=prefix)
    application.include_router(admin_router, prefix=prefix)
    application.include_router(operations_router, prefix=prefix)
    application.include_router(governance_router, prefix=prefix)
    application.include_router(locations_router, prefix=prefix)

    @application.get("/metrics", include_in_schema=False)
    def prometheus_metrics() -> Response:
        return Response(content=generate_latest(), media_type=CONTENT_TYPE_LATEST)

    @application.get("/", include_in_schema=False)
    def root() -> dict[str, str]:
        return {"service": "AI Smart Vote API", "docs": "/docs", "openapi": "/openapi.json"}

    return application


app = create_app()
