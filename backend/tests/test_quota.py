"""
Tests for the quota/token billing system (backend/app/api/quota.py,
backend/app/services/mongodb.py quota methods) — the model that replaced the legacy
14-day-trial/5%-fee billing.

Note: conftest.py replaces `app.services.mongodb` in sys.modules with a MagicMock (the rest
of the suite only ever patches the module-level `db` singleton, never imports the real
MongoDB class). Tests below that need the real quota arithmetic temporarily remove that
mocked entry and do a normal `importlib.import_module`, then restore the mock.
"""
import importlib
import sys
import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from fastapi import HTTPException

from app.core.config import (
    PRICING_PLANS, PRICING_PLANS_BY_ID,
    QUOTA_STATUS_SAFE_THRESHOLD, QUOTA_STATUS_LOW_THRESHOLD,
)


def _load_real_mongodb_module():
    mocked_entry = sys.modules.pop('app.services.mongodb', None)
    try:
        module = importlib.import_module('app.services.mongodb')
    finally:
        if mocked_entry is not None:
            sys.modules['app.services.mongodb'] = mocked_entry
    return module


_real_mongodb = _load_real_mongodb_module()
MongoDB = _real_mongodb.MongoDB


class TestQuotaStatusLabel:
    """get_quota_status_label — drives the aman/perlu_top_up/kritis badge shown to merchants."""

    def test_at_or_above_safe_threshold_is_aman(self):
        db = MongoDB.__new__(MongoDB)
        assert db.get_quota_status_label(QUOTA_STATUS_SAFE_THRESHOLD) == "aman"
        assert db.get_quota_status_label(QUOTA_STATUS_SAFE_THRESHOLD + 100) == "aman"

    def test_between_low_and_safe_is_perlu_top_up(self):
        db = MongoDB.__new__(MongoDB)
        assert db.get_quota_status_label(QUOTA_STATUS_LOW_THRESHOLD) == "perlu_top_up"
        assert db.get_quota_status_label(QUOTA_STATUS_SAFE_THRESHOLD - 1) == "perlu_top_up"

    def test_below_low_threshold_is_kritis(self):
        db = MongoDB.__new__(MongoDB)
        assert db.get_quota_status_label(QUOTA_STATUS_LOW_THRESHOLD - 1) == "kritis"
        assert db.get_quota_status_label(0) == "kritis"


class TestGetQuotaBalance:
    @pytest.mark.asyncio
    async def test_existing_balance_gets_status_attached(self):
        db = MongoDB.__new__(MongoDB)
        db.db = MagicMock()
        existing_doc = {
            "quota_balance_id": "qbal_1", "owner_id": "user_1",
            "quota_balance": 5, "quota_plan": "pemikat",
        }
        db.db.quota_balances.find_one = AsyncMock(return_value=existing_doc)
        db._serialize_doc = MagicMock(side_effect=lambda d, *_: dict(d))

        result = await db.get_quota_balance("user_1")

        assert result["status"] == "kritis"  # 5 < QUOTA_STATUS_LOW_THRESHOLD (10)

    @pytest.mark.asyncio
    async def test_no_balance_doc_lazily_creates_zero_balance(self):
        """First-time owner with no quota_balances doc yet should get a fresh zero-balance
        record inserted, not a 404/error."""
        db = MongoDB.__new__(MongoDB)
        db.db = MagicMock()
        db.db.quota_balances.find_one = AsyncMock(return_value=None)
        db.db.quota_balances.insert_one = AsyncMock()
        db._generate_id = MagicMock(return_value="qbal_new123")
        db._serialize_doc = MagicMock(side_effect=lambda d, *_: dict(d))

        result = await db.get_quota_balance("user_new")

        db.db.quota_balances.insert_one.assert_called_once()
        assert result["quota_balance"] == 0
        assert result["quota_plan"] is None
        assert result["status"] == "kritis"


class TestDeductQuota:
    """deduct_quota is the hard-block point for feature access when tokens run out — the
    $gte guard is what prevents a race between check-then-deduct from letting balance go negative."""

    @pytest.mark.asyncio
    async def test_deduct_success_when_sufficient_balance(self):
        db = MongoDB.__new__(MongoDB)
        db.db = MagicMock()
        db.get_quota_balance = AsyncMock(return_value={"quota_balance": 100})
        db.db.quota_balances.find_one_and_update = AsyncMock(
            return_value={"quota_balance": 99, "owner_id": "user_1"}
        )
        db._write_quota_ledger = AsyncMock()
        db._serialize_doc = MagicMock(side_effect=lambda d, *_: dict(d))

        result = await db.deduct_quota("user_1", amount=1, reason="transaction", description="test")

        assert result["quota_balance"] == 99
        assert result["status"] == "aman"  # 99 >= QUOTA_STATUS_SAFE_THRESHOLD (50)
        db._write_quota_ledger.assert_awaited_once()

    @pytest.mark.asyncio
    async def test_deduct_raises_valueerror_when_insufficient(self):
        """This is the exact failure path transactions.py/rewards.py convert into an HTTP
        402/403 — it must raise ValueError, not silently go negative."""
        db = MongoDB.__new__(MongoDB)
        db.db = MagicMock()
        db.get_quota_balance = AsyncMock(
            side_effect=[{"quota_balance": 0}, {"quota_balance": 0}]
        )
        db.db.quota_balances.find_one_and_update = AsyncMock(return_value=None)  # $gte guard failed

        with pytest.raises(ValueError, match="Kuota tidak cukup"):
            await db.deduct_quota("user_1", amount=1, reason="transaction", description="test")


class TestCreditQuotaExtendsExpiry:
    """credit_quota's active_days handling — a merchant topping up while an existing,
    unexpired quota_expires_at is on file must have that time ADDED to, never shortened
    or replaced outright. See mongodb.py credit_quota()."""

    @pytest.mark.asyncio
    async def test_topup_with_unexpired_balance_extends_from_existing_expiry(self):
        """Existing expiry is far in the future and the new plan's active_days is shorter —
        the bug this guards against would have set the new expiry to now+active_days,
        which is EARLIER than the existing expiry (a regression that shortens paid-for time)."""
        from datetime import datetime, timedelta

        db = MongoDB.__new__(MongoDB)
        db.db = MagicMock()
        existing_expiry = datetime.utcnow() + timedelta(days=60)
        db.get_quota_balance = AsyncMock(return_value={
            "quota_balance": 10, "quota_expires_at": existing_expiry,
        })
        db.db.quota_balances.find_one_and_update = AsyncMock(
            return_value={"quota_balance": 35, "owner_id": "user_1"}
        )
        db._write_quota_ledger = AsyncMock()
        db._serialize_doc = MagicMock(side_effect=lambda d, *_: dict(d))

        await db.credit_quota("user_1", amount=25, plan_id="pemikat", active_days=14)

        set_data = db.db.quota_balances.find_one_and_update.call_args.args[1]['$set']
        new_expiry = set_data['quota_expires_at']
        assert new_expiry == existing_expiry + timedelta(days=14)
        assert new_expiry > existing_expiry  # never shortened

    @pytest.mark.asyncio
    async def test_topup_with_expired_balance_starts_from_now(self):
        """Existing quota_expires_at is already in the past — it must not be used as the
        base (that would resurrect a dead plan's stale date); the new window starts fresh
        from now."""
        from datetime import datetime, timedelta

        db = MongoDB.__new__(MongoDB)
        db.db = MagicMock()
        past_expiry = datetime.utcnow() - timedelta(days=5)
        db.get_quota_balance = AsyncMock(return_value={
            "quota_balance": 0, "quota_expires_at": past_expiry,
        })
        db.db.quota_balances.find_one_and_update = AsyncMock(
            return_value={"quota_balance": 25, "owner_id": "user_1"}
        )
        db._write_quota_ledger = AsyncMock()
        db._serialize_doc = MagicMock(side_effect=lambda d, *_: dict(d))

        before = datetime.utcnow()
        await db.credit_quota("user_1", amount=25, plan_id="pemikat", active_days=28)
        after = datetime.utcnow()

        set_data = db.db.quota_balances.find_one_and_update.call_args.args[1]['$set']
        new_expiry = set_data['quota_expires_at']
        assert before + timedelta(days=28) <= new_expiry <= after + timedelta(days=28)

    @pytest.mark.asyncio
    async def test_first_ever_topup_with_no_prior_expiry_starts_from_now(self):
        """Brand-new owner, quota_expires_at is None — baseline behavior must still work."""
        from datetime import datetime, timedelta

        db = MongoDB.__new__(MongoDB)
        db.db = MagicMock()
        db.get_quota_balance = AsyncMock(return_value={
            "quota_balance": 0, "quota_expires_at": None,
        })
        db.db.quota_balances.find_one_and_update = AsyncMock(
            return_value={"quota_balance": 25, "owner_id": "user_1"}
        )
        db._write_quota_ledger = AsyncMock()
        db._serialize_doc = MagicMock(side_effect=lambda d, *_: dict(d))

        before = datetime.utcnow()
        await db.credit_quota("user_1", amount=25, plan_id="pemikat", active_days=28)
        after = datetime.utcnow()

        set_data = db.db.quota_balances.find_one_and_update.call_args.args[1]['$set']
        new_expiry = set_data['quota_expires_at']
        assert before + timedelta(days=28) <= new_expiry <= after + timedelta(days=28)

    @pytest.mark.asyncio
    async def test_quota_balance_still_accumulates_via_inc(self):
        """Regression guard: the token balance itself must keep using $inc regardless of
        the expiry-date fix — this is the part that was already correct."""
        from datetime import datetime, timedelta

        db = MongoDB.__new__(MongoDB)
        db.db = MagicMock()
        db.get_quota_balance = AsyncMock(return_value={
            "quota_balance": 10, "quota_expires_at": datetime.utcnow() + timedelta(days=10),
        })
        db.db.quota_balances.find_one_and_update = AsyncMock(
            return_value={"quota_balance": 35, "owner_id": "user_1"}
        )
        db._write_quota_ledger = AsyncMock()
        db._serialize_doc = MagicMock(side_effect=lambda d, *_: dict(d))

        await db.credit_quota("user_1", amount=25, plan_id="pemikat", active_days=28)

        update_ops = db.db.quota_balances.find_one_and_update.call_args.args[1]
        assert update_ops['$inc'] == {'quota_balance': 25}


class TestQuotaTopupBusinessRules:
    """POST /quota/owner/topup — Enterprise must never be auto-purchasable; price/quota
    amounts must come from server-side PRICING_PLANS_BY_ID, never trusted from the client."""

    @pytest.mark.asyncio
    async def test_enterprise_topup_rejected(self):
        from app.api.quota import create_topup
        from app.models.schemas import QuotaTopupRequest, QuotaPlanId

        request_data = QuotaTopupRequest(plan_id=QuotaPlanId.ENTERPRISE, payment_method="bank_transfer")

        with pytest.raises(HTTPException) as exc_info:
            await create_topup(request_data, current_user={"role": "owner", "user_id": "user_1"})

        assert exc_info.value.status_code == 400
        assert "Enterprise" in exc_info.value.detail

    @pytest.mark.asyncio
    async def test_valid_plan_topup_uses_server_side_pricing(self):
        from app.api.quota import create_topup
        from app.models.schemas import QuotaTopupRequest, QuotaPlanId
        from datetime import datetime

        request_data = QuotaTopupRequest(plan_id=QuotaPlanId.PENGLARIS, payment_method="bank_transfer")
        expected_plan = PRICING_PLANS_BY_ID["penglaris"]

        with patch('app.api.quota.db') as mock_db:
            mock_db.create_quota_topup = AsyncMock(return_value={
                "id": "topup_1", "owner_id": "user_1",
                "plan_id": "penglaris", "quota": expected_plan["quota"],
                "amount": expected_plan["price"],
                "payment_method": "bank_transfer", "status": "pending",
                "payment_proof": None, "rejection_reason": None, "verified_at": None,
                "created_at": datetime.utcnow(),
            })

            await create_topup(request_data, current_user={"role": "owner", "user_id": "user_1"})

            call_kwargs = mock_db.create_quota_topup.call_args.kwargs
            assert call_kwargs["plan"]["price"] == expected_plan["price"]
            assert call_kwargs["plan"]["quota"] == expected_plan["quota"]

    @pytest.mark.asyncio
    async def test_admin_adjust_zero_delta_rejected(self):
        from app.api.quota import admin_adjust_quota
        from app.models.schemas import QuotaAdminAdjustment

        with pytest.raises(HTTPException) as exc_info:
            await admin_adjust_quota(
                owner_id="user_1",
                data=QuotaAdminAdjustment(delta=0, reason="test"),
                current_user={"role": "admin", "user_id": "admin_1"},
            )

        assert exc_info.value.status_code == 400

    @pytest.mark.asyncio
    async def test_admin_adjust_negative_delta_insufficient_balance_returns_400(self):
        from app.api.quota import admin_adjust_quota
        from app.models.schemas import QuotaAdminAdjustment

        with patch('app.api.quota.db') as mock_db:
            mock_db.deduct_quota = AsyncMock(side_effect=ValueError("Kuota tidak cukup. Sisa kuota: 0, dibutuhkan: 10"))

            with pytest.raises(HTTPException) as exc_info:
                await admin_adjust_quota(
                    owner_id="user_1",
                    data=QuotaAdminAdjustment(delta=-10, reason="correction"),
                    current_user={"role": "admin", "user_id": "admin_1"},
                )

        assert exc_info.value.status_code == 400


class TestPricingPlansIntegrity:
    """Sanity checks on the pricing catalog itself — these are the numbers merchants pay
    against, so a typo here is a direct revenue/trust bug."""

    def test_all_self_service_plans_have_positive_quota_and_price(self):
        for plan in PRICING_PLANS:
            if plan["id"] == "enterprise":
                continue
            assert plan["quota"] > 0, f"{plan['id']} must have positive quota"
            assert plan["price"] > 0, f"{plan['id']} must have positive price"
            assert plan["active_days"] > 0, f"{plan['id']} must have positive active_days"

    def test_plan_ids_match_plan_tier_rank(self):
        """Every plan that participates in tier gating must exist in both places consistently."""
        from app.core.security import PLAN_TIER_RANK

        for plan_id in PLAN_TIER_RANK:
            assert plan_id in PRICING_PLANS_BY_ID, f"{plan_id} missing from PRICING_PLANS_BY_ID"

    def test_higher_tier_plans_cost_more(self):
        """Pemikat < Penglaris < Primadona by price — a basic pricing-ladder sanity check."""
        pemikat = PRICING_PLANS_BY_ID["pemikat"]["price"]
        penglaris = PRICING_PLANS_BY_ID["penglaris"]["price"]
        primadona = PRICING_PLANS_BY_ID["primadona"]["price"]
        assert pemikat < penglaris < primadona
