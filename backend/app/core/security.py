from datetime import datetime, timedelta
from typing import Any, Union
from jose import jwt, JWTError
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from .config import settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()


def create_access_token(subject: Union[str, Any], expires_delta: timedelta = None) -> str:
    """Create JWT access token"""
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(
            minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
        )

    to_encode = {"exp": expire, "sub": str(subject)}
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify password against hash"""
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    """Hash password"""
    return pwd_context.hash(password)


def decode_token(token: str) -> dict:
    """Decode JWT token"""
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        return payload
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    """Get current authenticated user from token"""
    from ..services.mongodb import db
    
    token = credentials.credentials
    payload = decode_token(token)
    user_id: str = payload.get("sub")
    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Fetch full user data from database
    user = await db.get("users", user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    return user


def require_role(allowed_roles: list[str]):
    """Decorator to check if user has required role"""
    async def role_checker(current_user: dict = Depends(get_current_user)) -> dict:
        user_role = current_user.get("role")
        if user_role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. Required roles: {', '.join(allowed_roles)}"
            )
        return current_user
    return role_checker


async def check_billing_active(current_user: dict) -> dict:
    """
    Check if the merchant's billing is active (not trial_expired or suspended).
    
    For owners: check their own billing_status
    For cashiers: check their owner's billing_status
    
    Raises HTTPException if trial expired or suspended.
    Returns the owner dict if billing is active/trial.
    """
    from ..services.mongodb import db
    
    user_role = current_user.get("role")
    
    if user_role == "owner":
        owner = current_user
    elif user_role == "cashier":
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
    else:
        # Admin or other roles - no billing check needed
        return current_user
    
    billing_status = owner.get("billing_status", "trial")
    
    if billing_status == "trial_expired":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Trial period has expired. Please contact admin to activate your account."
        )
    
    if billing_status == "suspended":
        suspension_reason = owner.get("suspension_reason", "Account suspended")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Account is suspended: {suspension_reason}. Please contact admin."
        )
    
    return owner


def require_active_billing(allowed_roles: list[str] = None):
    """
    Decorator that checks both role AND billing status.
    Use this for operations that should be blocked when trial expires.
    
    Usage:
        @router.post("/customers")
        async def create_customer(current_user: dict = Depends(require_active_billing(["owner", "cashier"]))):
    """
    async def billing_checker(current_user: dict = Depends(get_current_user)) -> dict:
        # First check role if specified
        if allowed_roles:
            user_role = current_user.get("role")
            if user_role not in allowed_roles:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=f"Access denied. Required roles: {', '.join(allowed_roles)}"
                )
        
        # Then check billing status
        await check_billing_active(current_user)
        
        return current_user
    return billing_checker
