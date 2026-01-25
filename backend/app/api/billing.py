from fastapi import APIRouter, HTTPException, status, Depends, Query, UploadFile, File
from typing import List, Optional
from datetime import datetime, timedelta
from ..models.schemas import (
    MonthlyInvoice, MonthlyInvoiceResponse, TransactionFee,
    PaymentProofUpload, InvoiceVerification, InvoiceStatus,
    MerchantBillingInfo, AdminDashboardSummary, InvoiceRejection
)
from ..core.security import get_current_user, require_role
from ..services.mongodb import db
from ..services.email_service import send_invoice_verified_email, send_invoice_rejected_email
import logging
from calendar import monthrange

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/billing", tags=["Billing"])


@router.get("/owner/invoice", response_model=MonthlyInvoiceResponse)
async def get_owner_invoice(
    month: Optional[int] = Query(None, ge=1, le=12),
    year: Optional[int] = Query(None, ge=2024),
    current_user: dict = Depends(require_role(["owner"]))
):
    """
    Get monthly invoice for owner dashboard
    Shows all transactions and 5% fee due
    """
    try:
        # Default to current month if not specified
        now = datetime.utcnow()
        target_month = month or now.month
        target_year = year or now.year
        
        owner_id = current_user["user_id"]
        logger.info(f"Fetching invoice for owner {owner_id}, month={target_month}, year={target_year}")
        
        # Get all transactions for this owner in the specified month
        transactions = await db.get_owner_transactions_by_month(
            owner_id=owner_id,
            month=target_month,
            year=target_year
        )
        
        # Calculate totals
        total_transactions = len(transactions)
        total_transaction_amount = sum(t.get("transaction_amount", 0) for t in transactions)
        total_fee_amount = int(total_transaction_amount * 0.05)  # 5% fee
        
        logger.info(f"Found {total_transactions} transactions, total amount={total_transaction_amount}")
        
        # Get or create invoice
        invoice = await db.get_or_create_invoice(
            owner_id=owner_id,
            month=target_month,
            year=target_year,
            total_transactions=total_transactions,
            total_transaction_amount=total_transaction_amount,
            total_fee_amount=total_fee_amount
        )
        
        logger.info(f"Invoice retrieved: {invoice.get('invoice_id')}, status={invoice.get('invoice_status')}")
        
        # Check and update overdue status if applicable
        invoice = await db.check_and_update_overdue_status(invoice)
        
        # Create transaction fees breakdown
        transactions_breakdown = []
        for t in transactions:
            fee = TransactionFee(
                transaction_id=t["id"],
                transaction_amount=t["transaction_amount"],
                fee_percentage=5.0,
                fee_amount=int(t["transaction_amount"] * 0.05),
                owner_id=owner_id,
                store_id=t["store_id"],
                created_at=t["created_at"]
            )
            transactions_breakdown.append(fee)
        
        # Convert invoice dict to MonthlyInvoice model
        invoice_model = MonthlyInvoice(**invoice)
        
        return MonthlyInvoiceResponse(
            invoice=invoice_model,
            transactions_breakdown=transactions_breakdown
        )
    except Exception as e:
        logger.error(f"Error fetching invoice: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching invoice: {str(e)}"
        )


@router.get("/owner/transactions", response_model=List[dict])
async def get_owner_billing_transactions(
    month: Optional[int] = Query(None, ge=1, le=12),
    year: Optional[int] = Query(None, ge=2024),
    current_user: dict = Depends(require_role(["owner"]))
):
    """
    Get detailed transaction list for owner billing page
    Returns transactions with customer info and success fee
    """
    now = datetime.utcnow()
    target_month = month or now.month
    target_year = year or now.year
    
    owner_id = current_user["user_id"]
    
    # Get all transactions with customer details
    transactions = await db.get_owner_transactions_with_details(
        owner_id=owner_id,
        month=target_month,
        year=target_year
    )
    
    return transactions


@router.post("/owner/payment-proof")
async def upload_payment_proof(
    payment_data: PaymentProofUpload,
    current_user: dict = Depends(require_role(["owner"]))
):
    """
    Owner uploads payment proof for invoice
    Updates invoice status to 'paid' (pending admin verification)
    Payment can only be uploaded after billing period ends (1st of next month)
    """
    owner_id = current_user["user_id"]
    
    # Verify invoice belongs to this owner
    invoice = await db.get("invoices", payment_data.invoice_id)
    if not invoice:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invoice not found"
        )
    
    if invoice.get("owner_id") != owner_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )
    
    # Check if payment is allowed (billing period must be over)
    payment_available_date = invoice.get("payment_available_date")
    if payment_available_date:
        if datetime.utcnow() < payment_available_date:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Payment cannot be made until billing period ends. Payment available from {payment_available_date.strftime('%d %B %Y')}"
            )
    
    # Update invoice with payment proof
    updated_invoice = await db.update_invoice_payment_proof(
        invoice_id=payment_data.invoice_id,
        file_name=payment_data.file_name,
        file_url=payment_data.file_url
    )
    
    return {
        "message": "Payment proof uploaded successfully",
        "invoice": updated_invoice
    }


# ============= ADMIN ENDPOINTS =============

@router.get("/admin/dashboard", response_model=AdminDashboardSummary)
async def get_admin_dashboard_summary(
    month: Optional[int] = Query(None, ge=1, le=12),
    year: Optional[int] = Query(None, ge=2024),
    current_user: dict = Depends(require_role(["admin"]))
):
    """
    Get admin dashboard summary
    Shows total active merchants, revenue (5% of all), and system status
    """
    now = datetime.utcnow()
    target_month = month or now.month
    target_year = year or now.year
    
    # Get all active merchants
    active_merchants = await db.count_active_merchants()
    
    # Get all invoices for the month
    invoices = await db.get_all_invoices_by_month(
        month=target_month,
        year=target_year
    )
    
    # Calculate total revenue (5% of all merchant revenues)
    total_revenue = sum(inv.get("total_fee_amount", 0) for inv in invoices)
    
    # Count paid vs pending
    merchants_paid = sum(1 for inv in invoices if inv.get("invoice_status") in ["paid", "verified"])
    merchants_pending = sum(1 for inv in invoices if inv.get("invoice_status") == "pending")
    
    return AdminDashboardSummary(
        total_active_merchants=active_merchants,
        total_revenue=total_revenue,
        system_status="ACTIVE",
        current_month=target_month,
        current_year=target_year,
        merchants_paid=merchants_paid,
        merchants_pending=merchants_pending
    )


@router.get("/admin/merchants", response_model=List[MerchantBillingInfo])
async def get_merchants_billing_info(
    month: Optional[int] = Query(None, ge=1, le=12),
    year: Optional[int] = Query(None, ge=2024),
    current_user: dict = Depends(require_role(["admin"]))
):
    """
    Get all merchants with billing information for admin dashboard
    Shows merchant ID, name, customers, revenue, fee due, and payment status
    """
    now = datetime.utcnow()
    target_month = month or now.month
    target_year = year or now.year
    
    merchants_billing = await db.get_merchants_billing_info(
        month=target_month,
        year=target_year
    )
    
    return merchants_billing


@router.post("/admin/verify-payment")
async def verify_payment(
    verification_data: InvoiceVerification,
    current_user: dict = Depends(require_role(["admin"]))
):
    """
    Admin verifies that payment has been received
    Updates invoice status to 'verified'
    """
    admin_id = current_user["user_id"]
    
    # Get invoice
    invoice = await db.get("invoices", verification_data.invoice_id)
    if not invoice:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invoice not found"
        )
    
    # Verify invoice has payment proof
    if not invoice.get("payment_proof"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No payment proof uploaded for this invoice"
        )
    
    # Update invoice status
    updated_invoice = await db.verify_invoice_payment(
        invoice_id=verification_data.invoice_id,
        admin_id=admin_id
    )
    
    # Send email notification to owner (non-blocking)
    try:
        owner = await db.get("users", invoice.get("owner_id"))
        if owner and owner.get("email"):
            await send_invoice_verified_email(
                to=owner["email"],
                owner_name=owner.get("full_name", "Merchant"),
                month=invoice.get("month"),
                year=invoice.get("year"),
                amount=invoice.get("total_fee_amount", 0)
            )
    except Exception as e:
        logger.error(f"Failed to send verification email: {str(e)}")
        # Don't fail the request if email fails
    
    return {
        "message": "Payment verified successfully",
        "invoice": updated_invoice
    }


@router.post("/admin/reject-payment")
async def reject_payment(
    rejection_data: InvoiceRejection,
    current_user: dict = Depends(require_role(["admin"]))
):
    """
    Admin rejects payment proof with reason
    Owner can re-upload new payment proof
    """
    admin_id = current_user["user_id"]
    
    # Get invoice
    invoice = await db.get("invoices", rejection_data.invoice_id)
    if not invoice:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invoice not found"
        )
    
    # Update invoice status to rejected
    updated_invoice = await db.reject_invoice_payment(
        invoice_id=rejection_data.invoice_id,
        admin_id=admin_id,
        reason=rejection_data.reason
    )
    
    # Send email notification to owner (non-blocking)
    try:
        owner = await db.get("users", invoice.get("owner_id"))
        if owner and owner.get("email"):
            await send_invoice_rejected_email(
                to=owner["email"],
                owner_name=owner.get("full_name", "Merchant"),
                month=invoice.get("month"),
                year=invoice.get("year"),
                reason=rejection_data.reason
            )
    except Exception as e:
        logger.error(f"Failed to send rejection email: {str(e)}")
        # Don't fail the request if email fails
    
    return {
        "message": "Payment rejected",
        "invoice": updated_invoice
    }


@router.get("/admin/payment-proof/{invoice_id}")
async def get_payment_proof(
    invoice_id: str,
    current_user: dict = Depends(require_role(["admin"]))
):
    """
    Get payment proof URL for download
    """
    invoice = await db.get("invoices", invoice_id)
    if not invoice:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invoice not found"
        )
    
    payment_proof = invoice.get("payment_proof")
    if not payment_proof:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No payment proof available"
        )
    
    return payment_proof
