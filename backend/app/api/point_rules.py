"""
Point Rules API (Read-Only)
Point rules are platform-controlled and not editable by merchants.
This API provides read access for cashiers to display rules.
"""

from fastapi import APIRouter, HTTPException, status, Depends
from typing import List, Optional
from ..models.schemas import PointRuleResponse
from ..core.security import get_current_user
from ..services.mongodb import db

router = APIRouter(prefix="/point-rules", tags=["Point Rules"])


@router.get("", response_model=List[PointRuleResponse])
async def get_point_rules(
    store_id: Optional[str] = None,
    is_active: Optional[bool] = None,
    current_user: dict = Depends(get_current_user)
):
    """Get point rules for a store or all stores"""

    # Get owner_id based on role
    if current_user["role"] == "owner":
        owner_id = current_user["user_id"]
    else:
        # Cashier - get owner_id from their user record first
        owner_id = current_user.get("owner_id")
        
        if not owner_id:
            # Fallback: look up from user record
            user = await db.get("users", current_user["user_id"])
            owner_id = user.get("owner_id") if user else None
        if not owner_id:
            # Last fallback: get from store
            cashier_store_id = current_user.get("store_id")
            if cashier_store_id:
                store = await db.get("stores", cashier_store_id)
                owner_id = store.get("owner_id") if store else None

    if not owner_id:
        return []

    filters = [("owner_id", "==", owner_id)]

    if is_active is not None:
        filters.append(("is_active", "==", is_active))

    if store_id:
        # Get store-specific + global rules
        store_filters = [
            ("owner_id", "==", owner_id),
        ]
        if is_active is not None:
            store_filters.append(("is_active", "==", is_active))
        # Get rules for specific store OR global rules (store_id is None)
        all_rules = await db.query("point_rules", filters=store_filters, order_by="-priority")
        rules = [r for r in all_rules if r.get("store_id") == store_id or r.get("store_id") is None]
    else:
        # Get all rules for owner
        rules = await db.query("point_rules", filters=filters, order_by="-priority")

    return [PointRuleResponse(**rule) for rule in rules]
