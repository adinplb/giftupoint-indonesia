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
from ..services.scheduler import billing_scheduler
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
        
        # Get owner's billing info to check activated_at
        owner = await db.get("users", owner_id)
        billing_status = owner.get("billing_status", "trial") if owner else "trial"
        activated_at = owner.get("activated_at") if owner else None
        
        # Parse activated_at if it's a string
        if activated_at and isinstance(activated_at, str):
            activated_at = datetime.fromisoformat(activated_at.replace("Z", "+00:00"))
        
        # Get all transactions for this owner in the specified month
        transactions = await db.get_owner_transactions_by_month(
            owner_id=owner_id,
            month=target_month,
            year=target_year
        )
        
        # Calculate totals - only apply 5% fee to transactions AFTER activation
        total_transactions = len(transactions)
        total_transaction_amount = sum(t.get("transaction_amount", 0) for t in transactions)
        
        # Calculate fee only for post-activation transactions
        billable_amount = 0
        for t in transactions:
            t_created_at = t.get("created_at")
            if t_created_at and isinstance(t_created_at, str):
                t_created_at = datetime.fromisoformat(t_created_at.replace("Z", "+00:00"))
            
            # Only charge fee if billing is active AND transaction is after activation
            if billing_status == "active" and activated_at and t_created_at:
                if t_created_at >= activated_at:
                    billable_amount += t.get("transaction_amount", 0)
            elif billing_status == "active" and not activated_at:
                # Active but no activated_at date (legacy) - charge all
                billable_amount += t.get("transaction_amount", 0)
        
        total_fee_amount = int(billable_amount * 0.05)  # 5% fee only on billable amount
        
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
            t_created_at = t.get("created_at")
            if t_created_at and isinstance(t_created_at, str):
                t_created_at = datetime.fromisoformat(t_created_at.replace("Z", "+00:00"))
            
            # Determine fee for this transaction based on activation date
            is_billable = False
            if billing_status == "active" and activated_at and t_created_at:
                is_billable = t_created_at >= activated_at
            elif billing_status == "active" and not activated_at:
                is_billable = True  # Legacy: no activated_at means charge all
            
            fee_percentage = 5.0 if is_billable else 0.0
            fee_amount = int(t["transaction_amount"] * 0.05) if is_billable else 0
            
            fee = TransactionFee(
                transaction_id=t["id"],
                transaction_amount=t["transaction_amount"],
                fee_percentage=fee_percentage,
                fee_amount=fee_amount,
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


# ============= ADMIN MERCHANT MANAGEMENT =============

@router.post("/admin/merchant/{owner_id}/suspend")
async def suspend_merchant(
    owner_id: str,
    current_user: dict = Depends(require_role(["admin"]))
):
    """
    Suspend a merchant account
    - Owner and all cashiers won't be able to login
    - Data is preserved
    """
    # Get owner user
    owner = await db.get("users", owner_id)
    if not owner:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Merchant not found"
        )
    
    if owner.get("role") != "owner":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User is not a merchant owner"
        )
    
    # Get all stores for this owner
    stores = await db.get_stores_by_owner(owner_id)
    
    # Suspend owner account
    await db.update("users", owner_id, {
        "is_suspended": True,
        "suspended_at": datetime.utcnow(),
        "suspended_by": current_user["user_id"]
    })
    
    # Suspend all stores and their cashiers
    for store in stores:
        store_id = store.get("id") or store.get("store_id")
        if store_id:
            await db.update("stores", store_id, {
                "is_suspended": True,
                "suspended_at": datetime.utcnow()
            })
            
            # Suspend all cashiers for this store using direct MongoDB query
            cashiers = await db.query("users", {
                "store_id": store_id, 
                "role": "cashier",
                "is_active": True
            })
            for cashier in cashiers:
                cashier_id = cashier.get("user_id") or cashier.get("id")
                if cashier_id:
                    await db.update("users", cashier_id, {
                        "is_suspended": True,
                        "suspended_at": datetime.utcnow()
                    })
    
    logger.info(f"Admin {current_user['user_id']} suspended merchant {owner_id}")
    
    return {
        "message": "Merchant suspended successfully",
        "owner_id": owner_id,
        "stores_suspended": len(stores)
    }


@router.post("/admin/merchant/{owner_id}/unsuspend")
async def unsuspend_merchant(
    owner_id: str,
    current_user: dict = Depends(require_role(["admin"]))
):
    """
    Unsuspend a merchant account
    - Owner and all cashiers can login again
    """
    # Get owner user
    owner = await db.get("users", owner_id)
    if not owner:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Merchant not found"
        )
    
    if owner.get("role") != "owner":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User is not a merchant owner"
        )
    
    # Get all stores for this owner
    stores = await db.get_stores_by_owner(owner_id)
    
    # Unsuspend owner account
    await db.update("users", owner_id, {
        "is_suspended": False,
        "suspended_at": None,
        "suspended_by": None
    })
    
    # Unsuspend all stores and their cashiers
    for store in stores:
        store_id = store.get("id") or store.get("store_id")
        if store_id:
            await db.update("stores", store_id, {
                "is_suspended": False,
                "suspended_at": None
            })
            
            # Unsuspend all cashiers for this store
            cashiers = await db.query("users", {
                "store_id": store_id, 
                "role": "cashier"
            })
            for cashier in cashiers:
                cashier_id = cashier.get("user_id") or cashier.get("id")
                if cashier_id:
                    await db.update("users", cashier_id, {
                        "is_suspended": False,
                        "suspended_at": None
                    })
    
    logger.info(f"Admin {current_user['user_id']} unsuspended merchant {owner_id}")
    
    return {
        "message": "Merchant unsuspended successfully",
        "owner_id": owner_id,
        "stores_unsuspended": len(stores)
    }


@router.delete("/admin/merchant/{owner_id}")
async def delete_merchant(
    owner_id: str,
    current_user: dict = Depends(require_role(["admin"]))
):
    """
    Delete a merchant account and ALL associated data
    - Deletes owner user account
    - Deletes all stores
    - Deletes all cashier accounts
    - Deletes all customers (memberships for this store)
    - Deletes all transactions
    - Deletes all rewards
    - Deletes all redemptions
    - Deletes all invoices
    
    THIS IS IRREVERSIBLE!
    """
    # Get owner user
    owner = await db.get("users", owner_id)
    if not owner:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Merchant not found"
        )
    
    if owner.get("role") != "owner":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User is not a merchant owner"
        )
    
    # Get all stores for this owner
    stores = await db.get_stores_by_owner(owner_id)
    store_ids = [s.get("id") or s.get("store_id") for s in stores if s.get("id") or s.get("store_id")]
    
    deleted_counts = {
        "stores": 0,
        "cashiers": 0,
        "customers": 0,
        "transactions": 0,
        "rewards": 0,
        "redemptions": 0,
        "invoices": 0
    }
    
    for store_id in store_ids:
        # Delete all cashiers for this store
        cashiers = await db.query("users", {"store_id": store_id, "role": "cashier"})
        for cashier in cashiers:
            cashier_id = cashier.get("user_id") or cashier.get("id")
            if cashier_id:
                await db.delete("users", cashier_id)
                deleted_counts["cashiers"] += 1
        
        # Delete all transactions for this store
        transactions = await db.query("transactions", {"store_id": store_id})
        for tx in transactions:
            tx_id = tx.get("transaction_id") or tx.get("id")
            if tx_id:
                await db.delete("transactions", tx_id)
                deleted_counts["transactions"] += 1
        
        # Delete all rewards for this store
        rewards = await db.query("rewards", {"store_id": store_id})
        for reward in rewards:
            reward_id = reward.get("reward_id") or reward.get("id")
            if reward_id:
                await db.delete("rewards", reward_id)
                deleted_counts["rewards"] += 1
        
        # Also delete rewards linked to owner_id
        owner_rewards = await db.query("rewards", {"owner_id": owner_id})
        for reward in owner_rewards:
            reward_id = reward.get("reward_id") or reward.get("id")
            if reward_id:
                await db.delete("rewards", reward_id)
                deleted_counts["rewards"] += 1
        
        # Delete all redemptions for this store
        redemptions = await db.query("redemptions", {"store_id": store_id})
        for redemption in redemptions:
            redemption_id = redemption.get("redemption_id") or redemption.get("id")
            if redemption_id:
                await db.delete("redemptions", redemption_id)
                deleted_counts["redemptions"] += 1
        
        # Remove memberships from customers (don't delete customer if they have other memberships)
        customers = await db.get_customers_by_store(store_id)
        for customer in customers:
            memberships = customer.get("memberships", [])
            # Filter out this store's membership
            new_memberships = [m for m in memberships if m.get("store_id") != store_id]
            
            customer_id = customer.get("customer_id") or customer.get("id")
            if not customer_id:
                continue
                
            if new_memberships:
                # Customer has other memberships, just update
                await db.update("customers", customer_id, {"memberships": new_memberships})
            else:
                # No more memberships, delete customer
                await db.delete("customers", customer_id)
                deleted_counts["customers"] += 1
        
        # Delete the store
        await db.delete("stores", store_id)
        deleted_counts["stores"] += 1
    
    # Delete all invoices for this owner
    invoices = await db.query("invoices", {"owner_id": owner_id})
    for invoice in invoices:
        invoice_id = invoice.get("invoice_id") or invoice.get("id")
        if invoice_id:
            await db.delete("invoices", invoice_id)
            deleted_counts["invoices"] += 1
    
    # Delete point rules for this owner
    point_rules = await db.query("point_rules", {"owner_id": owner_id})
    for rule in point_rules:
        rule_id = rule.get("rule_id") or rule.get("id")
        if rule_id:
            await db.delete("point_rules", rule_id)
    
    # Delete the owner account
    await db.delete("users", owner_id)
    
    logger.info(f"Admin {current_user['user_id']} deleted merchant {owner_id}: {deleted_counts}")
    
    return {
        "message": "Merchant and all associated data deleted successfully",
        "owner_id": owner_id,
        "deleted": deleted_counts
    }


@router.get("/admin/merchant/{owner_id}/status")
async def get_merchant_status(
    owner_id: str,
    current_user: dict = Depends(require_role(["admin"]))
):
    """
    Get merchant suspension status and basic info
    """
    owner = await db.get("users", owner_id)
    if not owner:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Merchant not found"
        )
    
    stores = await db.get_stores_by_owner(owner_id)
    
    # Calculate trial days remaining
    trial_days_remaining = None
    if owner.get("billing_status") == "trial" and owner.get("trial_expires_at"):
        trial_expires_at = owner.get("trial_expires_at")
        if isinstance(trial_expires_at, str):
            trial_expires_at = datetime.fromisoformat(trial_expires_at.replace("Z", "+00:00"))
        remaining = (trial_expires_at - datetime.utcnow()).days
        trial_days_remaining = max(0, remaining)
    
    return {
        "owner_id": owner_id,
        "email": owner.get("email"),
        "full_name": owner.get("full_name"),
        "is_suspended": owner.get("is_suspended", False),
        "suspended_at": owner.get("suspended_at"),
        "billing_status": owner.get("billing_status", "trial"),
        "trial_expires_at": owner.get("trial_expires_at"),
        "trial_days_remaining": trial_days_remaining,
        "activated_at": owner.get("activated_at"),
        "stores_count": len(stores),
        "created_at": owner.get("created_at")
    }


@router.post("/admin/merchant/{owner_id}/activate")
async def activate_merchant_billing(
    owner_id: str,
    current_user: dict = Depends(require_role(["admin"]))
):
    """
    Activate merchant billing - changes status from TRIAL/TRIAL_EXPIRED to ACTIVE
    After activation, 5% fee applies to all future transactions
    """
    admin_id = current_user["user_id"]
    
    # Get owner user
    owner = await db.get("users", owner_id)
    if not owner:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Merchant not found"
        )
    
    if owner.get("role") != "owner":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User is not a merchant owner"
        )
    
    current_status = owner.get("billing_status", "trial")
    if current_status == "active":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Merchant is already active"
        )
    
    # Activate billing
    updated_owner = await db.activate_merchant_billing(owner_id, admin_id)
    
    # Also unsuspend all stores and cashiers if they were suspended
    stores = await db.get_stores_by_owner(owner_id)
    for store in stores:
        store_id = store.get("id") or store.get("store_id")
        if store_id:
            await db.update("stores", store_id, {
                "is_suspended": False,
                "suspended_at": None
            })
            
            # Unsuspend all cashiers for this store
            cashiers = await db.query("users", {
                "store_id": store_id, 
                "role": "cashier"
            })
            for cashier in cashiers:
                cashier_id = cashier.get("user_id") or cashier.get("id")
                if cashier_id:
                    await db.update("users", cashier_id, {
                        "is_suspended": False,
                        "suspended_at": None
                    })
    
    logger.info(f"Admin {admin_id} activated merchant billing for {owner_id}")
    
    return {
        "message": "Merchant billing activated successfully. 5% fee now applies.",
        "owner_id": owner_id,
        "billing_status": "active",
        "activated_at": updated_owner.get("activated_at"),
        "stores_activated": len(stores)
    }


@router.get("/admin/merchants/billing-status")
async def get_all_merchants_billing_status(
    current_user: dict = Depends(require_role(["admin"]))
):
    """
    Get all merchants with their billing status for admin management
    Shows: trial, trial_expired, suspended, active counts and list
    """
    owners = await db.get_all_owners_with_billing_info()
    
    # Categorize by billing status
    summary = {
        "trial": 0,
        "trial_expired": 0,
        "suspended": 0,
        "active": 0
    }
    
    merchants_list = []
    for owner in owners:
        status = owner.get("billing_status", "trial")
        summary[status] = summary.get(status, 0) + 1
        
        # Calculate trial days remaining
        trial_days_remaining = None
        if status == "trial" and owner.get("trial_expires_at"):
            trial_expires_at = owner.get("trial_expires_at")
            if isinstance(trial_expires_at, str):
                trial_expires_at = datetime.fromisoformat(trial_expires_at.replace("Z", "+00:00"))
            remaining = (trial_expires_at - datetime.utcnow()).days
            trial_days_remaining = max(0, remaining)
        
        merchants_list.append({
            "owner_id": owner.get("user_id"),
            "email": owner.get("email"),
            "full_name": owner.get("full_name"),
            "billing_status": status,
            "trial_expires_at": owner.get("trial_expires_at"),
            "trial_days_remaining": trial_days_remaining,
            "activated_at": owner.get("activated_at"),
            "is_suspended": owner.get("is_suspended", False),
            "created_at": owner.get("created_at")
        })
    
    return {
        "summary": summary,
        "total_merchants": len(owners),
        "merchants": merchants_list
    }


@router.post("/admin/check-expired-trials")
async def check_expired_trials(
    current_user: dict = Depends(require_role(["admin"]))
):
    """
    Manually trigger check for expired trials
    This is automatically run every hour, but can be triggered manually
    """
    await billing_scheduler.run_manual_check(db)
    
    # Get updated stats
    expired_count = len(await db.get_expired_trials())
    
    return {
        "message": "Trial expiry check completed",
        "remaining_expired_trials": expired_count
    }


@router.get("/owner/billing-status")
async def get_owner_billing_status(
    current_user: dict = Depends(require_role(["owner"]))
):
    """
    Get current owner's billing status for dashboard display
    Returns: billing_status, trial_days_remaining, fee_percentage
    """
    owner_id = current_user["user_id"]
    owner = await db.get("users", owner_id)
    
    if not owner:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Owner not found"
        )
    
    billing_status = owner.get("billing_status", "trial")
    
    # Calculate trial days remaining
    trial_days_remaining = None
    if billing_status == "trial" and owner.get("trial_expires_at"):
        trial_expires_at = owner.get("trial_expires_at")
        if isinstance(trial_expires_at, str):
            trial_expires_at = datetime.fromisoformat(trial_expires_at.replace("Z", "+00:00"))
        remaining = (trial_expires_at - datetime.utcnow()).days
        trial_days_remaining = max(0, remaining)
    
    # Determine fee percentage
    fee_percentage = 5.0 if billing_status == "active" else 0.0
    
    return {
        "billing_status": billing_status,
        "trial_expires_at": owner.get("trial_expires_at"),
        "trial_days_remaining": trial_days_remaining,
        "activated_at": owner.get("activated_at"),
        "fee_percentage": fee_percentage,
        "is_suspended": owner.get("is_suspended", False),
        "suspension_reason": owner.get("suspension_reason")
    }


@router.get("/cashier/billing-status")
async def get_cashier_billing_status(
    current_user: dict = Depends(require_role(["cashier"]))
):
    """
    Get billing status for cashier's owner (for trial banner display)
    Returns: billing_status, trial_days_remaining
    """
    owner_id = current_user.get("owner_id")
    if not owner_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cashier has no associated owner"
        )
    
    owner = await db.get("users", owner_id)
    
    if not owner:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Owner not found"
        )
    
    billing_status = owner.get("billing_status", "trial")
    
    # Calculate trial days remaining
    trial_days_remaining = None
    if billing_status == "trial" and owner.get("trial_expires_at"):
        trial_expires_at = owner.get("trial_expires_at")
        if isinstance(trial_expires_at, str):
            trial_expires_at = datetime.fromisoformat(trial_expires_at.replace("Z", "+00:00"))
        remaining = (trial_expires_at - datetime.utcnow()).days
        trial_days_remaining = max(0, remaining)
    
    return {
        "billing_status": billing_status,
        "trial_days_remaining": trial_days_remaining
    }
