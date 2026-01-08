from pydantic_settings import BaseSettings
from typing import List
import os


class Settings(BaseSettings):
    # Application Configuration
    APP_NAME: str = "GiftuPoint"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    SECRET_KEY: str
    API_V1_PREFIX: str = "/api/v1"

    # MongoDB Database Configuration
    MONGODB_URI: str = "mongodb://localhost:27017/giftupoint"
    MONGODB_DATABASE: str = "giftupoint"

    # Twilio WhatsApp Business API
    # Get credentials from: https://console.twilio.com
    # GiftuPoint WhatsApp: +6285123342224 (BRIDGE for multi-tenant)
    TWILIO_ACCOUNT_SID: str
    TWILIO_AUTH_TOKEN: str
    TWILIO_WHATSAPP_NUMBER: str = "whatsapp:+6285123342224"
    TWILIO_WEBHOOK_URL: str | None = None

    # Twilio Content Template SIDs (from Twilio Console)
    # UTILITY Category - untuk informasi transaksional
    TWILIO_TEMPLATE_WELCOME: str | None = None  # HXxxxxx - Welcome new customer
    TWILIO_TEMPLATE_REWARDS: str | None = None  # HXxxxxx - Rewards catalog per merchant
    TWILIO_TEMPLATE_DEACTIVATION: str | None = None  # HXxxxxx - Membership deactivation notice

    # CORS Configuration
    ALLOWED_ORIGINS: str = "http://localhost:3000,http://localhost:5173"

    # JWT Security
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
