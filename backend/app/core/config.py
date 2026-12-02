from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "AI Smart Vote API"
    environment: str = "development"
    api_v1_prefix: str = "/api/v1"
    database_url: str = ""
    database_pool_size: int = 5
    database_max_overflow: int = 5
    supabase_url: str = ""
    supabase_publishable_key: str = ""
    supabase_secret_key: str = ""
    supabase_jwt_audience: str = "authenticated"
    location_provider: str = "disabled"
    location_provider_approved: bool = False
    geoapify_api_key: str = ""
    nominatim_reverse_url: str = ""
    redis_url: str = "redis://localhost:6379/0"
    allowed_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Encryption & Biometric Models (loaded from environment / secret manager)
    template_encryption_key: str = ""
    face_model_path: str = ""
    face_detector_model_path: str = ""
    iris_model_path: str = ""
    iris_python_path: str = ""
    face_similarity_threshold: float = 0.55
    iris_hamming_threshold: float = 0.35
    liveness_challenge_ttl_seconds: int = 45
    verification_session_ttl_minutes: int = 10

    # Limits
    max_biometric_image_bytes: int = 5 * 1024 * 1024
    rate_limit_per_minute: int = 60

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.allowed_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
