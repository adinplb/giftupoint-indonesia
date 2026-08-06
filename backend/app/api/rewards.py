from fastapi import APIRouter, HTTPException, status, Depends, Query
from typing import List, Optional
from ..models.schemas import (
    RewardCreate,
    RewardUpdate,
    RewardResponse,
    RedemptionCreate,
    RedemptionUpdate,
    RedemptionResponse,
    RedemptionValidate,
    RedemptionValidateResponse,
    RedemptionStatus
)
from ..core.security import get_current_user, require_role, require_quota_available, resolve_owner_for_quota
from ..services.mongodb import db
from ..services.whatsapp_service import whatsapp_service
from ..utils.qrcode_generator import generate_qr_code_base64
from .customers import get_customer_name_for_store, get_caller_store_ids
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/rewards", tags=["Rewards & Redemptions"])


# ============= REWARDS =============

@router.post("", response_model=RewardResponse, status_code=status.HTTP_201_CREATED)
async def create_reward(
    reward_data: RewardCreate,
    current_user: dict = Depends(require_quota_available(["owner"]))
):
    """Create a new reward (Owner only). Does not itself deduct quota (catalog setup, not a
    redemption), but IS gated behind an active plan (quota_balance > 0 AND quota_expires_at
    not lapsed) — an exhausted or expired plan must not be able to keep expanding the
    rewards catalog either."""

    # If store_id is provided, verify it belongs to the owner
    if reward_data.store_id:
        store = await db.get("stores", reward_data.store_id)
        if not store:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Store not found"
            )
        if store["owner_id"] != current_user["user_id"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )

    # Create reward
    reward_dict = reward_data.model_dump()
    reward_dict["owner_id"] = current_user["user_id"]

    reward_id = await db.create("rewards", reward_dict)
    created_reward = await db.get("rewards", reward_id)

    return RewardResponse(**created_reward)


@router.get("", response_model=List[RewardResponse])
async def get_rewards(
    store_id: Optional[str] = Query(None),
    is_active: Optional[bool] = Query(None),
    current_user: dict = Depends(get_current_user)
):
    """Get rewards available for a store"""
    
    user_role = current_user.get("role", "owner")
    
    # Determine owner_id for queries
    if user_role == "owner":
        owner_id = current_user["user_id"]
    else:
        # Cashier - get owner_id from their user record or store
        owner_id = current_user.get("owner_id")
        if not owner_id:
            # Fallback: get from store
            cashier_store_id = current_user.get("store_id")
            if cashier_store_id:
                store = await db.get("stores", cashier_store_id)
                owner_id = store.get("owner_id") if store else None
    
    if not owner_id:
        return []
    
    if store_id:
        # For cashiers: verify they have access to this store
        if user_role == "cashier":
            if current_user.get("store_id") != store_id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Access denied to this store"
                )
    
    # Get rewards by owner_id (this covers both store-specific and global rewards)
    filters = [("owner_id", "==", owner_id)]
    if is_active is not None:
        filters.append(("is_active", "==", is_active))
    
    rewards = await db.query("rewards", filters=filters)
    
    # If store_id is provided, filter to show store-specific + global rewards
    if store_id:
        rewards = [r for r in rewards if r.get("store_id") == store_id or r.get("store_id") is None]
    
    # If is_active=True, also filter out expired/not-yet-started rewards by date
    if is_active:
        now = datetime.utcnow()
        import logging
        logger = logging.getLogger(__name__)
        logger.info(f"Filtering rewards by date. Current UTC time: {now}")
        
        filtered_rewards = []
        for r in rewards:
            valid_from = r.get("valid_from")
            valid_until = r.get("valid_until")
            
            logger.info(f"Reward '{r.get('name')}': valid_from={valid_from} (type={type(valid_from)}), valid_until={valid_until} (type={type(valid_until)})")
            
            # Handle both datetime objects and strings
            if valid_from:
                if isinstance(valid_from, str):
                    try:
                        # Handle various ISO format strings
                        valid_from = valid_from.replace('Z', '').replace('+00:00', '')
                        if 'T' in valid_from:
                            valid_from = datetime.fromisoformat(valid_from)
                        else:
                            valid_from = datetime.strptime(valid_from, '%Y-%m-%d')
                    except Exception as e:
                        logger.error(f"Failed to parse valid_from: {e}")
                        valid_from = None
                elif not isinstance(valid_from, datetime):
                    valid_from = None
            
            if valid_until:
                if isinstance(valid_until, str):
                    try:
                        # Handle various ISO format strings
                        valid_until = valid_until.replace('Z', '').replace('+00:00', '')
                        if 'T' in valid_until:
                            valid_until = datetime.fromisoformat(valid_until)
                        else:
                            valid_until = datetime.strptime(valid_until, '%Y-%m-%d')
                    except Exception as e:
                        logger.error(f"Failed to parse valid_until: {e}")
                        valid_until = None
                elif not isinstance(valid_until, datetime):
                    valid_until = None
            
            # Skip if not yet started
            if valid_from and now < valid_from:
                logger.info(f"Reward '{r.get('name')}' skipped: not yet started")
                continue
            
            # Skip if expired (compare date only, end of day)
            if valid_until:
                # Set valid_until to end of day for comparison
                end_of_day = valid_until.replace(hour=23, minute=59, second=59) if hasattr(valid_until, 'replace') else valid_until
                logger.info(f"Reward '{r.get('name')}': comparing now={now} > end_of_day={end_of_day}")
                if now > end_of_day:
                    logger.info(f"Reward '{r.get('name')}' skipped: expired")
                    continue
            
            logger.info(f"Reward '{r.get('name')}' included: valid")
            filtered_rewards.append(r)
        
        rewards = filtered_rewards

    # Count completed redemptions per reward
    reward_ids = [r.get("id") for r in rewards if r.get("id")]
    if reward_ids:
        # Query all completed redemptions for these rewards
        all_redemptions = await db.query("redemptions", filters=[("status", "==", "completed")])
        
        # Count per reward
        redemption_counts = {}
        for redemption in all_redemptions:
            rid = redemption.get("reward_id")
            if rid in reward_ids:
                redemption_counts[rid] = redemption_counts.get(rid, 0) + 1
        
        # Add redeemed_count to each reward
        for reward in rewards:
            reward["redeemed_count"] = redemption_counts.get(reward.get("id"), 0)
    else:
        for reward in rewards:
            reward["redeemed_count"] = 0

    return [RewardResponse(**reward) for reward in rewards]


# ============= REDEMPTIONS GET ROUTES =============
# NOTE: These must be defined BEFORE /{reward_id} to avoid path conflicts

@router.get("/redemptions", response_model=List[RedemptionResponse])
async def get_redemptions(
    store_id: Optional[str] = Query(None),
    status: Optional[RedemptionStatus] = Query(None),
    limit: int = Query(50, ge=1, le=200),
    current_user: dict = Depends(get_current_user)
):
    """Get redemptions with optional filters"""
    import logging
    logger = logging.getLogger(__name__)

    try:
        filters = []

        if status:
            # Convert enum to string value for MongoDB query
            filters.append(("status", "==", status.value if hasattr(status, 'value') else status))

        if store_id:
            filters.append(("store_id", "==", store_id))
        elif current_user["role"] == "cashier":
            # Cashier can only see their store's redemptions
            user = await db.get("users", current_user["user_id"])
            if user and user.get("store_id"):
                filters.append(("store_id", "==", user["store_id"]))
        elif current_user["role"] == "owner":
            # Owner can see all their stores' redemptions
            owner_stores = await db.query(
                "stores",
                filters=[("owner_id", "==", current_user["user_id"])],
                limit=100
            )
            store_ids = [s.get("store_id") or s.get("id") for s in owner_stores if s.get("store_id") or s.get("id")]
            if store_ids:
                filters.append(("store_id", "in", store_ids))
            else:
                # No stores found for owner, return empty list
                logger.info(f"Owner {current_user['user_id']} has no stores")
                return []
            logger.info(f"Owner {current_user['user_id']} fetching redemptions for stores: {store_ids}")

        logger.info(f"Fetching redemptions with filters: {filters}")

        redemptions = await db.query(
            "redemptions",
            filters=filters if filters else None,
            order_by="-created_at",
            limit=limit
        )
        
        logger.info(f"Found {len(redemptions)} redemptions")

        # Add QR codes and enrich data
        for redemption in redemptions:
            # Ensure required fields have fallback values
            if not redemption.get("updated_at"):
                redemption["updated_at"] = redemption.get("created_at")
            if not redemption.get("reward_name"):
                redemption["reward_name"] = "Unknown Reward"
            
            # Only generate QR code if redemption_code exists
            if redemption.get("redemption_code"):
                redemption["qr_code_data_url"] = generate_qr_code_base64(
                    redemption["redemption_code"]
                )
            else:
                redemption["qr_code_data_url"] = None
            
            # Check if customer still exists - if not, clear customer_name
            if redemption.get("customer_id"):
                customer = await db.get("customers", redemption["customer_id"])
                if customer:
                    # Customer exists - use current name (or stored name as fallback)
                    redemption["customer_name"] = customer.get("full_name") or redemption.get("customer_name", "")
                else:
                    # Customer deleted - set empty for "Deleted Customer" display
                    redemption["customer_name"] = ""
            else:
                redemption["customer_name"] = ""
            
            # Get reward name if not present
            if not redemption.get("reward_name") and redemption.get("reward_id"):
                reward = await db.get("rewards", redemption["reward_id"])
                if reward:
                    redemption["reward_name"] = reward.get("name", "Unknown Reward")

        return [RedemptionResponse(**redemption) for redemption in redemptions]
    
    except Exception as e:
        logger.error(f"Error fetching redemptions: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error fetching redemptions: {str(e)}")


@router.get("/redemptions/customer/{customer_id}", response_model=List[RedemptionResponse])
async def get_customer_redemptions(
    customer_id: str,
    limit: int = Query(50, ge=1, le=200),
    current_user: dict = Depends(get_current_user)
):
    """Get all redemptions for a specific customer, scoped to the caller's own store(s)"""

    # Verify customer exists
    customer = await db.get("customers", customer_id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )

    caller_store_ids = await get_caller_store_ids(current_user)

    if caller_store_ids is not None:
        # Caller must have a membership with this customer at one of their own
        # stores — otherwise 404, so a 200-with-[] response can't be used to
        # fingerprint whether a given customer_id exists at all.
        customer_store_ids = [m.get("store_id") for m in customer.get("memberships", [])]
        if not any(sid in caller_store_ids for sid in customer_store_ids):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Customer not found"
            )

    redemptions = await db.query(
        "redemptions",
        filters=[("customer_id", "==", customer_id)],
        order_by="-created_at",
        limit=limit
    )

    # Scope to the caller's own store(s) — a customer can redeem rewards at
    # multiple merchants; one merchant must never see another's redemption
    # history for the same shared customer record.
    if caller_store_ids is not None:
        redemptions = [r for r in redemptions if r.get("store_id") in caller_store_ids]

    # Enrich with reward info and QR codes
    for redemption in redemptions:
        redemption["qr_code_data_url"] = generate_qr_code_base64(
            redemption["redemption_code"]
        )
        # Get reward name if not present
        if not redemption.get("reward_name") and redemption.get("reward_id"):
            reward = await db.get("rewards", redemption["reward_id"])
            if reward:
                redemption["reward_name"] = reward.get("name", "Unknown Reward")
    
    return [RedemptionResponse(**redemption) for redemption in redemptions]


@router.get("/redemptions/{redemption_id}", response_model=RedemptionResponse)
async def get_redemption(
    redemption_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get redemption by ID, scoped to the caller's own store(s)"""

    redemption = await db.get("redemptions", redemption_id)
    if not redemption:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Redemption not found"
        )

    # 404 (not 403) if this redemption isn't at one of the caller's stores —
    # avoids leaking "this ID is valid, just not yours" to someone enumerating IDs.
    caller_store_ids = await get_caller_store_ids(current_user)
    if caller_store_ids is not None and redemption.get("store_id") not in caller_store_ids:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Redemption not found"
        )

    # Add QR code
    redemption["qr_code_data_url"] = generate_qr_code_base64(
        redemption["redemption_code"]
    )

    return RedemptionResponse(**redemption)


# ============= REWARD CRUD (with path params) =============

@router.get("/{reward_id}", response_model=RewardResponse)
async def get_reward(
    reward_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get reward by ID"""

    reward = await db.get("rewards", reward_id)
    if not reward:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reward not found"
        )

    # Verify access
    if reward["owner_id"] != current_user["user_id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )

    return RewardResponse(**reward)


@router.put("/{reward_id}", response_model=RewardResponse)
async def update_reward(
    reward_id: str,
    reward_data: RewardUpdate,
    current_user: dict = Depends(require_role(["owner"]))
):
    """Update reward (Owner only)"""

    reward = await db.get("rewards", reward_id)
    if not reward:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reward not found"
        )

    # Verify access
    if reward["owner_id"] != current_user["user_id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )

    # Update reward
    update_dict = reward_data.model_dump(exclude_unset=True)
    await db.update("rewards", reward_id, update_dict)

    updated_reward = await db.get("rewards", reward_id)
    return RewardResponse(**updated_reward)


@router.delete("/{reward_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_reward(
    reward_id: str,
    current_user: dict = Depends(require_role(["owner"]))
):
    """Delete reward (Owner only) - Hard delete"""

    reward = await db.get("rewards", reward_id)
    if not reward:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reward not found"
        )

    # Verify access
    if reward["owner_id"] != current_user["user_id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )

    # Hard delete the reward
    await db.delete("rewards", reward_id)

    return None


# ============= REDEMPTIONS =============

@router.post("/redemptions", response_model=RedemptionResponse, status_code=status.HTTP_201_CREATED)
async def create_redemption(
    redemption_data: RedemptionCreate,
    current_user: dict = Depends(require_quota_available(["owner", "cashier"]))
):
    """Create a new redemption request. Blocked when the merchant's quota balance is 0."""

    # Verify customer exists and is active
    customer = await db.get("customers", redemption_data.customer_id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )

    # Check if customer is active
    if not customer.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Customer account is deactivated. Cannot redeem rewards."
        )

    # Verify reward exists and is active
    reward = await db.get("rewards", redemption_data.reward_id)
    if not reward:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reward not found"
        )

    if not reward.get("is_active", False):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Reward is not active"
        )

    # Check stock
    if reward.get("stock") is not None and reward["stock"] <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Reward is out of stock"
        )

    # Verify store access
    store = await db.get("stores", redemption_data.store_id)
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
        if not user or user.get("store_id") != redemption_data.store_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )

    # Check if customer has enough points (use membership points for multi-card system)
    points_required = reward["points_required"]
    
    # Get customer's points for this specific store from memberships array
    memberships = customer.get("memberships", [])
    membership = next((m for m in memberships if m.get("store_id") == redemption_data.store_id), None)
    
    if membership:
        # Multi-card system: use membership points for this store
        available_points = membership.get("total_points", 0)
    else:
        # Legacy fallback: use customer-level total_points
        available_points = customer.get("total_points", 0)
    
    if available_points < points_required:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Insufficient points. Required: {points_required}, Available: {available_points}"
        )

    # Get customer name for this specific store (may differ from global name)
    customer_name_for_store = get_customer_name_for_store(customer, redemption_data.store_id)

    # Deduct 1 quota token for this redemption cycle before committing it (hard-block at zero).
    owner_id_for_quota, _ = await resolve_owner_for_quota(current_user)
    if owner_id_for_quota:
        try:
            await db.deduct_quota(
                owner_id=owner_id_for_quota,
                amount=1,
                reason="reward_redemption",
                description=f"Redeem reward: {reward['name']} oleh {customer_name_for_store}",
                created_by=current_user["user_id"]
            )
        except ValueError as e:
            raise HTTPException(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail=str(e))

    # Create redemption
    redemption_dict = {
        "customer_id": redemption_data.customer_id,
        "customer_name": customer_name_for_store,  # Use store-specific name
        "reward_id": redemption_data.reward_id,
        "reward_name": reward["name"],
        "points_used": points_required,
        "store_id": redemption_data.store_id,
        "status": RedemptionStatus.APPROVED,  # Auto-approve
        "created_by": current_user["user_id"],
        "approved_by": current_user["user_id"],
        "approved_at": datetime.utcnow()
    }

    created_redemption = await db.create_redemption(redemption_dict)

    if not created_redemption:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Failed to create redemption. Insufficient points."
        )

    # Update reward stock if applicable
    if reward.get("stock") is not None:
        await db.update("rewards", redemption_data.reward_id, {"stock": reward["stock"] - 1})

    # Get updated customer points (use membership points for multi-card system)
    updated_customer = await db.get("customers", redemption_data.customer_id)
    updated_memberships = updated_customer.get("memberships", [])
    updated_membership = next((m for m in updated_memberships if m.get("store_id") == redemption_data.store_id), None)
    
    if updated_membership:
        remaining_points = updated_membership.get("total_points", 0)
    else:
        remaining_points = updated_customer.get("total_points", 0)

    # Generate QR code for the redemption code
    created_redemption["qr_code_data_url"] = generate_qr_code_base64(
        created_redemption["redemption_code"]
    )

    # Get customer name for this specific store (may differ from global name)
    customer_name_for_store = get_customer_name_for_store(customer, redemption_data.store_id)

    # Send WhatsApp notification with redemption code
    try:
        await whatsapp_service.send_redemption_notification(
            customer_whatsapp=customer["whatsapp_number"],
            customer_name=customer_name_for_store,  # Use store-specific name
            store_name=store["name"],
            reward_name=reward["name"],
            points_used=points_required,
            remaining_points=remaining_points,
            redemption_code=created_redemption["redemption_code"]
        )
    except Exception as e:
        # Log error but don't fail redemption
        print(f"Failed to send redemption notification: {str(e)}")

    return RedemptionResponse(**created_redemption)


@router.post("/redemptions/pending", response_model=RedemptionResponse, status_code=status.HTTP_201_CREATED)
async def create_pending_redemption(
    redemption_data: RedemptionCreate,
    current_user: dict = Depends(require_quota_available(["owner", "cashier"]))
):
    """
    Create a pending redemption and send WhatsApp notification with code.
    Used when cashier selects a reward for customer - customer receives code via WhatsApp
    and must show it to cashier for validation.
    Blocked when the merchant's quota balance is 0.
    """

    # Verify customer exists and is active
    customer = await db.get("customers", redemption_data.customer_id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )

    if not customer.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Customer account is deactivated. Cannot redeem rewards."
        )

    # Verify reward exists and is active
    reward = await db.get("rewards", redemption_data.reward_id)
    if not reward:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reward not found"
        )

    if not reward.get("is_active", False):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Reward is not active"
        )

    # Check stock
    if reward.get("stock") is not None and reward["stock"] <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Reward is out of stock"
        )

    # Verify store access
    store = await db.get("stores", redemption_data.store_id)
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
        if not user or user.get("store_id") != redemption_data.store_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )

    # Check if customer has enough points
    points_required = reward["points_required"]
    
    memberships = customer.get("memberships", [])
    membership = next((m for m in memberships if m.get("store_id") == redemption_data.store_id), None)
    
    if membership:
        available_points = membership.get("total_points", 0)
    else:
        available_points = customer.get("total_points", 0)
    
    logger.info(f"Creating pending redemption: customer={redemption_data.customer_id}, reward={redemption_data.reward_id}, store={redemption_data.store_id}, points_required={points_required}, available={available_points}")
    
    if available_points < points_required:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Poin tidak cukup. Dibutuhkan: {points_required}, Tersedia: {available_points}"
        )

    # Deduct 1 quota token for this redemption cycle before committing it (hard-block at zero).
    owner_id_for_quota, _ = await resolve_owner_for_quota(current_user)
    if owner_id_for_quota:
        try:
            await db.deduct_quota(
                owner_id=owner_id_for_quota,
                amount=1,
                reason="reward_redemption",
                description=f"Redeem reward (pending): {reward['name']}",
                created_by=current_user["user_id"]
            )
        except ValueError as e:
            raise HTTPException(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail=str(e))

    # Create pending redemption
    try:
        pending_redemption = await db.create_pending_redemption(
            customer_id=redemption_data.customer_id,
            reward_id=redemption_data.reward_id,
            store_id=redemption_data.store_id
        )
    except Exception as e:
        logger.error(f"Error creating pending redemption: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error creating redemption: {str(e)}"
        )

    if not pending_redemption:
        logger.error(f"create_pending_redemption returned None for customer={redemption_data.customer_id}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Gagal membuat penukaran - cek poin atau status customer"
        )

    # Get remaining points after deduction
    updated_customer = await db.get("customers", redemption_data.customer_id)
    updated_memberships = updated_customer.get("memberships", [])
    updated_membership = next((m for m in updated_memberships if m.get("store_id") == redemption_data.store_id), None)
    
    if updated_membership:
        remaining_points = updated_membership.get("total_points", 0)
    else:
        remaining_points = updated_customer.get("total_points", 0)

    # Generate QR code
    pending_redemption["qr_code_data_url"] = generate_qr_code_base64(
        pending_redemption["redemption_code"]
    )

    # Get customer name for this specific store (may differ from global name)
    customer_name_for_store = get_customer_name_for_store(customer, redemption_data.store_id)

    # Send WhatsApp notification with redemption code
    try:
        await whatsapp_service.send_redemption_notification(
            customer_whatsapp=customer["whatsapp_number"],
            customer_name=customer_name_for_store,  # Use store-specific name
            store_name=store["name"],
            reward_name=reward["name"],
            points_used=points_required,
            remaining_points=remaining_points,
            redemption_code=pending_redemption["redemption_code"]
        )
    except Exception as e:
        print(f"Failed to send redemption notification: {str(e)}")

    return RedemptionResponse(**pending_redemption)


@router.put("/redemptions/{redemption_id}", response_model=RedemptionResponse)
async def update_redemption_status(
    redemption_id: str,
    redemption_data: RedemptionUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update redemption status"""

    redemption = await db.get("redemptions", redemption_id)
    if not redemption:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Redemption not found"
        )

    # Update redemption
    update_dict = redemption_data.model_dump(exclude_unset=True)
    if redemption_data.status in [RedemptionStatus.APPROVED, RedemptionStatus.COMPLETED]:
        update_dict["approved_by"] = current_user["user_id"]
        update_dict["approved_at"] = datetime.utcnow()

    await db.update("redemptions", redemption_id, update_dict)

    updated_redemption = await db.get("redemptions", redemption_id)

    # Add QR code
    updated_redemption["qr_code_data_url"] = generate_qr_code_base64(
        updated_redemption["redemption_code"]
    )

    return RedemptionResponse(**updated_redemption)


@router.post("/redemptions/validate", response_model=RedemptionValidateResponse)
async def validate_and_complete_redemption(
    validation_data: RedemptionValidate,
    current_user: dict = Depends(get_current_user)
):
    """
    Validate redemption code and complete redemption (Cashier scans code)
    This is how cashiers validate customer redemptions.
    Returns 200 OK with success=false for invalid codes (avoids browser console errors).
    """
    import logging
    logger = logging.getLogger(__name__)
    
    logger.info(f"Validating redemption code: {validation_data.redemption_code} for store: {validation_data.store_id}")

    # Verify store access
    store = await db.get("stores", validation_data.store_id)
    if not store:
        return RedemptionValidateResponse(success=False, error="Toko tidak ditemukan")

    # Check access
    if current_user["role"] == "owner":
        if store["owner_id"] != current_user["user_id"]:
            return RedemptionValidateResponse(success=False, error="Akses ditolak")
    else:
        user = await db.get("users", current_user["user_id"])
        if not user or user.get("store_id") != validation_data.store_id:
            return RedemptionValidateResponse(success=False, error="Akses ditolak untuk toko ini")

    # Validate redemption code
    logger.info(f"Calling db.validate_redemption_code with code={validation_data.redemption_code}, store_id={validation_data.store_id}")
    redemption = await db.validate_redemption_code(
        redemption_code=validation_data.redemption_code,
        store_id=validation_data.store_id
    )
    
    logger.info(f"Validation result: {redemption}")

    if not redemption:
        logger.warning(f"Redemption not found for code={validation_data.redemption_code}, store_id={validation_data.store_id}")
        return RedemptionValidateResponse(success=False, error="Kode tidak valid atau sudah digunakan")

    # Complete the redemption
    redemption_id = redemption.get("redemption_id") or redemption.get("id")
    await db.complete_redemption(redemption_id, current_user["user_id"])

    # Get updated redemption
    completed_redemption = await db.get("redemptions", redemption_id)

    if not completed_redemption:
        return RedemptionValidateResponse(success=False, error="Gagal mengambil data penukaran")

    # Ensure required fields have fallback values
    if not completed_redemption.get("updated_at"):
        completed_redemption["updated_at"] = completed_redemption.get("created_at")

    # Add QR code
    completed_redemption["qr_code_data_url"] = generate_qr_code_base64(
        completed_redemption["redemption_code"]
    )

    # Send completion notification to customer
    try:
        customer = await db.get("customers", completed_redemption.get("customer_id"))
        if customer and customer.get("whatsapp_number"):
            # Get remaining points - check membership first, then fallback to total_points
            remaining_points = 0
            memberships = customer.get("memberships", [])
            membership = next((m for m in memberships if m.get("store_id") == completed_redemption.get("store_id")), None)
            if membership:
                remaining_points = membership.get("total_points", 0)
            else:
                remaining_points = customer.get("total_points", 0)
            
            from app.services.whatsapp_service import whatsapp_service
            await whatsapp_service.send_redemption_completed_notification(
                customer_phone=customer["whatsapp_number"],
                customer_name=customer.get("full_name", "Pelanggan"),
                reward_name=completed_redemption.get("reward_name", "Reward"),
                points_used=completed_redemption.get("points_used", 0),
                remaining_points=remaining_points,
                store_name=store.get("store_name", "Toko")
            )
            logger.info(f"Redemption completion notification sent to {customer['whatsapp_number']}")
    except Exception as e:
        logger.warning(f"Failed to send redemption completion notification: {str(e)}")

    return RedemptionValidateResponse(
        success=True,
        data=RedemptionResponse(**completed_redemption)
    )
