from fastapi import APIRouter, HTTPException, status, Depends, Query
from typing import List, Optional
from ..models.schemas import (
    QuotaPlan, QuotaBalanceResponse, QuotaLedgerEntry,
    QuotaTopupRequest, QuotaTopupResponse, QuotaTopupPaymentProofUpload,
    QuotaAdminAdjustment, MerchantQuotaInfo, AdminDashboardQuotaSummary
)
from ..core.security import get_current_user, require_role
from ..core.config import PRICING_PLANS, PRICING_PLANS_BY_ID
from ..services.mongodb import db

router = APIRouter(prefix="/quota", tags=["Quota / Token Billing"])


def _resolve_owner_id(current_user: dict) -> str:
    """Owners use their own user_id; cashiers act on behalf of their owner's quota balance."""
    if current_user.get("role") == "owner":
        return current_user["user_id"]
    owner_id = current_user.get("owner_id")
    if not owner_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="User has no associated owner")
    return owner_id


# ============= PUBLIC =============

@router.get("/plans", response_model=List[QuotaPlan])
async def get_plans():
    """Public: the 4 quota packages shown on the landing page and survey plan-selection step."""
    return [QuotaPlan(**p) for p in PRICING_PLANS]


# ============= OWNER =============

@router.get("/owner/balance", response_model=QuotaBalanceResponse)
async def get_owner_balance(current_user: dict = Depends(get_current_user)):
    """Current quota balance, plan, expiry and status band (aman/kritis)."""
    owner_id = _resolve_owner_id(current_user)
    balance = await db.get_quota_balance(owner_id)
    return QuotaBalanceResponse(**balance)


@router.get("/owner/ledger", response_model=List[QuotaLedgerEntry])
async def get_owner_ledger(
    limit: int = Query(50, ge=1, le=200),
    skip: int = Query(0, ge=0),
    current_user: dict = Depends(get_current_user)
):
    """Paginated history of quota deductions/top-ups/adjustments for the owner."""
    owner_id = _resolve_owner_id(current_user)
    entries = await db.get_quota_ledger(owner_id, limit=limit, skip=skip)
    return [QuotaLedgerEntry(**e) for e in entries]


@router.post("/owner/topup", response_model=QuotaTopupResponse, status_code=status.HTTP_201_CREATED)
async def create_topup(
    data: QuotaTopupRequest,
    current_user: dict = Depends(require_role(["owner"]))
):
    """Owner starts a top-up: creates a pending request with price/quota resolved server-side."""
    plan = PRICING_PLANS_BY_ID.get(data.plan_id.value)
    if not plan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Plan not found")
    if plan["id"] == "enterprise":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Paket Enterprise memerlukan konsultasi tim sales, tidak bisa top-up otomatis."
        )

    topup = await db.create_quota_topup(
        owner_id=current_user["user_id"], plan=plan, payment_method=data.payment_method
    )
    return QuotaTopupResponse(**topup)


@router.post("/owner/topup/{topup_id}/payment-proof", response_model=QuotaTopupResponse)
async def upload_topup_proof(
    topup_id: str,
    data: QuotaTopupPaymentProofUpload,
    current_user: dict = Depends(require_role(["owner"]))
):
    """Owner uploads bank-transfer proof for a pending top-up; awaits admin verification."""
    topup = await db.get_quota_topup(topup_id)
    if not topup:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Topup not found")
    if topup["owner_id"] != current_user["user_id"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    if topup["status"] not in ("pending",):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Topup is already '{topup['status']}'")

    updated = await db.upload_quota_topup_proof(topup_id, data.file_name, data.file_url)
    return QuotaTopupResponse(**updated)


@router.get("/owner/topups", response_model=List[QuotaTopupResponse])
async def get_owner_topups(current_user: dict = Depends(require_role(["owner"]))):
    """Owner's own top-up history (pending/paid/verified/rejected)."""
    topups = await db.get_quota_topups(owner_id=current_user["user_id"])
    return [QuotaTopupResponse(**t) for t in topups]


# ============= ADMIN =============

@router.get("/admin/topups", response_model=List[QuotaTopupResponse])
async def admin_get_topups(
    status_filter: Optional[str] = Query(None, alias="status"),
    current_user: dict = Depends(require_role(["admin"]))
):
    """Admin: list top-up requests, optionally filtered by status (default: all)."""
    topups = await db.get_quota_topups(status=status_filter)
    return [QuotaTopupResponse(**t) for t in topups]


@router.post("/admin/topups/{topup_id}/verify", response_model=QuotaTopupResponse)
async def admin_verify_topup(
    topup_id: str,
    current_user: dict = Depends(require_role(["admin"]))
):
    """Admin verifies a top-up payment; credits the owner's quota balance."""
    topup = await db.get_quota_topup(topup_id)
    if not topup:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Topup not found")
    if topup["status"] == "verified":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Topup already verified")
    if not topup.get("payment_proof"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No payment proof uploaded yet")

    updated = await db.verify_quota_topup(topup_id, admin_id=current_user["user_id"])
    return QuotaTopupResponse(**updated)


@router.post("/admin/topups/{topup_id}/reject", response_model=QuotaTopupResponse)
async def admin_reject_topup(
    topup_id: str,
    reason: str = Query(..., description="Reason shown to the owner"),
    current_user: dict = Depends(require_role(["admin"]))
):
    """Admin rejects a top-up payment proof with a reason."""
    topup = await db.get_quota_topup(topup_id)
    if not topup:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Topup not found")

    updated = await db.reject_quota_topup(topup_id, admin_id=current_user["user_id"], reason=reason)
    return QuotaTopupResponse(**updated)


@router.post("/admin/owner/{owner_id}/adjust", response_model=QuotaBalanceResponse)
async def admin_adjust_quota(
    owner_id: str,
    data: QuotaAdminAdjustment,
    current_user: dict = Depends(require_role(["admin"]))
):
    """Admin manually credits/debits an owner's quota (e.g. goodwill credit, correction)."""
    if data.delta == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="delta must not be zero")

    if data.delta > 0:
        balance = await db.credit_quota(
            owner_id=owner_id, amount=data.delta, reason="admin_adjustment",
            description=data.reason, created_by=current_user["user_id"]
        )
    else:
        try:
            balance = await db.deduct_quota(
                owner_id=owner_id, amount=abs(data.delta), reason="admin_adjustment",
                description=data.reason, created_by=current_user["user_id"],
                require_active_period=False
            )
        except ValueError as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    return QuotaBalanceResponse(**balance)


@router.get("/admin/owner/{owner_id}/balance", response_model=QuotaBalanceResponse)
async def admin_get_owner_balance(
    owner_id: str,
    current_user: dict = Depends(require_role(["admin"]))
):
    """Admin: view a specific merchant's quota balance (used by the admin merchant table)."""
    balance = await db.get_quota_balance(owner_id)
    return QuotaBalanceResponse(**balance)


@router.get("/admin/merchants", response_model=List[MerchantQuotaInfo])
async def admin_get_merchants_quota(current_user: dict = Depends(require_role(["admin"]))):
    """Admin: quota/token info for every merchant — current-model replacement for
    GET /billing/admin/merchants (trial/5%-fee/monthly-invoice)."""
    merchants = await db.get_merchants_quota_info()
    return [MerchantQuotaInfo(**m) for m in merchants]


@router.get("/admin/dashboard-summary", response_model=AdminDashboardQuotaSummary)
async def admin_get_dashboard_summary(current_user: dict = Depends(require_role(["admin"]))):
    """Admin: top-level dashboard stats — current-model replacement for
    GET /billing/admin/dashboard (trial/5%-fee/monthly-invoice)."""
    merchants = await db.get_merchants_quota_info()
    total_active_merchants = len(merchants)
    merchants_aman = sum(1 for m in merchants if m["quota_status"] == "aman")
    merchants_perlu_top_up = sum(1 for m in merchants if m["quota_status"] == "perlu_top_up")
    merchants_kritis = sum(1 for m in merchants if m["quota_status"] == "kritis")

    registration_payments = await db.get_registration_payments()
    quota_topups = await db.get_quota_topups()

    total_quota_revenue = sum(p["amount"] for p in registration_payments if p["status"] == "verified")
    total_quota_revenue += sum(t["amount"] for t in quota_topups if t["status"] == "verified")

    pending_payment_verifications = sum(1 for p in registration_payments if p["status"] == "paid")
    pending_payment_verifications += sum(1 for t in quota_topups if t["status"] == "paid")

    return AdminDashboardQuotaSummary(
        total_active_merchants=total_active_merchants,
        total_quota_revenue=total_quota_revenue,
        merchants_aman=merchants_aman,
        merchants_perlu_top_up=merchants_perlu_top_up,
        merchants_kritis=merchants_kritis,
        pending_payment_verifications=pending_payment_verifications,
    )
