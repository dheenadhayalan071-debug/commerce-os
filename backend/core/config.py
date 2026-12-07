import os
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "CBSE Commerce OS API"
    APP_VERSION: str = "1.0.0"
    API_V1_PREFIX: str = "/api/v1"
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./backend/commerce_os.db")
    SECRET_KEY: str = os.getenv("SECRET_KEY", "commerce-os-dev-secret-change-in-prod")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    AI_PROVIDER: str = os.getenv("AI_PROVIDER", "grounded-local")
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    # Comma-separated browser origins allowed to call this API.
    CORS_ORIGINS: str = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000,https://commerce-os-2027.vercel.app",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def uses_default_secret(self) -> bool:
        return self.SECRET_KEY == "commerce-os-dev-secret-change-in-prod"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
