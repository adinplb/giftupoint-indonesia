from pydantic_settings import BaseSettings
from typing import List
import os


class Settings(BaseSettings):
    # Application
    APP_NAME: str = "GiftuPoint"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    SECRET_KEY: str
    API_V1_PREFIX: str = "/api/v1"

    # Database Selection
    USE_FIRESTORE: bool = False  # Set to False for MongoDB (Docker Swarm)
    
    # MongoDB (Docker Swarm / Self-hosted)
    MONGODB_URL: str = "mongodb://localhost:27017"
    MONGODB_DATABASE: str = "giftupoint"
    
    # GCP Firestore (Legacy - only if USE_FIRESTORE=True)
    GCP_PROJECT_ID: str | None = None
    GCP_REGION: str = "asia-southeast2"
    GOOGLE_APPLICATION_CREDENTIALS: str = "/app/service-account-key.json"

    # WhatsApp - Twilio Business API
    # GiftuPoint WhatsApp: +6285123342224 (BRIDGE for multi-tenant)
    TWILIO_ACCOUNT_SID: str | None = None  # From Twilio Console
    TWILIO_AUTH_TOKEN: str | None = None  # From Twilio Console
    TWILIO_WHATSAPP_NUMBER: str = "+6285123342224"  # Your Twilio WhatsApp number
    TWILIO_WEBHOOK_URL: str | None = None  # Your webhook URL

    # Twilio Template Content SIDs (from Twilio Content API)
    TWILIO_TEMPLATE_WELCOME_CAROUSEL: str | None = None  # HXxxxxx
    TWILIO_TEMPLATE_TRANSACTION_CONFIRMATION: str | None = None  # HXxxxxx
    TWILIO_TEMPLATE_VOUCHER_DELIVERY: str | None = None  # HXxxxxx
    TWILIO_TEMPLATE_PROMOTIONAL_OFFER: str | None = None  # HXxxxxx

    # Legacy Meta API support (for backward compatibility during migration)
    META_ACCESS_TOKEN: str | None = None  # From Meta Developer Dashboard
    META_PHONE_NUMBER_ID: str | None = None  # From WhatsApp Business API
    META_BUSINESS_ACCOUNT_ID: str | None = None
    META_VERIFY_TOKEN: str | None = None  # For webhook verification
    META_GRAPH_API_VERSION: str = "v21.0"  # Latest stable version
    META_WEBHOOK_URL: str | None = None  # Your webhook URL

    # Provider selection (twilio or meta)
    WHATSAPP_PROVIDER: str = "twilio"  # Options: "twilio", "meta"

    # Cloud Storage (local storage for Docker Swarm)
    STORAGE_BUCKET_NAME: str = "giftupoint-images"
    LOCAL_STORAGE_PATH: str = "/app/uploads"

    # AI Integration (OpenAI for notifications)
    OPENAI_API_KEY: str | None = None
    AI_MODEL: str = "gpt-3.5-turbo"  # Default model for cost efficiency

    # CORS
    ALLOWED_ORIGINS: str = "http://localhost:3000,http://localhost:5173"

    # JWT
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 24 hours
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30
    ALGORITHM: str = "HS256"

    # Pagination
    DEFAULT_PAGE_SIZE: int = 20
    MAX_PAGE_SIZE: int = 100

    @property
    def allowed_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.ALLOWED_ORIGINS.split(",")]

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
