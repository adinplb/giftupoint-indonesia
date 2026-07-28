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
    FRONTEND_URL: str = "http://localhost"  # For password reset links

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
    # NOTE: defaults are intentionally empty, not a real whitelist/code. This gate is only for
    # self-registering a NEW admin via POST /registration/admin (first-time setup) — it does
    # NOT affect existing admin accounts (e.g. admin@giftupoint.com), which log in through the
    # normal POST /auth/login with their stored email+password and never touch these values.
    # Set real values via env vars only where a new admin actually needs to be provisioned.
    ADMIN_WHITELIST: str = ""
    ADMIN_ACCESS_CODE: str = ""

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


# ============= QUOTA / TOKEN PRICING PLANS =============
# Server-side source of truth for the 4 quota packages. GET /quota/plans serves this list;
# top-up amount/quota are always resolved from here (never trusted from the client) to prevent
# a caller from requesting e.g. plan_id=primadona with an arbitrary price/quota.
PRICING_PLANS = [
    {
        "id": "pemikat",
        "name": "Pemikat",
        "quota": 25,
        "price": 35000,
        "original_price": 45000,
        "active_days": 28,
        "description": "Sangat cocok untuk UMKM pemula yang ingin menjajal sistem loyalitas dengan biaya super ramah kantong.",
        "features": [
            "25 Token Transaksi",
            "Masa Aktif 28 Hari",
            "Integrasi WhatsApp Bot Basic",
            "Dashboard Analitik Standar",
            "Setup Katalog Reward",
        ],
        "is_popular": False,
        "badge": None,
    },
    {
        "id": "penglaris",
        "name": "Penglaris",
        "quota": 50,
        "price": 55000,
        "original_price": 79000,
        "active_days": 30,
        "description": "Paket terpopuler untuk mengamankan loyalitas pelanggan harian dan menaikkan repeat order toko Anda.",
        "features": [
            "50 Token Transaksi",
            "Masa Aktif 30 Hari",
            "Semua Fitur Paket Pemikat",
            "Sistem Tiering Member (Bronze, Silver, Gold)",
            "Customer Loyalty Insights & Analytics",
        ],
        "is_popular": True,
        "badge": "PALING LARIS & MENGUNTUNGKAN",
    },
    {
        "id": "primadona",
        "name": "Primadona",
        "quota": 300,
        "price": 184000,
        "original_price": 299000,
        "active_days": 180,
        "description": "Solusi hemat jangka panjang terbaik. Mengunci pelanggan setia Anda selama setengah tahun penuh.",
        "features": [
            "300 Token Transaksi",
            "Masa Aktif 180 Hari (6 Bulan)",
            "Hemat Rp146.000 dibanding 6x Paket Penglaris",
            "Semua Fitur Paket Penglaris",
            "Prioritas Support & Akses Fitur POS Integration",
        ],
        "is_popular": False,
        "badge": None,
    },
    {
        "id": "enterprise",
        "name": "Enterprise / Corporate",
        "quota": 0,
        "price": 0,
        "original_price": None,
        "active_days": None,
        "description": "Solusi ekosistem loyalty skala penuh, dirancang khusus untuk jaringan franchise atau korporat. Hubungi tim kami untuk penawaran khusus.",
        "features": [
            "Kuota Transaksi Fleksibel / Unlimited",
            "Integrasi API POS Kustom",
            "White-label (Penyesuaian Branding Khusus)",
            "Dedicated Server & Prioritas Support 24/7",
            "Dedicated Account Manager",
        ],
        "is_popular": False,
        "badge": None,
    },
]

PRICING_PLANS_BY_ID = {p["id"]: p for p in PRICING_PLANS}

# Quota balance status thresholds (used by GET /quota/owner/balance and the frontend badge coloring)
# "kritis" requires BOTH conditions: token balance this low AND active period this close to ending.
QUOTA_STATUS_LOW_THRESHOLD = 10   # token balance <= this (combined with day check below) => "kritis"
QUOTA_STATUS_LOW_DAYS = 7         # days remaining <= this (combined with token check above) => "kritis"
