from fastapi import APIRouter, HTTPException, status, Depends
from pydantic import BaseModel
from typing import Optional
from ..models.schemas import (
    UserCreate, UserLogin, Token, UserResponse,
    ForgotPasswordRequest, ResetPasswordRequest, MessageResponse
)
from ..core.security import create_access_token, verify_password, get_password_hash, get_current_user
from ..services.mongodb import db
from ..services.email_service import send_password_reset_email
from datetime import datetime, timedelta
import secrets

router = APIRouter(prefix="/auth", tags=["Authentication"])


class ProfileUpdate(BaseModel):
    """Schema for profile update"""
    whatsapp_number: Optional[str] = None
    business_name: Optional[str] = None


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def register(user_data: UserCreate):
    """Register a new user (Owner or Cashier)"""

    # Check if email already exists
    existing_user = await db.get_user_by_email(user_data.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    # Validate role-specific requirements
    if user_data.role == "cashier":
        if not user_data.owner_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cashier must be assigned to an owner"
            )
        if not user_data.store_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cashier must be assigned to a store"
            )
        # Verify owner exists
        owner = await db.get("users", user_data.owner_id)
        if not owner or owner.get("role") != "owner":
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Owner not found"
            )
        # Verify store exists and belongs to owner
        store = await db.get("stores", user_data.store_id)
        if not store:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Store not found"
            )
        if store.get("owner_id") != user_data.owner_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Store does not belong to the specified owner"
            )

    # Hash password
    hashed_password = get_password_hash(user_data.password)

    # Create user
    user_dict = user_data.model_dump(exclude={"password"})
    user_dict["hashed_password"] = hashed_password

    user_id = await db.create("users", user_dict)

    # Get created user
    created_user = await db.get("users", user_id)
    return created_user


@router.post("/login", response_model=Token)
async def login(credentials: UserLogin):
    """Login user and return access token"""

    # Get user by email
    user = await db.get_user_by_email(credentials.email)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )

    # Verify password
    if not verify_password(credentials.password, user.get("hashed_password", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )

    # Check if user is active
    if not user.get("is_active", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive"
        )

    # Check if user is suspended (by admin)
    if user.get("is_suspended", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="ACCOUNT_SUSPENDED"
        )

    # Check email verification for owners
    if user.get("role") == "owner" and not user.get("email_verified", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="EMAIL_NOT_VERIFIED"
        )

    # Owners who registered with a paid plan can't log in until an admin verifies their
    # uploaded bank-transfer proof (see registration.py's /admin/pending-payments endpoints).
    # payment_verified is only set to False at registration time for paid-plan signups, so
    # this check is a no-op for older accounts / free signups (field absent -> defaults True).
    if user.get("role") == "owner" and not user.get("payment_verified", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="PAYMENT_NOT_VERIFIED"
        )

    # For cashiers, check if owner's email is verified
    if user.get("role") == "cashier":
        store = await db.get("stores", user.get("store_id"))
        if store:
            owner = await db.get_user_by_id(store.get("owner_id"))
            if owner and not owner.get("email_verified", False):
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="OWNER_EMAIL_NOT_VERIFIED"
                )

    # Create access token
    access_token = create_access_token(user["id"])

    # For owners, get the store access_code
    access_code = None
    if user.get("role") == "owner":
        stores = await db.get_stores_by_owner(user["id"])
        if stores:
            access_code = stores[0].get("access_code")

    # Return token and user data
    user_response = UserResponse(**user)
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user_response,
        "access_code": access_code
    }


@router.get("/me", response_model=UserResponse)
async def get_current_user_info(current_user: dict = Depends(get_current_user)):
    """Get current logged-in user information"""
    user = await db.get("users", current_user["user_id"])
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    return UserResponse(**user)


@router.post("/refresh", response_model=Token)
async def refresh_token(current_user: dict = Depends(get_current_user)):
    """Refresh access token"""
    user = await db.get("users", current_user["user_id"])
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    # Create new access token
    access_token = create_access_token(user["id"])
    user_response = UserResponse(**user)
    return Token(access_token=access_token, user=user_response)


@router.post("/forgot-password", response_model=MessageResponse)
async def forgot_password(request: ForgotPasswordRequest):
    """
    Request password reset email.
    Always returns success to prevent email enumeration.
    """
    user = await db.get_user_by_email(request.email)
    
    if user:
        # Generate reset token
        reset_token = secrets.token_urlsafe(32)
        expires_at = datetime.utcnow() + timedelta(hours=1)
        
        # Store reset token in database
        await db.db["password_resets"].insert_one({
            "user_id": user["id"],
            "email": request.email,
            "token": reset_token,
            "expires_at": expires_at,
            "used": False,
            "created_at": datetime.utcnow()
        })
        
        # Send reset email
        result = await send_password_reset_email(request.email, reset_token)
        if not result.get("success"):
            # Log error but don't expose to user
            print(f"Failed to send reset email: {result.get('error')}")
    
    # Always return success to prevent email enumeration
    return MessageResponse(
        message="Jika email terdaftar, link reset password akan dikirim.",
        success=True
    )


@router.post("/reset-password", response_model=MessageResponse)
async def reset_password(request: ResetPasswordRequest):
    """Reset password using token from email"""
    
    # Find valid reset token
    reset_record = await db.db["password_resets"].find_one({
        "token": request.token,
        "used": False,
        "expires_at": {"$gt": datetime.utcnow()}
    })
    
    if not reset_record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Token tidak valid atau sudah kadaluarsa"
        )
    
    # Get user
    user = await db.get("users", reset_record["user_id"])
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User tidak ditemukan"
        )
    
    # Update password
    hashed_password = get_password_hash(request.new_password)
    await db.update("users", reset_record["user_id"], {
        "hashed_password": hashed_password,
        "updated_at": datetime.utcnow()
    })
    
    # Mark token as used
    await db.db["password_resets"].update_one(
        {"_id": reset_record["_id"]},
        {"$set": {"used": True, "used_at": datetime.utcnow()}}
    )
    
    return MessageResponse(
        message="Password berhasil diubah. Silakan login dengan password baru.",
        success=True
    )


@router.put("/profile", response_model=UserResponse)
async def update_profile(
    profile_data: ProfileUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update current user's profile"""
    user = await db.get("users", current_user["user_id"])
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Build update data
    update_data = {}
    
    if profile_data.whatsapp_number is not None:
        # Validate and format WhatsApp number
        whatsapp = profile_data.whatsapp_number.strip()
        if whatsapp:
            # Remove non-digits
            whatsapp = ''.join(filter(str.isdigit, whatsapp))
            # Ensure it starts with 62 (Indonesia)
            if whatsapp.startswith('0'):
                whatsapp = '62' + whatsapp[1:]
            elif not whatsapp.startswith('62'):
                whatsapp = '62' + whatsapp
            update_data["whatsapp_number"] = whatsapp
    
    if profile_data.business_name is not None:
        business_name = profile_data.business_name.strip()
        if business_name:
            update_data["business_name"] = business_name
    
    if update_data:
        update_data["updated_at"] = datetime.utcnow()
        await db.update("users", current_user["user_id"], update_data)
    
    # Return updated user
    updated_user = await db.get("users", current_user["user_id"])
    return UserResponse(**updated_user)
