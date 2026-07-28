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
    QUOTA_STATUS_LOW_THRESHOLD, QUOTA_STATUS_LOW_DAYS,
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
    """get_quota_status_label — drives the aman/kritis badge shown to merchants.
    "kritis" fires when EITHER the token balance OR the days-remaining leg is low —
    each condition independently warrants a top-up prompt (token exhaustion halts
    WhatsApp notifications; expiry halts everything regardless of leftover tokens)."""

    def test_fresh_small_plan_full_balance_far_expiry_is_aman(self):
        """Exact reproduction of the original reported bug: Pemikat plan, 25/25 tokens,
        expiry months away — must be 'aman', not 'kritis'."""
        from datetime import datetime, timedelta
        db = MongoDB.__new__(MongoDB)
        expiry = datetime.utcnow() + timedelta(days=30)
        assert db.get_quota_status_label(25, expiry) == "aman"

    def test_low_balance_and_low_days_is_kritis(self):
        from datetime import datetime, timedelta
        db = MongoDB.__new__(MongoDB)
        expiry = datetime.utcnow() + timedelta(days=3)
        assert db.get_quota_status_label(5, expiry) == "kritis"

    def test_low_balance_alone_with_far_expiry_is_kritis(self):
        """OR, not AND: low tokens alone must trigger kritis even with plenty of time left —
        this is giftupoint1's scenario (Pemikat, <10 tokens, expiry months away)."""
        from datetime import datetime, timedelta
        db = MongoDB.__new__(MongoDB)
        expiry = datetime.utcnow() + timedelta(days=30)
        assert db.get_quota_status_label(5, expiry) == "kritis"

    def test_low_days_alone_with_high_balance_is_kritis(self):
        """OR, not AND: expiry approaching alone must trigger kritis even with tokens still
        plentiful — this is giftupoint2's scenario (Penglaris, <=7 days left, high balance)."""
        from datetime import datetime, timedelta
        db = MongoDB.__new__(MongoDB)
        expiry = datetime.utcnow() + timedelta(days=2)
        assert db.get_quota_status_label(100, expiry) == "kritis"

    def test_zero_balance_is_always_kritis(self):
        db = MongoDB.__new__(MongoDB)
        assert db.get_quota_status_label(0) == "kritis"

    def test_high_balance_with_far_expiry_is_aman(self):
        from datetime import datetime, timedelta
        db = MongoDB.__new__(MongoDB)
        expiry = datetime.utcnow() + timedelta(days=30)
        assert db.get_quota_status_label(100, expiry) == "aman"

    def test_low_balance_with_no_expiry_on_record_is_kritis(self):
        """No quota_expires_at yet (e.g. never topped up) — token leg alone still governs."""
        db = MongoDB.__new__(MongoDB)
        assert db.get_quota_status_label(5, None) == "kritis"

    def test_high_balance_with_no_expiry_on_record_is_aman(self):
        db = MongoDB.__new__(MongoDB)
        assert db.get_quota_status_label(100, None) == "aman"


class TestQuotaStatusReason:
    """get_quota_status_reason — the code that lets the frontend show the right message
    ('Perpanjang Masa Aktif...' vs 'Perpanjang Penggunaan Giftupoint...') for *why* the
    merchant is in kritis, since the binary status alone can't distinguish the two."""

    def test_only_token_low_is_token_low(self):
        from datetime import datetime, timedelta
        db = MongoDB.__new__(MongoDB)
        expiry = datetime.utcnow() + timedelta(days=60)
        assert db.get_quota_status_reason(8, expiry) == "token_low"

    def test_only_days_low_is_expiry_soon(self):
        from datetime import datetime, timedelta
        db = MongoDB.__new__(MongoDB)
        expiry = datetime.utcnow() + timedelta(days=5)
        assert db.get_quota_status_reason(40, expiry) == "expiry_soon"

    def test_both_low_is_both(self):
        from datetime import datetime, timedelta
        db = MongoDB.__new__(MongoDB)
        expiry = datetime.utcnow() + timedelta(days=2)
        assert db.get_quota_status_reason(5, expiry) == "both"

    def test_zero_balance_is_exhausted_regardless_of_expiry(self):
        from datetime import datetime, timedelta
        db = MongoDB.__new__(MongoDB)
        expiry = datetime.utcnow() + timedelta(days=12)
        assert db.get_quota_status_reason(0, expiry) == "exhausted"

    def test_neither_low_is_aman(self):
        from datetime import datetime, timedelta
        db = MongoDB.__new__(MongoDB)
        expiry = datetime.utcnow() + timedelta(days=60)
        assert db.get_quota_status_reason(100, expiry) == "aman"


class TestGetQuotaBalance:
    @pytest.mark.asyncio
    async def test_existing_balance_gets_status_attached(self):
        db = MongoDB.__new__(MongoDB)
        db.db = MagicMock()
        from datetime import datetime, timedelta
        existing_doc = {
            "quota_balance_id": "qbal_1", "owner_id": "user_1",
            "quota_balance": 5, "quota_plan": "pemikat",
            "quota_expires_at": datetime.utcnow() + timedelta(days=3),
        }
        db.db.quota_balances.find_one = AsyncMock(return_value=existing_doc)
        db._serialize_doc = MagicMock(side_effect=lambda d, *_: dict(d))

        result = await db.get_quota_balance("user_1")

        assert result["status"] == "kritis"  # balance <= 10 and expiry <= 7 days away (both legs low)
        assert result["status_reason"] == "both"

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
        assert result["status"] == "aman"  # 99 well above the low-balance threshold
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
        new_expiry_expected = existing_expiry + timedelta(days=14)
        db.get_quota_balance = AsyncMock(return_value={
            "quota_balance": 10, "quota_expires_at": existing_expiry,
        })
        db.db.quota_balances.find_one_and_update = AsyncMock(
            return_value={"quota_balance": 35, "owner_id": "user_1", "quota_expires_at": new_expiry_expected}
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
            return_value={"quota_balance": 25, "owner_id": "user_1", "quota_expires_at": datetime.utcnow() + timedelta(days=28)}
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
            return_value={"quota_balance": 25, "owner_id": "user_1", "quota_expires_at": datetime.utcnow() + timedelta(days=28)}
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
            return_value={"quota_balance": 35, "owner_id": "user_1", "quota_expires_at": datetime.utcnow() + timedelta(days=38)}
        )
        db._write_quota_ledger = AsyncMock()
        db._serialize_doc = MagicMock(side_effect=lambda d, *_: dict(d))

        await db.credit_quota("user_1", amount=25, plan_id="pemikat", active_days=28)

        update_ops = db.db.quota_balances.find_one_and_update.call_args.args[1]
        assert update_ops['$inc'] == {'quota_balance': 25}


class TestCreditQuotaStatusRecovery:
    """A merchant sitting in 'kritis' (low balance AND expiry close) who tops up must come
    back out to 'aman' — the status is recomputed from the fresh balance/expiry on every
    credit_quota() call, never cached from before the top-up."""

    @pytest.mark.asyncio
    async def test_topup_from_kritis_recovers_to_aman(self):
        from datetime import datetime, timedelta

        db = MongoDB.__new__(MongoDB)
        db.db = MagicMock()
        existing_expiry = datetime.utcnow() + timedelta(days=2)  # kritis: <=7 days left
        db.get_quota_balance = AsyncMock(return_value={
            "quota_balance": 3, "quota_expires_at": existing_expiry,  # kritis: <=10 tokens
        })
        new_balance = 3 + 25  # 28, > QUOTA_STATUS_LOW_THRESHOLD (10)
        new_expiry = existing_expiry + timedelta(days=28)  # far beyond QUOTA_STATUS_LOW_DAYS (7)
        db.db.quota_balances.find_one_and_update = AsyncMock(
            return_value={"quota_balance": new_balance, "owner_id": "user_1", "quota_expires_at": new_expiry}
        )
        db._write_quota_ledger = AsyncMock()
        db._serialize_doc = MagicMock(side_effect=lambda d, *_: dict(d))

        result = await db.credit_quota("user_1", amount=25, plan_id="pemikat", active_days=28)

        assert result["quota_balance"] == 28
        assert result["status"] == "aman"
        assert result["status_reason"] == "aman"

    @pytest.mark.asyncio
    async def test_topup_that_only_clears_token_leg_stays_kritis_via_expiry(self):
        """OR semantics: a top-up that fixes the token leg but leaves the expiry leg still
        close must NOT report 'aman' — the merchant still needs to renew soon."""
        from datetime import datetime, timedelta

        db = MongoDB.__new__(MongoDB)
        db.db = MagicMock()
        existing_expiry = datetime.utcnow() + timedelta(days=2)
        db.get_quota_balance = AsyncMock(return_value={
            "quota_balance": 3, "quota_expires_at": existing_expiry,
        })
        # amount=25 credited but active_days=None (e.g. an admin balance adjustment, not a
        # plan top-up) — expiry is left untouched, still <=7 days away.
        new_balance = 3 + 25
        db.db.quota_balances.find_one_and_update = AsyncMock(
            return_value={"quota_balance": new_balance, "owner_id": "user_1", "quota_expires_at": existing_expiry}
        )
        db._write_quota_ledger = AsyncMock()
        db._serialize_doc = MagicMock(side_effect=lambda d, *_: dict(d))

        result = await db.credit_quota("user_1", amount=25, reason="admin_adjustment", description="test")

        assert result["quota_balance"] == 28
        assert result["status"] == "kritis"
        assert result["status_reason"] == "expiry_soon"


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


class TestRequireQuotaAvailable:
    """require_quota_available — the dependency gating POST /customers, POST /rewards,
    POST /transactions and POST /rewards/redemptions*. Must hard-block on EITHER leg going
    bad: zero tokens with time left, or tokens left with a lapsed active period, or both."""

    @pytest.mark.asyncio
    async def test_zero_balance_with_future_expiry_is_blocked(self):
        """Tokens exhausted, active period still running — must still 402."""
        from datetime import datetime, timedelta
        from app.core.security import require_quota_available

        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_quota_balance = AsyncMock(return_value={
                "quota_balance": 0, "quota_expires_at": datetime.utcnow() + timedelta(days=30),
            })
            checker = require_quota_available(["owner"])

            with pytest.raises(HTTPException) as exc_info:
                await checker(current_user={"role": "owner", "user_id": "user_1"})

        assert exc_info.value.status_code == 402
        assert "habis" in exc_info.value.detail.lower()

    @pytest.mark.asyncio
    async def test_positive_balance_with_lapsed_expiry_is_blocked(self):
        """Tokens still on the books, but the active period already ended — must still 402,
        not silently let the merchant keep operating on leftover tokens forever."""
        from datetime import datetime, timedelta
        from app.core.security import require_quota_available

        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_quota_balance = AsyncMock(return_value={
                "quota_balance": 500, "quota_expires_at": datetime.utcnow() - timedelta(days=1),
            })
            checker = require_quota_available(["owner"])

            with pytest.raises(HTTPException) as exc_info:
                await checker(current_user={"role": "owner", "user_id": "user_1"})

        assert exc_info.value.status_code == 402
        assert "masa aktif" in exc_info.value.detail.lower()

    @pytest.mark.asyncio
    async def test_zero_balance_and_lapsed_expiry_is_blocked(self):
        """Both legs gone — must still 402 (balance check short-circuits first, same result)."""
        from datetime import datetime, timedelta
        from app.core.security import require_quota_available

        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_quota_balance = AsyncMock(return_value={
                "quota_balance": 0, "quota_expires_at": datetime.utcnow() - timedelta(days=1),
            })
            checker = require_quota_available(["owner"])

            with pytest.raises(HTTPException) as exc_info:
                await checker(current_user={"role": "owner", "user_id": "user_1"})

        assert exc_info.value.status_code == 402

    @pytest.mark.asyncio
    async def test_positive_balance_with_future_expiry_passes(self):
        """Healthy plan — both legs fine — must pass through untouched."""
        from datetime import datetime, timedelta
        from app.core.security import require_quota_available

        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_quota_balance = AsyncMock(return_value={
                "quota_balance": 25, "quota_expires_at": datetime.utcnow() + timedelta(days=30),
            })
            checker = require_quota_available(["owner"])

            result = await checker(current_user={"role": "owner", "user_id": "user_1"})

        assert result == {"role": "owner", "user_id": "user_1"}

    @pytest.mark.asyncio
    async def test_cashier_gates_against_owners_shared_balance(self):
        """Cashiers don't have their own quota_balances doc — the gate must resolve to the
        owner_id and block the cashier the same way it would block the owner."""
        from datetime import datetime, timedelta
        from app.core.security import require_quota_available

        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_quota_balance = AsyncMock(return_value={
                "quota_balance": 0, "quota_expires_at": datetime.utcnow() + timedelta(days=30),
            })
            checker = require_quota_available(["cashier"])

            with pytest.raises(HTTPException) as exc_info:
                await checker(current_user={"role": "cashier", "user_id": "cashier_1", "owner_id": "owner_1"})

        mock_db.get_quota_balance.assert_awaited_once_with("owner_1")
        assert exc_info.value.status_code == 402


class TestDeductQuotaActivePeriodGuard:
    """deduct_quota's require_active_period flag — the atomic, race-free second line of
    defense (Mongo query itself excludes lapsed docs) behind require_quota_available's
    pre-check for the same rule: tokens alone are not enough once the active period lapses."""

    @pytest.mark.asyncio
    async def test_deduct_blocked_when_expired_even_with_balance(self):
        from datetime import datetime, timedelta

        db = MongoDB.__new__(MongoDB)
        db.db = MagicMock()
        db.get_quota_balance = AsyncMock(return_value={
            "quota_balance": 500, "quota_expires_at": datetime.utcnow() - timedelta(days=1),
        })
        # The Mongo query itself now filters on quota_expires_at > now, so an expired doc
        # never matches — find_one_and_update returns None just like the insufficient-balance case.
        db.db.quota_balances.find_one_and_update = AsyncMock(return_value=None)

        with pytest.raises(ValueError, match="[Mm]asa aktif"):
            await db.deduct_quota("user_1", amount=1, reason="tx_notification", description="test")

        query = db.db.quota_balances.find_one_and_update.call_args.args[0]
        assert "quota_expires_at" in query
        assert "$gt" in query["quota_expires_at"]

    @pytest.mark.asyncio
    async def test_admin_adjustment_bypasses_active_period_check(self):
        """require_active_period=False (used by admin_adjust_quota) must NOT filter on
        quota_expires_at — admin corrections apply regardless of the merchant's plan state."""
        from datetime import datetime, timedelta

        db = MongoDB.__new__(MongoDB)
        db.db = MagicMock()
        db.get_quota_balance = AsyncMock(return_value={
            "quota_balance": 500, "quota_expires_at": datetime.utcnow() - timedelta(days=1),
        })
        db.db.quota_balances.find_one_and_update = AsyncMock(
            return_value={"quota_balance": 490, "owner_id": "user_1", "quota_expires_at": datetime.utcnow() - timedelta(days=1)}
        )
        db._write_quota_ledger = AsyncMock()
        db._serialize_doc = MagicMock(side_effect=lambda d, *_: dict(d))

        result = await db.deduct_quota(
            "user_1", amount=10, reason="admin_adjustment", description="test",
            require_active_period=False
        )

        query = db.db.quota_balances.find_one_and_update.call_args.args[0]
        assert "quota_expires_at" not in query
        assert result["quota_balance"] == 490

    @pytest.mark.asyncio
    async def test_deduct_succeeds_when_balance_and_expiry_both_fine(self):
        from datetime import datetime, timedelta

        db = MongoDB.__new__(MongoDB)
        db.db = MagicMock()
        future_expiry = datetime.utcnow() + timedelta(days=30)
        db.get_quota_balance = AsyncMock(return_value={"quota_balance": 25, "quota_expires_at": future_expiry})
        db.db.quota_balances.find_one_and_update = AsyncMock(
            return_value={"quota_balance": 24, "owner_id": "user_1", "quota_expires_at": future_expiry}
        )
        db._write_quota_ledger = AsyncMock()
        db._serialize_doc = MagicMock(side_effect=lambda d, *_: dict(d))

        result = await db.deduct_quota("user_1", amount=1, reason="tx_notification", description="test")

        assert result["quota_balance"] == 24
        db._write_quota_ledger.assert_awaited_once()
