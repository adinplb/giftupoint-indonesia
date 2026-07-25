"""
Analytics API — Business Health Score and verified Business Summary PDF export.
Primadona/Enterprise-tier features: see core/security.py's require_plan_tier() for the
gating mechanism and core/config.py's PRICING_PLANS for what each package promises.
"""

from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import HTMLResponse
from ..models.schemas import HealthScoreResponse, ExportVerificationResponse
from ..core.security import require_plan_tier, resolve_owner_plan_tier
from ..core.config import settings
from ..services.mongodb import db
from ..services.business_summary_export import generate_business_summary_html

# Mounted under settings.API_V1_PREFIX (e.g. /api/v1/analytics/...) in main.py.
router = APIRouter(prefix="/analytics", tags=["Analytics"])

# Mounted at the app root (no /api/v1 prefix) in main.py, so the verification link printed
# on the PDF is a short, human-shareable URL: {FRONTEND_URL}/verify/{export_id}.
verify_router = APIRouter(tags=["Analytics"])


@router.get("/owner/health-score", response_model=HealthScoreResponse)
async def get_health_score(
    current_user: dict = Depends(require_plan_tier("primadona", ["owner", "cashier"]))
):
    """
    Business Health Score: a 0-100 score computed from the owner's own transaction/customer
    data (revenue consistency, repeat-order ratio, customer retention, account track record).
    Primadona and Enterprise only — Pemikat/Penglaris get a 403 with an upgrade hint from
    require_plan_tier() before reaching this handler.
    """
    owner_id, _ = await resolve_owner_plan_tier(current_user)
    result = await db.calculate_business_health_score(owner_id)
    return HealthScoreResponse(**result)


@router.post("/owner/export/business-summary", response_class=HTMLResponse)
async def export_business_summary(
    current_user: dict = Depends(require_plan_tier("primadona", ["owner", "cashier"]))
):
    """
    Generate a one-page, print-ready Business Summary document (health score + transaction
    activity) the merchant can hand to a bank or government partner — rendered as HTML so the
    merchant prints/saves it as PDF from their own browser (no server-side PDF dependency).
    Every export is recorded so the public GET /verify/{export_id} page can confirm it's
    genuine later, independent of the merchant's live numbers at verification time — see
    create_export_record()'s docstring.
    """
    owner_id, _ = await resolve_owner_plan_tier(current_user)
    owner = await db.get('users', owner_id)
    stores = await db.get_stores_by_owner(owner_id)
    store_ids = [s.get('store_id') or s.get('id') for s in stores]

    health_score = await db.calculate_business_health_score(owner_id)

    total_customers = 0
    for sid in store_ids:
        total_customers += await db.count_customers_by_store(sid)

    six_months_ago = datetime.utcnow() - timedelta(days=180)
    cursor = db.db.transactions.find({
        'owner_id': owner_id,
        'transaction_type': 'earn',
        'created_at': {'$gte': six_months_ago}
    })
    transactions = await cursor.to_list(length=None)
    total_transactions_6mo = len(transactions)
    total_volume_6mo = sum(t.get('transaction_amount', 0) for t in transactions)

    business_name = (stores[0].get('name') if stores else None) or owner.get('business_name') or owner.get('full_name') or 'Merchant'
    store_category = stores[0].get('category') if stores else None
    account_created_at = owner.get('created_at')

    snapshot = {
        'business_name': business_name,
        'store_category': store_category,
        'account_created_at': account_created_at,
        'total_customers': total_customers,
        'total_transactions_6mo': total_transactions_6mo,
        'total_volume_6mo': total_volume_6mo,
        'health_score': health_score,
    }
    export_record = await db.create_export_record(owner_id, snapshot)
    export_id = export_record['export_id']

    verify_url = f"{settings.FRONTEND_URL}/verify/{export_id}"

    html = generate_business_summary_html(
        export_id=export_id,
        business_name=business_name,
        store_category=store_category,
        account_created_at=account_created_at,
        total_customers=total_customers,
        total_transactions_6mo=total_transactions_6mo,
        total_volume_6mo=total_volume_6mo,
        health_score=health_score,
        verify_url=verify_url,
    )

    return HTMLResponse(content=html)


@verify_router.get("/verify/{export_id}", response_model=ExportVerificationResponse)
async def verify_export(export_id: str):
    """
    Public, no-auth endpoint: lets anyone holding a printed/PDF Business Summary confirm it
    was genuinely issued by GiftuPoint, without needing a merchant login. Intentionally
    returns only the headline facts (name, score, band, issue date) — not the full snapshot
    — since this URL may be shared outside the merchant's control (e.g. printed on paper).
    """
    record = await db.get_export_record(export_id)
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Dokumen tidak ditemukan atau tidak valid")

    snapshot = record.get('snapshot', {})
    health_score = snapshot.get('health_score', {})

    return ExportVerificationResponse(
        export_id=export_id,
        business_name=snapshot.get('business_name', 'Merchant'),
        score=health_score.get('score'),
        band=health_score.get('band', 'belum_cukup_data'),
        issued_at=record.get('created_at'),
        valid=True,
    )
