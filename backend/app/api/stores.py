from fastapi import APIRouter, HTTPException, status, Depends
from typing import List
import random
import string
from ..models.schemas import StoreCreate, StoreUpdate, StoreResponse
from ..core.security import get_current_user, require_role
from ..services.mongodb import db

router = APIRouter(prefix="/stores", tags=["Stores"])


async def generate_access_code(length: int = 8) -> str:
    """Generate a unique access code for store/owner"""
    while True:
        # Generate alphanumeric code (uppercase letters and digits)
        code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=length))
        # Check if code already exists in stores
        existing = await db.get_store_by_access_code(code)
        if not existing:
            return code


@router.post("", response_model=StoreResponse, status_code=status.HTTP_201_CREATED)
async def create_store(
    store_data: StoreCreate,
    current_user: dict = Depends(require_role(["owner"]))
):
    """Create a new store (Owner only)"""

    store_dict = store_data.model_dump()
    store_dict["owner_id"] = current_user["user_id"]

    store_id = await db.create("stores", store_dict)
    created_store = await db.get("stores", store_id)

    return StoreResponse(**created_store)


@router.get("", response_model=List[StoreResponse])
async def get_stores(current_user: dict = Depends(get_current_user)):
    """Get all stores for current user"""

    if current_user["role"] == "owner":
        # Owner can see all their stores
        stores = await db.get_stores_by_owner(current_user["user_id"])
    else:
        # Cashier can only see their assigned store
        # Get cashier's store_id from user record
        user = await db.get("users", current_user["user_id"])
        if not user or not user.get("store_id"):
            return []

        store = await db.get("stores", user["store_id"])
        stores = [store] if store else []

    return [StoreResponse(**store) for store in stores]


@router.get("/{store_id}", response_model=StoreResponse)
async def get_store(
    store_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get store by ID"""

    store = await db.get("stores", store_id)
    if not store:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Store not found"
        )

    # Check access permissions
    if current_user["role"] == "owner":
        # Owner can only access their own stores
        if store["owner_id"] != current_user["user_id"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )
    else:
        # Cashier can only access their assigned store
        user = await db.get("users", current_user["user_id"])
        if not user or user.get("store_id") != store_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )

    return StoreResponse(**store)


@router.put("/{store_id}", response_model=StoreResponse)
async def update_store(
    store_id: str,
    store_data: StoreUpdate,
    current_user: dict = Depends(require_role(["owner"]))
):
    """Update store (Owner only)"""

    store = await db.get("stores", store_id)
    if not store:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Store not found"
        )

    # Check if owner owns this store
    if store["owner_id"] != current_user["user_id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )

    # Update store
    update_dict = store_data.model_dump(exclude_unset=True)
    await db.update("stores", store_id, update_dict)

    updated_store = await db.get("stores", store_id)
    return StoreResponse(**updated_store)


@router.delete("/{store_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_store(
    store_id: str,
    current_user: dict = Depends(require_role(["owner"]))
):
    """Delete store (Owner only)"""

    store = await db.get("stores", store_id)
    if not store:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Store not found"
        )

    # Check if owner owns this store
    if store["owner_id"] != current_user["user_id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )

    # Soft delete by setting is_active to False
    await db.update("stores", store_id, {"is_active": False})

    return None


@router.post("/{store_id}/regenerate-access-code", response_model=StoreResponse)
async def regenerate_access_code(
    store_id: str,
    current_user: dict = Depends(require_role(["owner"]))
):
    """Regenerate access code for a store (Owner only)"""

    store = await db.get("stores", store_id)
    if not store:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Store not found"
        )

    # Check if owner owns this store
    if store["owner_id"] != current_user["user_id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )

    # Generate new access code
    new_access_code = await generate_access_code()

    # Update store with new access code
    await db.update("stores", store_id, {"access_code": new_access_code})

    updated_store = await db.get("stores", store_id)
    return StoreResponse(**updated_store)
