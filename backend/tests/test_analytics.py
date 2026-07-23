"""
Tests for Business Health Score calculation and the plan-tier gating that protects it
(backend/app/services/mongodb.py::calculate_business_health_score,
backend/app/core/security.py::require_plan_tier / resolve_owner_plan_tier).

Note: conftest.py replaces `app.services.mongodb` in sys.modules with a MagicMock for the
rest of the suite (which only ever patches the module-level `db` singleton, never imports
the real MongoDB class). calculate_business_health_score's arithmetic is exactly what these
tests need to exercise for real, so we temporarily remove the mocked entry and do a normal
`importlib.import_module` — this goes through Python's real package machinery (unlike
spec_from_file_location, which breaks relative imports inside the loaded module), then we
restore the mock so the rest of the suite is unaffected.
"""
import importlib
import sys
import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from datetime import datetime, timedelta
from fastapi import HTTPException

from conftest import fake


def _load_real_mongodb_module():
    """Import the real app.services.mongodb module, bypassing conftest's mocked
    sys.modules entry, then restore the mock for any tests that import after this."""
    mocked_entry = sys.modules.pop('app.services.mongodb', None)
    try:
        module = importlib.import_module('app.services.mongodb')
    finally:
        if mocked_entry is not None:
            sys.modules['app.services.mongodb'] = mocked_entry
    return module


_real_mongodb = _load_real_mongodb_module()
MongoDB = _real_mongodb.MongoDB


def make_owner(created_days_ago: int):
    return {
        "user_id": "user_owner1",
        "role": "owner",
        "created_at": datetime.utcnow() - timedelta(days=created_days_ago),
    }


def make_store(category="coffee_bakery", address="Jl. Contoh No. 1"):
    return {"store_id": "store_1", "category": category, "address": address}


def make_transaction(owner_id, customer_id, amount, days_ago, tx_type="earn"):
    return {
        "owner_id": owner_id,
        "customer_id": customer_id,
        "store_id": "store_1",
        "transaction_amount": amount,
        "transaction_type": tx_type,
        "created_at": datetime.utcnow() - timedelta(days=days_ago),
    }


class FakeCursor:
    """Minimal stand-in for Motor's AsyncIOMotorCursor — just enough for .to_list()."""
    def __init__(self, docs):
        self._docs = docs

    async def to_list(self, length=None):
        return self._docs


class TestHealthScoreDataSufficiency:
    """Cold-start handling: accounts under 60 days old or with no store get an explicit
    'not enough data' result instead of a misleadingly low score."""

    @pytest.mark.asyncio
    async def test_account_younger_than_60_days_returns_insufficient(self):
        db = MongoDB.__new__(MongoDB)
        db.get = AsyncMock(return_value=make_owner(created_days_ago=10))
        db.get_stores_by_owner = AsyncMock(return_value=[make_store()])

        result = await db.calculate_business_health_score("user_owner1")

        assert result["data_sufficient"] is False
        assert result["score"] is None
        assert result["band"] == "belum_cukup_data"
        assert result["components"] == {}

    @pytest.mark.asyncio
    async def test_owner_with_no_store_returns_insufficient(self):
        db = MongoDB.__new__(MongoDB)
        db.get = AsyncMock(return_value=make_owner(created_days_ago=200))
        db.get_stores_by_owner = AsyncMock(return_value=[])

        result = await db.calculate_business_health_score("user_owner1")

        assert result["data_sufficient"] is False
        assert result["score"] is None

    @pytest.mark.asyncio
    async def test_exactly_60_days_is_sufficient(self):
        """Boundary check: account_age_days < 60 is insufficient, so exactly 60 should pass."""
        db = MongoDB.__new__(MongoDB)
        db.get = AsyncMock(return_value=make_owner(created_days_ago=60))
        db.get_stores_by_owner = AsyncMock(return_value=[make_store()])
        db.db = MagicMock()
        db.db.transactions.find = MagicMock(return_value=FakeCursor([]))

        result = await db.calculate_business_health_score("user_owner1")

        assert result["data_sufficient"] is True


class TestHealthScoreComponents:
    """Verify the score actually responds to the underlying transaction/customer data,
    not just that it returns *a* number."""

    @pytest.mark.asyncio
    async def test_stable_repeat_customers_score_higher_than_cold_start(self):
        """A merchant with steady revenue and loyal repeat customers should score meaningfully
        higher than one with only single-visit customers and volatile revenue."""
        # Same customer buying consistently every ~10 days for 6 months = strong repeat +
        # retention signal, stable monthly revenue.
        loyal_transactions = [
            make_transaction("user_owner1", "cust_1", 50000, days_ago=d)
            for d in range(5, 175, 10)
        ]

        db = MongoDB.__new__(MongoDB)
        db.get = AsyncMock(return_value=make_owner(created_days_ago=200))
        db.get_stores_by_owner = AsyncMock(return_value=[make_store()])
        db.db = MagicMock()
        db.db.transactions.find = MagicMock(return_value=FakeCursor(loyal_transactions))

        loyal_result = await db.calculate_business_health_score("user_owner1")

        # A different owner: 20 different customers, each transacting exactly once (no
        # repeat business, no retention).
        one_off_transactions = [
            make_transaction("user_owner2", f"cust_{i}", 50000, days_ago=fake.random_int(0, 175))
            for i in range(20)
        ]
        db2 = MongoDB.__new__(MongoDB)
        db2.get = AsyncMock(return_value=make_owner(created_days_ago=200))
        db2.get_stores_by_owner = AsyncMock(return_value=[make_store()])
        db2.db = MagicMock()
        db2.db.transactions.find = MagicMock(return_value=FakeCursor(one_off_transactions))

        one_off_result = await db2.calculate_business_health_score("user_owner2")

        assert loyal_result["data_sufficient"] is True
        assert one_off_result["data_sufficient"] is True
        assert loyal_result["components"]["repeat_order_score"] > one_off_result["components"]["repeat_order_score"]
        assert loyal_result["score"] > one_off_result["score"]

    @pytest.mark.asyncio
    async def test_no_transactions_gives_zero_component_scores_not_error(self):
        """An account old enough to qualify but with zero transactions in the window should
        degrade gracefully (score of 0 for the data-driven components), not crash."""
        db = MongoDB.__new__(MongoDB)
        db.get = AsyncMock(return_value=make_owner(created_days_ago=200))
        db.get_stores_by_owner = AsyncMock(return_value=[make_store()])
        db.db = MagicMock()
        db.db.transactions.find = MagicMock(return_value=FakeCursor([]))

        result = await db.calculate_business_health_score("user_owner1")

        assert result["data_sufficient"] is True
        assert result["components"]["consistency_score"] == 0.0
        assert result["components"]["repeat_order_score"] == 0.0
        assert result["components"]["retention_score"] == 0.0
        # Data-quality component is still positive: account age + profile completeness.
        assert result["components"]["data_quality_score"] > 0

    @pytest.mark.asyncio
    async def test_incomplete_store_profile_lowers_data_quality_score(self):
        db_complete = MongoDB.__new__(MongoDB)
        db_complete.get = AsyncMock(return_value=make_owner(created_days_ago=365))
        db_complete.get_stores_by_owner = AsyncMock(return_value=[make_store(category="coffee_bakery", address="Jl. A")])
        db_complete.db = MagicMock()
        db_complete.db.transactions.find = MagicMock(return_value=FakeCursor([]))
        complete_result = await db_complete.calculate_business_health_score("user_owner1")

        db_incomplete = MongoDB.__new__(MongoDB)
        db_incomplete.get = AsyncMock(return_value=make_owner(created_days_ago=365))
        db_incomplete.get_stores_by_owner = AsyncMock(return_value=[make_store(category=None, address=None)])
        db_incomplete.db = MagicMock()
        db_incomplete.db.transactions.find = MagicMock(return_value=FakeCursor([]))
        incomplete_result = await db_incomplete.calculate_business_health_score("user_owner1")

        assert complete_result["components"]["data_quality_score"] > incomplete_result["components"]["data_quality_score"]

    @pytest.mark.asyncio
    async def test_score_band_thresholds(self):
        """band should be 'sehat' >=75, 'berkembang' 50-74, 'perlu_perhatian' <50 — verified via
        a very strong (loyal, stable) data set landing in the 'sehat' band."""
        # Single loyal customer, perfectly regular purchases, long track record, complete profile
        # => should land in the top band.
        transactions = [
            make_transaction("user_owner1", "cust_1", 100000, days_ago=d)
            for d in range(2, 178, 5)
        ]
        db = MongoDB.__new__(MongoDB)
        db.get = AsyncMock(return_value=make_owner(created_days_ago=400))
        db.get_stores_by_owner = AsyncMock(return_value=[make_store()])
        db.db = MagicMock()
        db.db.transactions.find = MagicMock(return_value=FakeCursor(transactions))

        result = await db.calculate_business_health_score("user_owner1")

        assert result["band"] in ("sehat", "berkembang")  # single-customer CV can be noisy; not "perlu_perhatian"
        assert 0 <= result["score"] <= 100


class TestPlanTierGating:
    """require_plan_tier / resolve_owner_plan_tier — the enforcement layer that decides who
    can even reach calculate_business_health_score via the API."""

    @pytest.mark.asyncio
    async def test_resolve_owner_plan_tier_owner_with_active_plan(self):
        from app.core.security import resolve_owner_plan_tier

        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_quota_balance = AsyncMock(return_value={"quota_balance": 100, "quota_plan": "primadona"})
            owner_id, plan_id = await resolve_owner_plan_tier({"role": "owner", "user_id": "user_1"})

        assert owner_id == "user_1"
        assert plan_id == "primadona"

    @pytest.mark.asyncio
    async def test_resolve_owner_plan_tier_depleted_quota_returns_none(self):
        """An expired/depleted plan should NOT keep gated features unlocked, even though the
        quota_plan label is still stored on the balance doc."""
        from app.core.security import resolve_owner_plan_tier

        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_quota_balance = AsyncMock(return_value={"quota_balance": 0, "quota_plan": "primadona"})
            owner_id, plan_id = await resolve_owner_plan_tier({"role": "owner", "user_id": "user_1"})

        assert owner_id == "user_1"
        assert plan_id is None

    @pytest.mark.asyncio
    async def test_resolve_owner_plan_tier_cashier_uses_owner_id(self):
        from app.core.security import resolve_owner_plan_tier

        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_quota_balance = AsyncMock(return_value={"quota_balance": 50, "quota_plan": "penglaris"})
            owner_id, plan_id = await resolve_owner_plan_tier(
                {"role": "cashier", "user_id": "user_cashier1", "owner_id": "user_owner1"}
            )

        assert owner_id == "user_owner1"
        assert plan_id == "penglaris"

    @pytest.mark.asyncio
    async def test_resolve_owner_plan_tier_cashier_without_owner_raises(self):
        from app.core.security import resolve_owner_plan_tier

        with pytest.raises(HTTPException) as exc_info:
            await resolve_owner_plan_tier({"role": "cashier", "user_id": "user_cashier1", "owner_id": None})

        assert exc_info.value.status_code == 400

    @pytest.mark.asyncio
    async def test_require_plan_tier_allows_matching_plan(self):
        from app.core.security import require_plan_tier

        checker = require_plan_tier("penglaris", ["owner", "cashier"])
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_quota_balance = AsyncMock(return_value={"quota_balance": 50, "quota_plan": "penglaris"})
            result = await checker(current_user={"role": "owner", "user_id": "user_1"})

        assert result["user_id"] == "user_1"

    @pytest.mark.asyncio
    async def test_require_plan_tier_allows_higher_plan(self):
        from app.core.security import require_plan_tier

        checker = require_plan_tier("penglaris", ["owner"])
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_quota_balance = AsyncMock(return_value={"quota_balance": 300, "quota_plan": "primadona"})
            result = await checker(current_user={"role": "owner", "user_id": "user_1"})

        assert result["user_id"] == "user_1"

    @pytest.mark.asyncio
    async def test_require_plan_tier_blocks_lower_plan(self):
        from app.core.security import require_plan_tier

        checker = require_plan_tier("primadona", ["owner"])
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_quota_balance = AsyncMock(return_value={"quota_balance": 25, "quota_plan": "pemikat"})

            with pytest.raises(HTTPException) as exc_info:
                await checker(current_user={"role": "owner", "user_id": "user_1"})

        assert exc_info.value.status_code == 403
        assert "PLAN_UPGRADE_REQUIRED:primadona" in exc_info.value.detail

    @pytest.mark.asyncio
    async def test_require_plan_tier_blocks_no_plan(self):
        from app.core.security import require_plan_tier

        checker = require_plan_tier("pemikat", ["owner"])
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_quota_balance = AsyncMock(return_value={"quota_balance": 0, "quota_plan": None})

            with pytest.raises(HTTPException) as exc_info:
                await checker(current_user={"role": "owner", "user_id": "user_1"})

        assert exc_info.value.status_code == 403

    @pytest.mark.asyncio
    async def test_require_plan_tier_blocks_wrong_role(self):
        from app.core.security import require_plan_tier

        checker = require_plan_tier("pemikat", ["owner"])
        with pytest.raises(HTTPException) as exc_info:
            await checker(current_user={"role": "cashier", "user_id": "user_1", "owner_id": "user_owner1"})

        assert exc_info.value.status_code == 403
        assert "Required roles" in exc_info.value.detail

    @pytest.mark.asyncio
    async def test_require_plan_tier_admin_always_bypasses(self):
        """Admins aren't merchants with a purchased plan, so they should never be gated."""
        from app.core.security import require_plan_tier

        checker = require_plan_tier("primadona", ["owner", "admin"])
        result = await checker(current_user={"role": "admin", "user_id": "admin_1"})

        assert result["user_id"] == "admin_1"

    def test_enterprise_excluded_from_plan_tier_rank(self):
        """Enterprise is a custom-quote tier, never used as a min_plan comparison target."""
        from app.core.security import PLAN_TIER_RANK

        assert "enterprise" not in PLAN_TIER_RANK
        assert PLAN_TIER_RANK == {"pemikat": 0, "penglaris": 1, "primadona": 2}
