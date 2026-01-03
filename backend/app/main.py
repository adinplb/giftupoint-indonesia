from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .core.config import settings
from .api import auth, stores, customers, transactions, rewards, broadcasts, point_rules, ai_tools, whatsapp_webhook, registration, invoices

# Create FastAPI app
app = FastAPI(
    title=settings.APP_NAME,
    description="Multi-tenant loyalty point system for SMBs with WhatsApp integration",
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Parse allowed origins from settings
allowed_origins = [origin.strip() for origin in settings.ALLOWED_ORIGINS.split(",")]

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(registration.router, prefix=settings.API_V1_PREFIX)  # New: Registration flow (no login)
app.include_router(auth.router, prefix=settings.API_V1_PREFIX)
app.include_router(stores.router, prefix=settings.API_V1_PREFIX)
app.include_router(customers.router, prefix=settings.API_V1_PREFIX)
app.include_router(point_rules.router, prefix=settings.API_V1_PREFIX)  # Point rules
app.include_router(transactions.router, prefix=settings.API_V1_PREFIX)
app.include_router(rewards.router, prefix=settings.API_V1_PREFIX)
app.include_router(broadcasts.router, prefix=settings.API_V1_PREFIX)
app.include_router(ai_tools.router, prefix=settings.API_V1_PREFIX)  # AI Tools
app.include_router(whatsapp_webhook.router, prefix=settings.API_V1_PREFIX)  # WhatsApp Webhook
app.include_router(invoices.router, prefix=settings.API_V1_PREFIX)  # New: Invoice system


@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "message": "Welcome to GiftuPoint API",
        "version": "2.0.0",
        "docs": "/docs"
    }


@app.get("/health")
async def health_check():
    """Health check endpoint for Docker/Kubernetes"""
    return {
        "status": "healthy",
        "service": "giftupoint-api",
        "environment": settings.ENVIRONMENT
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.DEBUG
    )
