from fastapi import APIRouter, HTTPException, status, Depends, Query
from typing import List, Optional
from ..models.schemas import TransactionCreate, TransactionCreateManual, TransactionResponse
from ..core.security import get_current_user, require_role, require_quota_available, resolve_owner_for_quota
from ..services.mongodb import db
from ..services.whatsapp_service import whatsapp_service
from .customers import get_customer_name_for_store, get_caller_store_ids
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/transactions", tags=["Transactions"])


@router.post("", response_model=TransactionResponse, status_code=status.HTTP_201_CREATED)
async def create_transaction(
    transaction_data: TransactionCreate,
    current_user: dict = Depends(require_quota_available(["owner", "cashier"]))
):
    """
    Create a new transaction with auto-calculated points
    Cashier inputs: customer, store, transaction_amount
    System automatically calculates points based on owner's rules
    Blocked when the merchant's quota balance is 0 (hard-block, no overdraft).
    """

    # Verify customer exists and is active
    customer = await db.get("customers", transaction_data.customer_id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )

    # Check if customer is active
    if not customer.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Customer account is deactivated. Cannot create transaction."
        )

    # Verify store exists
    store = await db.get("stores", transaction_data.store_id)
    if not store:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Store not found"
        )

    # Check access permissions
    owner_id = store["owner_id"]
    if current_user["role"] == "owner":
        if owner_id != current_user["user_id"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )
    else:
        user = await db.get("users", current_user["user_id"])
        if not user or user.get("store_id") != transaction_data.store_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )

    # Calculate points based on transaction amount, rules, and customer tier
    # Tier thresholds: Bronze (0-119), Silver (120-719), Gold (720-999), Platinum (1000+)
    # Tier multipliers: Bronze (1.0x), Silver (1.2x), Gold (1.5x), Platinum (2.0x)
    
    # Get customer's tier for this store from memberships
    # Tier is calculated based on current points, not stored in DB
    customer_tier = 'BRONZE'
    memberships = customer.get("memberships", [])
    for m in memberships:
        if m.get("store_id") == transaction_data.store_id:
            membership_points = m.get("total_points", 0)
            customer_tier = db.calculate_tier(membership_points).upper()
            break
    
    points_earned, applied_rule_id = await db.calculate_points_from_transaction(
        transaction_amount=transaction_data.transaction_amount,
        store_id=transaction_data.store_id,
        owner_id=owner_id,
        customer_total_points=customer.get("total_points", 0),
        customer_tier=customer_tier
    )

    # Create transaction
    transaction_dict = {
        "customer_id": transaction_data.customer_id,
        "store_id": transaction_data.store_id,
        "owner_id": owner_id,  # Critical for data isolation
        "transaction_amount": transaction_data.transaction_amount,
        "points_earned": points_earned,
        "transaction_type": "earn",
        "description": transaction_data.description or f"Purchase: Rp {transaction_data.transaction_amount:,}",
        "applied_rule_id": applied_rule_id,
        "created_by": current_user["user_id"]
    }

    # Get customer name for this specific store (may differ from global name)
    customer_name_for_store = get_customer_name_for_store(customer, transaction_data.store_id)

    # create_transaction returns the full transaction dict, not just an ID
    created_transaction = await db.create_transaction(transaction_dict)
    created_transaction["customer_name"] = customer_name_for_store
    
    # Get the transaction_id from the created transaction
    transaction_id = created_transaction.get("transaction_id")

    # Get updated customer
    updated_customer = await db.get("customers", transaction_data.customer_id)
    
    # Get current store's membership points
    current_store_points = 0
    memberships = updated_customer.get("memberships", [])
    for m in memberships:
        if m.get("store_id") == transaction_data.store_id:
            current_store_points = m.get("total_points", 0)
            break

    # Deduct 1 quota token for this successful transaction cycle.
    # Hard-block at zero: raises before the WhatsApp send below if the merchant is out of quota.
    owner_id_for_quota, _ = await resolve_owner_for_quota(current_user)
    if owner_id_for_quota:
        try:
            await db.deduct_quota(
                owner_id=owner_id_for_quota,
                amount=1,
                reason="tx_notification",
                description=f"Notifikasi transaksi: {customer_name_for_store} - Rp {transaction_data.transaction_amount:,}",
                related_id=transaction_id,
                created_by=current_user["user_id"]
            )
        except ValueError as e:
            raise HTTPException(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail=str(e))

    # Send WhatsApp notification
    try:
        logger.info(f"Sending notification to {customer['whatsapp_number']} for store {store['name']}")
        logger.info(f"Points earned: {points_earned}, Total points: {current_store_points}")

        result = await whatsapp_service.send_notification(
            customer_phone=customer["whatsapp_number"],
            customer_name=customer_name_for_store,  # Use store-specific name
            store_name=store["name"],
            transaction_amount=transaction_data.transaction_amount,
            points_earned=points_earned,
            total_points=current_store_points
        )
        
        logger.info(f"Notification send result: {result}")
        
    except Exception as e:
        # Log error but don't fail transaction creation
        logger.error(f"Failed to send WhatsApp notification: {str(e)}", exc_info=True)

    return TransactionResponse(**created_transaction)


@router.post("/manual", response_model=TransactionResponse, status_code=status.HTTP_201_CREATED)
async def create_manual_transaction(
    transaction_data: TransactionCreateManual,
    current_user: dict = Depends(require_role(["owner"]))
):
    """
    Create a manual transaction (Owner only)
    For manual adjustments, no auto-calculation.
    Does not consume quota (no WhatsApp notification is guaranteed to be sent for adjustments).
    """

    # Verify customer exists
    customer = await db.get("customers", transaction_data.customer_id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )

    # Verify store exists
    store = await db.get("stores", transaction_data.store_id)
    if not store:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Store not found"
        )

    # Check access permissions
    if store["owner_id"] != current_user["user_id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )

    # Create transaction
    transaction_dict = {
        "customer_id": transaction_data.customer_id,
        "store_id": transaction_data.store_id,
        "owner_id": current_user["user_id"],  # Critical for data isolation
        "transaction_amount": 0,  # Manual adjustments have no transaction amount
        "points_earned": transaction_data.points_earned,
        "transaction_type": transaction_data.transaction_type,
        "description": transaction_data.description or "Manual adjustment by owner",
        "applied_rule_id": None,
        "created_by": current_user["user_id"]
    }

    transaction_id = await db.create_transaction(transaction_dict)
    created_transaction = await db.get("transactions", transaction_id)
    
    # Get customer name for this specific store (may differ from global name)
    customer_name_for_store = get_customer_name_for_store(customer, transaction_data.store_id)
    created_transaction["customer_name"] = customer_name_for_store

    # Get updated customer to get latest total_points
    updated_customer = await db.get("customers", transaction_data.customer_id)
    
    # Get current store's membership points
    current_store_points = 0
    memberships = updated_customer.get("memberships", [])
    for m in memberships:
        if m.get("store_id") == transaction_data.store_id:
            current_store_points = m.get("total_points", 0)
            break

    # Send WhatsApp notification for earned points
    if transaction_data.transaction_type == "earn" and transaction_data.points_earned > 0:
        try:
            await whatsapp_service.send_notification(
                customer_phone=customer["whatsapp_number"],
                customer_name=customer_name_for_store,  # Use store-specific name
                store_name=store["name"],
                transaction_amount=0,  # Manual adjustment
                points_earned=transaction_data.points_earned,
                total_points=current_store_points
            )
        except Exception as e:
            # Log error but don't fail transaction creation
            print(f"Failed to send notification: {str(e)}")

    return TransactionResponse(**created_transaction)


@router.get("", response_model=List[TransactionResponse])
async def get_transactions(
    customer_id: Optional[str] = Query(None),
    store_id: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=200),
    current_user: dict = Depends(get_current_user)
):
    """Get transactions with optional filters"""

    filters = []

    # Apply filters
    if customer_id:
        filters.append(("customer_id", "==", customer_id))

    if store_id:
        # Verify store access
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

        filters.append(("store_id", "==", store_id))
    else:
        # If no store_id filter, restrict based on role
        if current_user["role"] == "cashier":
            user = await db.get("users", current_user["user_id"])
            if user and user.get("store_id"):
                filters.append(("store_id", "==", user["store_id"]))
        elif current_user["role"] == "owner":
            # Owner can only see transactions from their own stores
            # Get all store_ids belonging to this owner
            owner_stores = await db.get_stores_by_owner(current_user["user_id"])
            owner_store_ids = [s.get("id") or s.get("store_id") for s in owner_stores]
            if not owner_store_ids:
                return []  # Owner has no stores, return empty list

    # Build query with store_id filter for owners
    if current_user["role"] == "owner" and not store_id:
        # Use $in query for multiple store_ids
        cursor = db.db["transactions"].find(
            {"store_id": {"$in": owner_store_ids}}
        ).sort("created_at", -1).limit(limit)
        transactions = await cursor.to_list(length=limit)
        transactions = [db._serialize_doc(t, "transactions") for t in transactions]
    else:
        transactions = await db.query(
            "transactions",
            filters=filters if filters else None,
            order_by="-created_at",
            limit=limit
        )

    # Filter out transactions with missing id (corrupted data)
    valid_transactions = [t for t in transactions if t.get("id")]
    
    # Enrich transactions with customer names and phone numbers
    enriched_transactions = []
    for t in valid_transactions:
        if t.get("customer_id"):
            customer = await db.get("customers", t["customer_id"])
            if customer:
                if not t.get("customer_name"):
                    t["customer_name"] = customer.get("full_name", "")
                if not t.get("customer_whatsapp"):
                    t["customer_whatsapp"] = customer.get("whatsapp_number") or customer.get("phone_number")
        enriched_transactions.append(t)
    
    return [TransactionResponse(**transaction) for transaction in enriched_transactions]


@router.get("/{transaction_id}", response_model=TransactionResponse)
async def get_transaction(
    transaction_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get transaction by ID"""

    transaction = await db.get("transactions", transaction_id)
    if not transaction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Transaction not found"
        )

    # Verify access
    store = await db.get("stores", transaction["store_id"])
    if not store:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Store not found"
        )

    if current_user["role"] == "owner":
        if store["owner_id"] != current_user["user_id"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )
    else:
        user = await db.get("users", current_user["user_id"])
        if not user or user.get("store_id") != transaction["store_id"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )

    return TransactionResponse(**transaction)


@router.get("/customer/{customer_id}/history", response_model=List[TransactionResponse])
async def get_customer_transaction_history(
    customer_id: str,
    store_id: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=200),
    current_user: dict = Depends(get_current_user)
):
    """Get transaction history for a specific customer, scoped to the caller's own store(s)"""

    customer = await db.get("customers", customer_id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )

    caller_store_ids = await get_caller_store_ids(current_user)

    if caller_store_ids is not None:
        # Caller must have a membership with this customer at one of their own
        # stores — otherwise 404 (not an empty list), so a 200-with-[] response
        # can't be used to fingerprint whether a given customer_id exists at all.
        customer_store_ids = [m.get("store_id") for m in customer.get("memberships", [])]
        if not any(sid in caller_store_ids for sid in customer_store_ids):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Customer not found"
            )
        if store_id is not None and store_id not in caller_store_ids:
            # Caller explicitly asked for a store that isn't theirs — 404 rather
            # than silently ignoring it, consistent with other IDOR fixes here.
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Customer not found"
            )
        if store_id is None:
            # No store filter given (would otherwise return history across every
            # merchant this customer has visited) — restrict to the caller's own
            # store(s) so one merchant can't read another's transaction history.
            all_transactions = []
            for sid in caller_store_ids:
                all_transactions.extend(await db.get_customer_transactions(customer_id, sid, limit))
            transactions = all_transactions[:limit]
        else:
            transactions = await db.get_customer_transactions(customer_id, store_id, limit)
    else:
        transactions = await db.get_customer_transactions(customer_id, store_id, limit)

    return [TransactionResponse(**transaction) for transaction in transactions]
