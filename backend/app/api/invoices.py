from fastapi import APIRouter, HTTPException, status, Depends, Query
from typing import List, Optional
from ..models.schemas import MonthlyInvoice, MonthlyInvoiceResponse, TransactionFee
from ..core.security import get_current_user, require_role
from ..services.mongodb import db
from datetime import datetime

router = APIRouter(prefix="/invoices", tags=["Invoices"])


@router.get("", response_model=List[MonthlyInvoice])
async def get_invoices(
    current_user: dict = Depends(get_current_user)
):
    """Get all invoices for current owner"""

    if current_user["role"] == "owner":
        owner_id = current_user["user_id"]
    elif current_user["role"] == "admin":
        # Admin can see all invoices
        invoices = await db.query("invoices", order_by="-created_at")
        return [MonthlyInvoice(**invoice) for invoice in invoices]
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only owners and admins can view invoices"
        )

    invoices = await db.get_invoices_by_owner(owner_id)
    return [MonthlyInvoice(**invoice) for invoice in invoices]


@router.get("/{invoice_id}", response_model=MonthlyInvoiceResponse)
async def get_invoice_detail(
    invoice_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get invoice detail with transaction breakdown"""

    invoice = await db.get("invoices", invoice_id)
    if not invoice:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invoice not found"
        )

    # Check access
    if current_user["role"] == "owner":
        if invoice["owner_id"] != current_user["user_id"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )
    elif current_user["role"] != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )

    # Get transaction fees for this invoice period
    fees = await db.get_transaction_fees_by_owner(
        owner_id=invoice["owner_id"],
        month=invoice["month"],
        year=invoice["year"]
    )

    return MonthlyInvoiceResponse(
        invoice=MonthlyInvoice(**invoice),
        transactions_breakdown=[TransactionFee(**fee) for fee in fees]
    )


@router.post("/generate/{owner_id}")
async def generate_invoice(
    owner_id: str,
    month: int = Query(..., ge=1, le=12),
    year: int = Query(..., ge=2020),
    current_user: dict = Depends(require_role(["admin"]))
):
    """
    Generate monthly invoice for owner (Admin only)
    Usually triggered automatically at end of month
    """

    # Verify owner exists
    owner = await db.get("users", owner_id)
    if not owner or owner.get("role") != "owner":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Owner not found"
        )

    # Generate invoice
    invoice_id = await db.generate_monthly_invoice(owner_id, month, year)

    if not invoice_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No transactions found for this period or invoice already exists"
        )

    invoice = await db.get("invoices", invoice_id)
    return {"message": "Invoice generated successfully", "invoice": invoice}


@router.post("/mark-paid/{invoice_id}")
async def mark_invoice_paid(
    invoice_id: str,
    current_user: dict = Depends(require_role(["admin"]))
):
    """Mark invoice as paid (Admin only)"""

    invoice = await db.get("invoices", invoice_id)
    if not invoice:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invoice not found"
        )

    if invoice.get("invoice_status") == "paid":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invoice already marked as paid"
        )

    success = await db.mark_invoice_paid(invoice_id)

    if success:
        return {"message": "Invoice marked as paid", "invoice_id": invoice_id}
    else:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update invoice"
        )


@router.get("/current/summary")
async def get_current_month_summary(
    current_user: dict = Depends(get_current_user)
):
    """Get current month fee summary for owner"""

    if current_user["role"] != "owner":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only owners can view fee summary"
        )

    owner_id = current_user["user_id"]
    now = datetime.utcnow()

    # Get fees for current month
    total_fees = await db.get_total_fees_by_owner(owner_id, now.month, now.year)
    fees = await db.get_transaction_fees_by_owner(owner_id, now.month, now.year)

    return {
        "month": now.month,
        "year": now.year,
        "total_transactions": len(fees),
        "total_fee_amount": total_fees,
        "fees": [TransactionFee(**fee) for fee in fees]
    }


@router.get("/all-owners/summary")
async def get_all_owners_summary(
    month: Optional[int] = Query(None, ge=1, le=12),
    year: Optional[int] = Query(None, ge=2020),
    current_user: dict = Depends(require_role(["admin"]))
):
    """Get fee summary for all owners (Admin only)"""

    now = datetime.utcnow()
    target_month = month or now.month
    target_year = year or now.year

    # Get all owners
    owners = await db.query("users", filters=[("role", "==", "owner")])

    summary = []
    for owner in owners:
        total_fees = await db.get_total_fees_by_owner(owner["id"], target_month, target_year)
        fees = await db.get_transaction_fees_by_owner(owner["id"], target_month, target_year)

        if fees:  # Only include owners with transactions
            summary.append({
                "owner_id": owner["id"],
                "owner_name": owner.get("full_name", ""),
                "owner_email": owner.get("email", ""),
                "total_transactions": len(fees),
                "total_fee_amount": total_fees
            })

    return {
        "month": target_month,
        "year": target_year,
        "total_owners": len(summary),
        "owners": summary,
        "grand_total_fees": sum([o["total_fee_amount"] for o in summary])
    }
