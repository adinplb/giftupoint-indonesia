"""
Pytest configuration and fixtures for GiftuPoint backend tests.
"""
import os
import pytest
import asyncio
from typing import AsyncGenerator, Generator
from unittest.mock import AsyncMock, MagicMock, patch
from datetime import datetime
from faker import Faker

from httpx import AsyncClient, ASGITransport
from asgi_lifespan import LifespanManager

# Settings.SECRET_KEY has no default (correctly, so a real deployment fails loudly if
# unset) — but test_analytics.py/test_quota.py/test_business_summary_export.py load the
# real app.core.config module (see their _load_real_mongodb_module() helper) to exercise
# real business logic, which otherwise crashes here in CI where no .env exists.
os.environ.setdefault("SECRET_KEY", "test-secret-key-for-pytest-only-not-used-for-anything-real")

# Mock MongoDB before importing app
import sys
from unittest.mock import MagicMock

# Create a mock db module
mock_db = MagicMock()
sys.modules['app.services.mongodb'] = MagicMock()

fake = Faker()


@pytest.fixture(scope="session")
def event_loop():
    """Create event loop for async tests."""
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()


@pytest.fixture
def mock_mongodb():
    """Mock MongoDB database operations."""
    mock = AsyncMock()
    
    # Mock common db operations
    mock.get = AsyncMock(return_value=None)
    mock.create = AsyncMock(return_value="test_id")
    mock.update = AsyncMock(return_value=True)
    mock.delete = AsyncMock(return_value=True)
    mock.connect = AsyncMock()
    mock.disconnect = AsyncMock()
    
    return mock


@pytest.fixture
def sample_user():
    """Generate sample user data."""
    return {
        "id": f"user_{fake.uuid4()[:12]}",
        "user_id": f"user_{fake.uuid4()[:12]}",
        "email": fake.email(),
        "full_name": fake.name(),
        "role": "owner",
        "whatsapp_number": f"628{fake.numerify('#########')}",
        "is_active": True,
        "email_verified": True,
        "hashed_password": "$2b$12$test_hashed_password",
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }


@pytest.fixture
def sample_cashier(sample_user):
    """Generate sample cashier data."""
    return {
        **sample_user,
        "id": f"user_{fake.uuid4()[:12]}",
        "user_id": f"user_{fake.uuid4()[:12]}",
        "role": "cashier",
        "owner_id": sample_user["id"],
        "store_id": f"store_{fake.uuid4()[:12]}"
    }


@pytest.fixture
def sample_store(sample_user):
    """Generate sample store data."""
    return {
        "id": f"store_{fake.uuid4()[:12]}",
        "store_id": f"store_{fake.uuid4()[:12]}",
        "name": fake.company(),
        "address": fake.address(),
        "phone_number": f"628{fake.numerify('#########')}",
        "owner_id": sample_user["id"],
        "is_active": True,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }


@pytest.fixture
def sample_customer(sample_store):
    """Generate sample customer data."""
    customer_id = f"cust_{fake.uuid4()[:12]}"
    return {
        "id": customer_id,
        "customer_id": customer_id,
        "whatsapp_number": f"628{fake.numerify('#########')}",
        "full_name": fake.name(),
        "email": fake.email(),
        "store_id": sample_store["id"],
        "owner_id": sample_store["owner_id"],
        "total_points": fake.random_int(min=0, max=1000),
        "total_transactions": fake.random_int(min=1, max=50),
        "memberships": [{
            "store_id": sample_store["id"],
            "owner_id": sample_store["owner_id"],
            "full_name": fake.name(),
            "total_points": fake.random_int(min=0, max=500),
            "total_transactions": 1,
            "joined_at": datetime.utcnow()
        }],
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }


@pytest.fixture
def sample_transaction(sample_customer, sample_store):
    """Generate sample transaction data."""
    return {
        "id": f"txn_{fake.uuid4()[:12]}",
        "transaction_id": f"txn_{fake.uuid4()[:12]}",
        "customer_id": sample_customer["id"],
        "store_id": sample_store["id"],
        "owner_id": sample_store["owner_id"],
        "transaction_amount": fake.random_int(min=10000, max=500000),
        "points_earned": fake.random_int(min=1, max=50),
        "transaction_type": "earn",
        "description": "Test transaction",
        "created_at": datetime.utcnow()
    }


@pytest.fixture
def sample_reward(sample_store):
    """Generate sample reward data."""
    return {
        "id": f"reward_{fake.uuid4()[:12]}",
        "reward_id": f"reward_{fake.uuid4()[:12]}",
        "name": fake.word().capitalize() + " Reward",
        "description": fake.sentence(),
        "points_required": fake.random_int(min=10, max=100),
        "store_id": sample_store["id"],
        "owner_id": sample_store["owner_id"],
        "is_active": True,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }


@pytest.fixture
def auth_token(sample_user):
    """Generate a mock JWT token for authenticated requests."""
    return "Bearer test_jwt_token_12345"


@pytest.fixture
def auth_headers(auth_token):
    """Generate authorization headers."""
    return {"Authorization": auth_token}


# Helper functions for tests
def generate_phone_number() -> str:
    """Generate valid Indonesian phone number."""
    return f"628{fake.numerify('#########')}"


def generate_customer_data(store_id: str) -> dict:
    """Generate customer creation payload."""
    return {
        "whatsapp_number": generate_phone_number(),
        "full_name": fake.name(),
        "store_id": store_id,
        "initial_points": 0
    }


def generate_transaction_data(customer_id: str, store_id: str) -> dict:
    """Generate transaction creation payload."""
    return {
        "customer_id": customer_id,
        "store_id": store_id,
        "transaction_amount": fake.random_int(min=10000, max=500000),
        "description": "Test purchase"
    }
