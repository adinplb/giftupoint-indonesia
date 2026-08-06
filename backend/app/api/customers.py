from fastapi import APIRouter, HTTPException, status, Depends, Query
from typing import List, Optional
from ..models.schemas import (
    CustomerCreate,
    CustomerUpdate,
    CustomerResponse,
    CustomerPointsPerStore,
    CustomerCardsResponse,
    MerchantMembership
)
from ..core.security import get_current_user, require_role, require_quota_available, resolve_owner_plan_tier, PLAN_TIER_RANK
from ..core.logging_utils import redact_phone
from ..services.mongodb import db
from ..services.whatsapp_service import whatsapp_service
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/customers", tags=["Customers"])


def get_customer_name_for_store(customer: dict, store_id: str) -> str:
    """
    Get customer name for a specific store.
    
    Since a customer can have different names at different merchants,
    we first check the membership-level name, then fall back to the
    global customer name.
    
    Args:
        customer: Customer dict with memberships
        store_id: Store ID to get name for
        
    Returns:
        The customer name for this store, or the global name as fallback
    """
    memberships = customer.get("memberships", [])
    for m in memberships:
        if m.get("store_id") == store_id:
            # Return membership-level name if available
            membership_name = m.get("full_name")
            if membership_name:
                return membership_name
            break
    # Fall back to global customer name
    return customer.get("full_name", "Customer")


async def get_caller_store_ids(current_user: dict) -> List[str]:
    """
    Resolve the store_id(s) the current user is allowed to act on:
    owners get all stores they own, cashiers get their single assigned store.
    Used to scope multi-tenant customer data to the caller's own store(s) —
    a customer can have memberships at other merchants too, but those must
    never be visible/editable by a caller who isn't part of that merchant.
    """
    if current_user.get("role") == "admin":
        return None  # None = unrestricted, admins can see across all stores

    if current_user.get("role") == "owner":
        stores = await db.get_stores_by_owner(current_user["user_id"])
        return [s.get("id") or s.get("store_id") for s in stores]

    # Cashier
    cashier_store_id = current_user.get("store_id")
    if not cashier_store_id:
        user = await db.get("users", current_user["user_id"])
        cashier_store_id = user.get("store_id") if user else None
    return [cashier_store_id] if cashier_store_id else []


def filter_customer_for_caller(customer: dict, caller_store_ids: Optional[List[str]]) -> Optional[dict]:
    """
    Scope a customer document to only the memberships the caller is allowed to see.
    Returns None if the caller has no membership overlap (→ caller should get 404,
    not 403, so ID enumeration can't distinguish "doesn't exist" from "not yours").
    caller_store_ids=None means unrestricted access (admins).
    """
    if caller_store_ids is None:
        return customer

    memberships = customer.get("memberships", [])
    visible_memberships = [m for m in memberships if m.get("store_id") in caller_store_ids]

    if not visible_memberships:
        return None

    scoped = dict(customer)
    scoped["memberships"] = visible_memberships
    scoped["total_cards"] = len(visible_memberships)
    scoped["total_points"] = sum(m.get("total_points", 0) for m in visible_memberships)
    scoped["total_transactions"] = sum(m.get("total_transactions", 0) for m in visible_memberships)
    return scoped


async def get_authorized_customer(customer_id: str, current_user: dict) -> dict:
    """
    Fetch a customer by ID and scope it to the caller's own store(s).
    Raises 404 (not 403) if the customer doesn't exist OR exists but has no
    membership at any store the caller is authorized for — both cases must
    look identical to a caller probing IDs, or the 403/404 split itself
    becomes an oracle for enumerating valid customer IDs across merchants.
    """
    customer = await db.get("customers", customer_id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )

    caller_store_ids = await get_caller_store_ids(current_user)
    scoped_customer = filter_customer_for_caller(customer, caller_store_ids)
    if scoped_customer is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )
    return scoped_customer


async def get_owner_plan_rank(current_user: dict) -> int:
    """Resolve the current user's (or their owner's, for cashiers) plan tier rank for gating.
    Admins get the highest rank (never gated). -1 means no active paid plan."""
    if current_user.get("role") == "admin":
        return max(PLAN_TIER_RANK.values())
    _, plan_id = await resolve_owner_plan_tier(current_user)
    return PLAN_TIER_RANK.get(plan_id, -1) if plan_id else -1


def enrich_customer_with_tier(customer: dict, owner_plan_rank: int = None) -> dict:
    """
    Enrich customer data with calculated tier based on points.
    Also enriches each membership with calculated tier.

    Tiering (Bronze/Silver/Gold/Platinum) is a Penglaris-and-up feature (see
    core/config.py PRICING_PLANS). When owner_plan_rank is below Penglaris's rank,
    the tier fields are omitted (None) rather than computed — Pemikat merchants see
    flat points only, matching what their package actually promises.
    """
    penglaris_rank = PLAN_TIER_RANK.get("penglaris", 1)
    tiering_unlocked = owner_plan_rank is None or owner_plan_rank >= penglaris_rank

    total_points = customer.get("total_points", 0)
    customer["tier"] = db.calculate_tier(total_points) if tiering_unlocked else None

    memberships = customer.get("memberships", [])
    for m in memberships:
        m_points = m.get("total_points", 0)
        m["tier"] = db.calculate_tier(m_points) if tiering_unlocked else None

    return customer


@router.get("/debug/all")
async def debug_all_customers(current_user: dict = Depends(get_current_user)):
    """DEBUG: Get ALL customers in database (for debugging only)"""
    cursor = db.db.customers.find({})
    all_customers = await cursor.to_list(length=100)
    
    # Get stores for current user
    if current_user["role"] == "owner":
        stores = await db.get_stores_by_owner(current_user["user_id"])
    else:
        user = await db.get("users", current_user["user_id"])
        store = await db.get("stores", user.get("store_id")) if user else None
        stores = [store] if store else []
    
    return {
        "current_user_id": current_user["user_id"],
        "current_user_role": current_user["role"],
        "stores_count": len(stores),
        "stores": [{
            "id": s.get("id"),
            "store_id": s.get("store_id"),
            "name": s.get("name"),
            "owner_id": s.get("owner_id")
        } for s in stores],
        "total_customers_in_db": len(all_customers),
        "customers": [{
            "id": c.get("id") or c.get("customer_id"),
            "customer_id": c.get("customer_id"),
            "full_name": c.get("full_name"),
            "whatsapp_number": c.get("whatsapp_number"),
            "store_id": c.get("store_id"),
            "owner_id": c.get("owner_id"),
            "memberships": c.get("memberships", [])
        } for c in all_customers]
    }


@router.post("", response_model=CustomerResponse, status_code=status.HTTP_201_CREATED)
async def create_customer(
    customer_data: CustomerCreate,
    current_user: dict = Depends(require_quota_available(["cashier"]))
):
    """
    Create a new customer (MULTI-CARD FEATURE)
    Only cashiers can create customers. Owners have read-only access.
    Does not itself deduct quota (quota is deducted on the resulting transaction/notification),
    but IS gated behind an active plan (quota_balance > 0 AND quota_expires_at not lapsed) —
    a merchant whose plan is exhausted or expired must not be able to keep growing their
    customer base while unable to actually notify or serve those customers.

    Flow:
    1. If customer exists → Add new membership to existing customer
    2. If customer new → Create customer with first membership

    This enables ONE customer to have loyalty cards from MULTIPLE merchants!
    """

    # Verify store access
    store = await db.get("stores", customer_data.store_id)
    if not store:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Store not found"
        )

    owner_id = store["owner_id"]

    # Check cashier has access to this store
    # First try from current_user (from token), then from database
    cashier_store_id = current_user.get("store_id")
    if not cashier_store_id:
        user = await db.get("users", current_user["user_id"])
        cashier_store_id = user.get("store_id") if user else None
    
    if not cashier_store_id or cashier_store_id != customer_data.store_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Access denied. Your store: {cashier_store_id}, requested: {customer_data.store_id}"
        )

    # MULTI-CARD: Create customer or add new membership
    try:
        initial_points = customer_data.initial_points or 0
        initial_transaction_amount = customer_data.initial_transaction_amount or 0
        customer_id, is_new_customer = await db.create_or_add_membership(
            whatsapp_number=customer_data.whatsapp_number,
            full_name=customer_data.full_name,
            store_id=customer_data.store_id,
            owner_id=owner_id,
            email=customer_data.email,
            initial_points=initial_points
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

    # Get updated customer data
    created_customer = await db.get("customers", customer_id)
    
    # Get initial points for this store membership
    initial_points = customer_data.initial_points or 0
    memberships = created_customer.get("memberships", [])
    current_membership = next(
        (m for m in memberships if m.get("store_id") == customer_data.store_id),
        None
    )
    if current_membership:
        initial_points = current_membership.get("total_points", 0)

    # Get the customer name for this specific store
    customer_name_for_store = get_customer_name_for_store(created_customer, customer_data.store_id)

    # Create initial transaction record if there are points or transaction amount
    # This ensures the transaction shows up in owner's Recent Transactions
    if initial_points > 0 or initial_transaction_amount > 0:
        transaction_dict = {
            "customer_id": customer_id,
            "store_id": customer_data.store_id,
            "owner_id": owner_id,
            "transaction_amount": initial_transaction_amount,
            "points_earned": initial_points,
            "transaction_type": "earn",
            "description": f"Member registration: {customer_name_for_store}",
            "applied_rule_id": None,
            "created_by": current_user["user_id"],
            "is_registration": True  # Flag to identify registration transactions
        }
        await db.create_initial_transaction(transaction_dict)

    # Send WhatsApp welcome notification for new member
    try:
        logger.info(f"Sending welcome carousel to {redact_phone(created_customer['whatsapp_number'])} for store {store['name']}")
        result = await whatsapp_service.send_welcome_carousel(
            customer_phone=created_customer["whatsapp_number"],
            customer_name=customer_name_for_store,  # Use store-specific name
            store_name=store["name"],
            transaction_amount=initial_transaction_amount,  # Initial purchase amount
            points_earned=initial_points,  # Points from registration
            total_points=initial_points  # For new members, total = initial
        )
        logger.info(f"Welcome carousel send result: {result}")
    except Exception as e:
        # Log error but don't fail customer creation
        logger.error(f"Failed to send WhatsApp welcome notification: {str(e)}", exc_info=True)

    owner_plan_rank = await get_owner_plan_rank(current_user)
    return CustomerResponse(**enrich_customer_with_tier(created_customer, owner_plan_rank))


@router.get("", response_model=List[CustomerResponse])
async def get_customers(
    store_id: Optional[str] = Query(None),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    current_user: dict = Depends(get_current_user)
):
    """Get customers for a store or all stores (owner)"""

    if store_id:
        # Get customers for specific store
        store = await db.get("stores", store_id)
        if not store:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Store not found"
            )

        # Check access
        if current_user["role"] == "owner":
            if store["owner_id"] != current_user["user_id"]:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Access denied"
                )
        else:
            user = await db.get("users", current_user["user_id"])
            if not user or user.get("store_id") != store_id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Access denied"
                )

        customers = await db.get_customers_by_store(store_id, limit=limit, skip=offset)
    else:
        # Owner can get all customers from all their stores
        if current_user["role"] != "owner":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only owners can view all customers"
            )

        # Get all customers from all owner's stores
        stores = await db.get_stores_by_owner(current_user["user_id"])
        
        all_customers = []
        seen_ids = set()

        for store in stores:
            store_id = store.get("id") or store.get("store_id")
            store_customers = await db.get_customers_by_store(store_id, limit=500)
            
            for c in store_customers:
                cust_id = c.get("id") or c.get("customer_id")
                if cust_id and cust_id not in seen_ids:
                    seen_ids.add(cust_id)
                    all_customers.append(c)

        # Apply pagination
        customers = all_customers[offset:offset + limit]

    owner_plan_rank = await get_owner_plan_rank(current_user)
    return [CustomerResponse(**enrich_customer_with_tier(customer, owner_plan_rank)) for customer in customers]


@router.get("/{customer_id}", response_model=CustomerResponse)
async def get_customer(
    customer_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get customer by ID"""

    customer = await get_authorized_customer(customer_id, current_user)

    owner_plan_rank = await get_owner_plan_rank(current_user)
    return CustomerResponse(**enrich_customer_with_tier(customer, owner_plan_rank))


@router.put("/{customer_id}", response_model=CustomerResponse)
async def update_customer(
    customer_id: str,
    customer_data: CustomerUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update customer information"""

    # Verify caller has a membership with this customer before allowing any edit —
    # full_name/whatsapp_number are stored globally on the customer document, so an
    # update here is visible to every merchant this customer has a card with, but
    # only a merchant the customer is actually registered with may trigger it.
    await get_authorized_customer(customer_id, current_user)

    # Update customer
    update_dict = customer_data.model_dump(exclude_unset=True)
    await db.update("customers", customer_id, update_dict)

    updated_customer = await db.get("customers", customer_id)
    caller_store_ids = await get_caller_store_ids(current_user)
    scoped_customer = filter_customer_for_caller(updated_customer, caller_store_ids)
    owner_plan_rank = await get_owner_plan_rank(current_user)
    return CustomerResponse(**enrich_customer_with_tier(scoped_customer, owner_plan_rank))


@router.get("/{customer_id}/points-breakdown", response_model=List[CustomerPointsPerStore])
async def get_customer_points_breakdown(
    customer_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get customer points breakdown per store"""

    await get_authorized_customer(customer_id, current_user)

    caller_store_ids = await get_caller_store_ids(current_user)
    points_breakdown = await db.get_customer_points_per_store(customer_id)
    if caller_store_ids is not None:
        points_breakdown = [item for item in points_breakdown if item["store_id"] in caller_store_ids]

    return [
        CustomerPointsPerStore(
            customer_id=customer_id,
            store_id=item["store_id"],
            store_name=item["store_name"],
            points=item["points"]
        )
        for item in points_breakdown
    ]


@router.post("/{customer_id}/deactivate", response_model=CustomerResponse)
async def deactivate_customer(
    customer_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Deactivate a customer (prevents them from earning or redeeming points)
    Available to both Owner and Cashier

    Note: is_active is stored on the customer document as a whole (not per
    membership) — a caller must have a membership with this customer at one
    of their own stores to trigger this, but the resulting deactivation is
    global across all of the customer's merchants, matching the existing
    data model (there is no per-membership active flag to scope it further).
    """

    await get_authorized_customer(customer_id, current_user)

    # Deactivate customer
    await db.update("customers", customer_id, {"is_active": False})

    updated_customer = await db.get("customers", customer_id)
    caller_store_ids = await get_caller_store_ids(current_user)
    scoped_customer = filter_customer_for_caller(updated_customer, caller_store_ids)
    owner_plan_rank = await get_owner_plan_rank(current_user)
    return CustomerResponse(**enrich_customer_with_tier(scoped_customer, owner_plan_rank))


@router.delete("/{customer_id}", status_code=status.HTTP_200_OK)
async def delete_customer(
    customer_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Delete a customer's membership from the current store.
    
    Multi-Card Aware:
    - If customer has memberships at other stores, only remove THIS store's membership
    - If customer has no other memberships, delete the entire customer record
    
    Only cashiers can delete customers (owners are read-only)
    """
    
    # Only cashiers can delete customers
    if current_user.get("role") == "owner":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Owners cannot delete customers. Only cashiers can remove customers."
        )

    customer = await db.get("customers", customer_id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )

    # Verify cashier has access to this customer's store
    cashier_store_id = current_user.get("store_id")
    if not cashier_store_id:
        user = await db.get("users", current_user["user_id"])
        cashier_store_id = user.get("store_id") if user else None
    
    # Check if customer has membership at cashier's store
    memberships = customer.get("memberships", [])
    customer_store_ids = [m.get("store_id") for m in memberships]
    if not customer_store_ids:
        customer_store_ids = [customer.get("store_id")]
    
    if cashier_store_id not in customer_store_ids:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Customer is not registered at your store."
        )

    # Update transactions for THIS STORE ONLY to set customer_name to null (keep transaction history)
    await db.db.transactions.update_many(
        {"customer_id": customer_id, "store_id": cashier_store_id},
        {"$set": {"customer_name": None, "customer_whatsapp": None}}
    )

    # Filter out this store's membership
    new_memberships = [m for m in memberships if m.get("store_id") != cashier_store_id]
    
    customer_name = customer.get('full_name')
    
    if new_memberships:
        # Customer has other memberships at other stores, just remove this store's membership
        # Also recalculate total_points based on remaining memberships
        new_total_points = sum(m.get("total_points", 0) for m in new_memberships)
        new_total_transactions = sum(m.get("total_transactions", 0) for m in new_memberships)
        
        updated = await db.update("customers", customer_id, {
            "memberships": new_memberships,
            "total_points": new_total_points,
            "total_transactions": new_total_transactions
        })
        
        if not updated:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to remove customer membership"
            )
        
        return {
            "message": f"Customer {customer_name} has been removed from this store",
            "note": f"Customer still has {len(new_memberships)} membership(s) at other store(s)"
        }
    else:
        # No more memberships, delete the entire customer record
        deleted = await db.delete("customers", customer_id)
        
        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to delete customer"
            )

        return {"message": f"Customer {customer_name} has been permanently deleted"}


@router.post("/{customer_id}/reactivate", response_model=CustomerResponse)
async def reactivate_customer(
    customer_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Reactivate a deactivated customer
    Available to both Owner and Cashier

    Note: same is_active-is-global caveat as deactivate_customer above.
    """

    await get_authorized_customer(customer_id, current_user)

    # Reactivate customer
    await db.update("customers", customer_id, {"is_active": True})

    updated_customer = await db.get("customers", customer_id)
    caller_store_ids = await get_caller_store_ids(current_user)
    scoped_customer = filter_customer_for_caller(updated_customer, caller_store_ids)
    owner_plan_rank = await get_owner_plan_rank(current_user)
    return CustomerResponse(**enrich_customer_with_tier(scoped_customer, owner_plan_rank))


@router.get("/search/by-whatsapp")
async def search_customer_by_whatsapp(
    whatsapp_number: str = Query(...),
    current_user: dict = Depends(get_current_user)
):
    """Search customer by WhatsApp number"""

    customer = await db.get_customer_by_whatsapp(whatsapp_number)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )

    caller_store_ids = await get_caller_store_ids(current_user)
    scoped_customer = filter_customer_for_caller(customer, caller_store_ids)
    if scoped_customer is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )

    owner_plan_rank = await get_owner_plan_rank(current_user)
    return CustomerResponse(**enrich_customer_with_tier(scoped_customer, owner_plan_rank))


# ============= MULTI-CARD ENDPOINTS =============

@router.get("/{customer_id}/cards", response_model=CustomerCardsResponse)
async def get_customer_cards(
    customer_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Multi-Card Feature: Get all loyalty cards for a customer

    Returns all merchant memberships (loyalty cards) for this customer.
    Each membership represents a loyalty card from a different merchant.

    Use Case: Owner/Cashier can see all cards customer has

    Scoped to the caller's own store(s) — a merchant may only see the
    customer's card(s) with them, not cards the same customer holds at
    other merchants.
    """
    customer = await get_authorized_customer(customer_id, current_user)

    memberships = customer.get("memberships", [])

    return CustomerCardsResponse(
        whatsapp_number=customer["whatsapp_number"],
        customer_name=customer["full_name"],
        total_cards=len(memberships),
        memberships=[MerchantMembership(**m) for m in memberships]
    )


@router.post("/{customer_id}/send-cards-carousel")
async def send_cards_carousel_to_customer(
    customer_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Multi-Card Feature: Send loyalty cards carousel to customer via WhatsApp

    KILLER FEATURE: Sends swipeable carousel of all loyalty cards to customer's WhatsApp!

    Use Case:
    - Owner wants to remind customer about their loyalty cards
    - Customer requests to see their cards
    - Promotional purpose (show customer all their memberships)

    Who may TRIGGER this is scoped to a merchant the customer is actually
    registered with (via get_authorized_customer) — but the carousel content
    itself intentionally shows ALL of the customer's memberships across every
    merchant, since that's the whole point of the multi-card feature and the
    message goes to the customer's own WhatsApp, not to a competing merchant.
    """
    caller_view = await get_authorized_customer(customer_id, current_user)
    # Re-fetch the unscoped record for the actual carousel payload — the
    # customer should see every card they hold, not just the caller's store.
    customer = await db.get("customers", customer_id)

    memberships = customer.get("memberships", [])

    # Send carousel via WhatsApp
    try:
        result = await whatsapp_service.send_loyalty_cards_carousel(
            customer_whatsapp=customer["whatsapp_number"],
            customer_name=customer["full_name"],
            memberships=memberships
        )

        return {
            "success": result.get("success", False),
            "message": f"Loyalty cards carousel sent to {customer['whatsapp_number']}",
            "total_cards": len(memberships),
            "whatsapp_response": result
        }

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to send carousel: {str(e)}"
        )


@router.get("/whatsapp/{whatsapp_number}/cards", response_model=CustomerCardsResponse)
async def get_customer_cards_by_whatsapp(
    whatsapp_number: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Multi-Card Feature: Get all loyalty cards by WhatsApp number

    Requires an authenticated dashboard session. This was previously a public,
    unauthenticated endpoint documented as being for WhatsApp webhook use, but
    the actual webhook handler (handle_cek_poin_all_merchants in whatsapp.py)
    queries the customer directly and never calls this route — so it was a
    dead, unauthenticated path that let anyone fetch a customer's full points/
    membership data across every merchant just by knowing their WhatsApp
    number. Kept (not removed) in case it's wired up as an internal API later,
    but now requires login like every other dashboard-facing customer route.
    """
    customer = await db.get_customer_by_whatsapp(whatsapp_number)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No loyalty cards found for this WhatsApp number"
        )

    memberships = customer.get("memberships", [])

    return CustomerCardsResponse(
        whatsapp_number=customer["whatsapp_number"],
        customer_name=customer["full_name"],
        total_cards=len(memberships),
        memberships=[MerchantMembership(**m) for m in memberships]
    )
