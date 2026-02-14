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

    # Database - MongoDB
    MONGODB_URL: str = "mongodb://localhost:27017"
    MONGODB_DATABASE: str = "giftupoint"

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
    TWILIO_TEMPLATE_MEMBERSHIP: str | None = None  # HXe9f61550485ed762a916cdbe92a3ed2e
    TWILIO_TEMPLATE_NO_MERCHANT: str | None = None  # HX3121f1c6ac8a960aa77972c87e19c54d
    TWILIO_TEMPLATE_CATEGORY_CARDS: str | None = None  # HXb5eb368f68c3dd7ca96ea17bf9130071
    TWILIO_TEMPLATE_NOTIFICATION_CAROUSEL: str | None = None  # HXb1d7ccd8cdf63e9377d7690b8faeea14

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

    # Email Service (Resend)
    RESEND_API_KEY: str | None = None
    EMAIL_FROM: str = "no-reply@giftupoint.com"
    EMAIL_FROM_NAME: str = "GiftuPoint"
    FRONTEND_URL: str = "http://localhost:5173"  # For password reset links

    # CORS
    ALLOWED_ORIGINS: str = "http://localhost:3000,http://localhost:5173"

    # JWT
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 24 hours
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30
    ALGORITHM: str = "HS256"

    # Pagination
    DEFAULT_PAGE_SIZE: int = 20
    MAX_PAGE_SIZE: int = 100

    # Admin Configuration
    ADMIN_WHITELIST: str = "founder@nexaops.com,cofounder@nexaops.com"
    ADMIN_ACCESS_CODE: str = "GIFTU2025"

    # Rate Limiting
    RATE_LIMIT_LOGIN: str = "5/minute"
    RATE_LIMIT_REGISTER: str = "3/minute"

    @property
    def allowed_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.ALLOWED_ORIGINS.split(",")]

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
