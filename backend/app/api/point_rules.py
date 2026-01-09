from fastapi import APIRouter, HTTPException, status, Depends
from typing import List, Optional
from ..models.schemas import PointRuleCreate, PointRuleUpdate, PointRuleResponse
from ..core.security import get_current_user, require_role
from ..services.mongodb import db

router = APIRouter(prefix="/point-rules", tags=["Point Rules"])


@router.post("", response_model=PointRuleResponse, status_code=status.HTTP_201_CREATED)
async def create_point_rule(
    rule_data: PointRuleCreate,
    current_user: dict = Depends(require_role(["owner"]))
):
    """Create a new point rule (Owner only)"""

    # If store_id is provided, verify it belongs to the owner
    if rule_data.store_id:
        store = await db.get("stores", rule_data.store_id)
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

    # Create rule
    rule_dict = rule_data.model_dump()
    rule_dict["owner_id"] = current_user["user_id"]

    rule_id = await db.create("point_rules", rule_dict)
    created_rule = await db.get("point_rules", rule_id)

    return PointRuleResponse(**created_rule)


@router.get("", response_model=List[PointRuleResponse])
async def get_point_rules(
    store_id: Optional[str] = None,
    is_active: Optional[bool] = None,
    current_user: dict = Depends(get_current_user)
):
    """Get point rules for a store or all stores"""

    print(f"🔍 get_point_rules - user: {current_user.get('user_id')}, role: {current_user.get('role')}")
    print(f"🔍 current_user data: owner_id={current_user.get('owner_id')}, store_id={current_user.get('store_id')}")

    # Get owner_id based on role
    if current_user["role"] == "owner":
        owner_id = current_user["user_id"]
        print(f"🔍 Owner role - using user_id as owner_id: {owner_id}")
    else:
        # Cashier - get owner_id from their user record first
        owner_id = current_user.get("owner_id")
        print(f"🔍 Cashier role - owner_id from current_user: {owner_id}")
        
        if not owner_id:
            # Fallback: look up from user record
            user = await db.get("users", current_user["user_id"])
            print(f"🔍 Fallback 1 - user from DB: {user}")
            owner_id = user.get("owner_id") if user else None
            print(f"🔍 Fallback 1 - owner_id from user: {owner_id}")
        if not owner_id:
            # Last fallback: get from store
            cashier_store_id = current_user.get("store_id")
            print(f"🔍 Fallback 2 - looking up store: {cashier_store_id}")
            if cashier_store_id:
                store = await db.get("stores", cashier_store_id)
                print(f"🔍 Fallback 2 - store from DB: {store}")
                owner_id = store.get("owner_id") if store else None
                print(f"🔍 Fallback 2 - owner_id from store: {owner_id}")

    if not owner_id:
        print(f"⚠️ Could not determine owner_id for user {current_user.get('user_id')}")
        return []

    print(f"📋 Fetching point rules for owner_id: {owner_id}")
    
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

    print(f"✅ Found {len(rules)} point rules")
    return [PointRuleResponse(**rule) for rule in rules]


@router.get("/{rule_id}", response_model=PointRuleResponse)
async def get_point_rule(
    rule_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get point rule by ID"""

    rule = await db.get("point_rules", rule_id)
    if not rule:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Point rule not found"
        )

    # Verify access
    if current_user["role"] == "owner":
        if rule["owner_id"] != current_user["user_id"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )
    else:
        # Cashier - verify owner
        user = await db.get("users", current_user["user_id"])
        if not user or user.get("owner_id") != rule["owner_id"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )

    return PointRuleResponse(**rule)


@router.put("/{rule_id}", response_model=PointRuleResponse)
async def update_point_rule(
    rule_id: str,
    rule_data: PointRuleUpdate,
    current_user: dict = Depends(require_role(["owner"]))
):
    """Update point rule (Owner only)"""

    rule = await db.get("point_rules", rule_id)
    if not rule:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Point rule not found"
        )

    # Verify access
    if rule["owner_id"] != current_user["user_id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )

    # Update rule
    update_dict = rule_data.model_dump(exclude_unset=True)
    await db.update("point_rules", rule_id, update_dict)

    updated_rule = await db.get("point_rules", rule_id)
    return PointRuleResponse(**updated_rule)


@router.delete("/{rule_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_point_rule(
    rule_id: str,
    current_user: dict = Depends(require_role(["owner"]))
):
    """Delete/deactivate point rule (Owner only)"""

    rule = await db.get("point_rules", rule_id)
    if not rule:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Point rule not found"
        )

    # Verify access
    if rule["owner_id"] != current_user["user_id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )

    # Soft delete by setting is_active to False
    await db.update("point_rules", rule_id, {"is_active": False})

    return None
