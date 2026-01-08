from fastapi import APIRouter, HTTPException, status, Depends
from ..models.schemas import UserCreate, UserLogin, Token, UserResponse
from ..core.security import create_access_token, verify_password, get_password_hash, get_current_user
from ..services.mongodb import db
from datetime import datetime

router = APIRouter(prefix="/auth", tags=["Authentication"])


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
