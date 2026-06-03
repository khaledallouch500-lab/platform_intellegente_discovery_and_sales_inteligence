"""
app/api/core/config.py — Settings centralisés
"""
from pydantic_settings import BaseSettings
from pathlib import Path


class Settings(BaseSettings):
    APP_NAME: str    = "B2B Scraping API"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool      = False

    JWT_SECRET_KEY:    str = "change-me-in-production"
    JWT_ALGORITHM:     str = "HS256"
    JWT_EXPIRE_MINUTES: int = 60

    REDIS_URL:             str = "redis://localhost:6379/0"
    CELERY_BROKER_URL:     str = "redis://localhost:6379/0"
    CELERY_RESULT_BACKEND: str = "redis://localhost:6379/0"

    POSTGRES_URL: str = "postgresql://user:password@localhost:5432/b2b_db"
    MONGO_URL:    str = "mongodb://localhost:27017"
    MONGO_DB:     str = "b2b_snapshots"
    ES_URL:       str = "http://localhost:9200"
    ES_INDEX:     str = "companies"

    # CORS — autorise le frontend React (dev + prod)
    CORS_ORIGINS: list[str] = [
        "http://localhost:3000",
        "http://localhost:5173", "http://localhost:5174",
        "http://127.0.0.1:5173",
    ]

    class Config:
        env_file = Path(__file__).parents[4] / ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"


settings = Settings()
