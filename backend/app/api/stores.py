from fastapi import APIRouter, HTTPException, status, Depends, UploadFile, File
from typing import List
import random
import string
import os
import uuid
from datetime import datetime
from ..models.schemas import StoreCreate, StoreUpdate, StoreResponse
from ..core.security import get_current_user, require_role
from ..services.mongodb import db

router = APIRouter(prefix="/stores", tags=["Stores"])

# Directory for uploaded store images - must match the path mounted in main.py
# main.py mounts /uploads to backend/app/uploads/
UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads", "stores")
os.makedirs(UPLOAD_DIR, exist_ok=True)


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


@router.post("/{store_id}/upload-image", response_model=StoreResponse)
async def upload_store_image(
    store_id: str,
    file: UploadFile = File(...),
    current_user: dict = Depends(require_role(["owner"]))
):
    """Upload store image (Owner only)
    
    Accepts JPEG, PNG, or WebP images.
    Max size: 5MB
    Image will be used in WhatsApp carousel cards.
    """
    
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

    # Validate file type
    allowed_types = ["image/jpeg", "image/png", "image/webp"]
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file type. Allowed: JPEG, PNG, WebP"
        )

    # Read file content and check size (5MB max)
    content = await file.read()
    max_size = 5 * 1024 * 1024  # 5MB
    if len(content) > max_size:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File too large. Maximum size: 5MB"
        )

    # Generate unique filename
    ext = file.filename.split(".")[-1] if "." in file.filename else "jpg"
    filename = f"{store_id}_{uuid.uuid4().hex[:8]}.{ext}"
    filepath = os.path.join(UPLOAD_DIR, filename)

    # Delete old image if exists
    if store.get("image_url"):
        old_filename = store["image_url"].split("/")[-1]
        old_filepath = os.path.join(UPLOAD_DIR, old_filename)
        if os.path.exists(old_filepath):
            os.remove(old_filepath)

    # Save new image
    with open(filepath, "wb") as f:
        f.write(content)

    # Generate public URL - use API domain since uploads are served by backend
    api_base = os.getenv("API_BASE_URL", "https://api-dev.giftupoint.com")
    image_url = f"{api_base}/uploads/stores/{filename}"

    # Update store with image URL
    await db.update("stores", store_id, {"image_url": image_url})

    updated_store = await db.get("stores", store_id)
    return StoreResponse(**updated_store)


@router.delete("/{store_id}/image", response_model=StoreResponse)
async def delete_store_image(
    store_id: str,
    current_user: dict = Depends(require_role(["owner"]))
):
    """Delete store image (Owner only)"""
    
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

    # Delete image file if exists
    if store.get("image_url"):
        filename = store["image_url"].split("/")[-1]
        filepath = os.path.join(UPLOAD_DIR, filename)
        if os.path.exists(filepath):
            os.remove(filepath)

    # Remove image URL from store
    await db.update("stores", store_id, {"image_url": None})

    updated_store = await db.get("stores", store_id)
    return StoreResponse(**updated_store)
