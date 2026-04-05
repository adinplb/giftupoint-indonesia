from contextlib import asynccontextmanager
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from .core.config import settings
from .api import auth, stores, customers, transactions, rewards, point_rules, ai_tools, registration, invoices, whatsapp, billing, survey
from .services.mongodb import db
from .services.scheduler import billing_scheduler

# Create uploads directory for store images
UPLOADS_DIR = os.path.join(os.path.dirname(__file__), "uploads")
os.makedirs(os.path.join(UPLOADS_DIR, "stores"), exist_ok=True)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan context manager for MongoDB connection and scheduler"""
    # Startup: Connect to MongoDB
    await db.connect()
    # Start billing scheduler for auto trial expiry
    await billing_scheduler.start(db)
    yield
    # Shutdown: Stop scheduler and disconnect from MongoDB
    await billing_scheduler.stop()
    await db.disconnect()


# Create FastAPI app
app = FastAPI(
    title=settings.APP_NAME,
    description="Multi-tenant loyalty point system for coffee shops with WhatsApp integration",
    version="2.0.0",  # Updated to 2.0.0 with new features
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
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
app.include_router(ai_tools.router, prefix=settings.API_V1_PREFIX)  # AI Tools
app.include_router(invoices.router, prefix=settings.API_V1_PREFIX)  # Invoice system
app.include_router(whatsapp.router, prefix=settings.API_V1_PREFIX)  # WhatsApp Broadcast (Twilio)
app.include_router(billing.router, prefix=settings.API_V1_PREFIX)  # Billing & Admin Dashboard
app.include_router(survey.router, prefix=settings.API_V1_PREFIX)   # Survey pre-registrasi

# Mount static files for uploaded images
app.mount("/uploads", StaticFiles(directory=UPLOADS_DIR), name="uploads")


@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "message": "Welcome to GiftuPoint API",
        "version": "1.0.0",
        "docs": "/docs"
    }


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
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
