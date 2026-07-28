from datetime import datetime, timedelta
from typing import Any, Optional, Union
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


async def resolve_owner_for_quota(current_user: dict) -> tuple[str, dict]:
    """
    Resolve the owner_id whose quota balance should be checked/deducted for this action.
    Owners use their own account; cashiers act against their owner's shared quota balance.
    Returns (owner_id, quota_balance_dict).
    """
    from ..services.mongodb import db

    user_role = current_user.get("role")
    if user_role == "owner":
        owner_id = current_user["user_id"]
    elif user_role == "cashier":
        owner_id = current_user.get("owner_id")
        if not owner_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cashier has no associated owner"
            )
    else:
        # Admin or other roles - no quota check needed
        return None, None

    balance = await db.get_quota_balance(owner_id)
    return owner_id, balance


def require_quota_available(allowed_roles: list[str] = None):
    """
    Dependency that checks role AND that the merchant's plan is usable right now: quota
    balance above zero AND the active period (quota_expires_at) not yet lapsed. Either leg
    alone is a hard-block — a merchant with tokens left but a lapsed active period, or an
    active period but zero tokens, must be blocked the same as a merchant with both gone.
    Replaces require_active_billing/check_billing_active (legacy 5%-fee trial/suspension gate)
    now that pricing is token/quota-based. Does not itself deduct — callers must call
    db.deduct_quota(...) after this passes, inside the same request, so the action that
    actually consumes the token (WA notification send, reward redemption) only happens once
    quota availability has been confirmed.

    Usage:
        @router.post("/transactions")
        async def create_transaction(current_user: dict = Depends(require_quota_available(["owner", "cashier"]))):
    """
    async def quota_checker(current_user: dict = Depends(get_current_user)) -> dict:
        if allowed_roles:
            user_role = current_user.get("role")
            if user_role not in allowed_roles:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=f"Access denied. Required roles: {', '.join(allowed_roles)}"
                )

        owner_id, balance = await resolve_owner_for_quota(current_user)
        if balance is not None:
            if balance.get("quota_balance", 0) <= 0:
                raise HTTPException(
                    status_code=status.HTTP_402_PAYMENT_REQUIRED,
                    detail="Kuota Anda telah habis. Silakan top-up kuota untuk melanjutkan."
                )
            expires_at = balance.get("quota_expires_at")
            if expires_at is not None and expires_at <= datetime.utcnow():
                raise HTTPException(
                    status_code=status.HTTP_402_PAYMENT_REQUIRED,
                    detail="Masa aktif paket Anda telah berakhir. Silakan top-up kuota untuk memperpanjang."
                )

        return current_user
    return quota_checker


# Ordinal ranking of paid quota plans, low to high. Used by require_plan_tier() to gate
# features that should only unlock from a given package upward (e.g. "Penglaris ke atas").
# Enterprise is intentionally excluded — it's a custom-quote/sales-consultation tier, not
# self-service, so it is never used as a min_plan comparison target (see require_plan_tier).
PLAN_TIER_RANK = {"pemikat": 0, "penglaris": 1, "primadona": 2}


async def resolve_owner_plan_tier(current_user: dict) -> tuple[str, Optional[str]]:
    """
    Resolve the owner_id and their current *active* plan tier (None if no plan purchased yet,
    or if their quota balance has been fully depleted — an expired/exhausted plan does not
    keep gated features unlocked). Cashiers resolve against their owner's plan, same as quota.
    Returns (owner_id, plan_id or None).
    """
    from ..services.mongodb import db

    user_role = current_user.get("role")
    if user_role == "owner":
        owner_id = current_user["user_id"]
    elif user_role == "cashier":
        owner_id = current_user.get("owner_id")
        if not owner_id:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cashier has no associated owner")
    else:
        return None, None

    balance = await db.get_quota_balance(owner_id)
    if balance.get("quota_balance", 0) <= 0:
        return owner_id, None
    return owner_id, balance.get("quota_plan")


def require_plan_tier(min_plan: str, allowed_roles: list[str] = None):
    """
    Dependency that gates a route behind a minimum *purchased and still-active* quota plan,
    e.g. require_plan_tier("penglaris") lets Penglaris and Primadona through but rejects
    Pemikat (or no plan / depleted quota) with a 403 telling the caller which package to
    upgrade to. This is the enforcement counterpart to the marketing copy in
    core/config.py's PRICING_PLANS "features" lists — previously nothing checked it.

    Usage:
        @router.get("/analytics/owner/health-score")
        async def get_health_score(current_user: dict = Depends(require_plan_tier("primadona", ["owner", "cashier"]))):
    """
    async def tier_checker(current_user: dict = Depends(get_current_user)) -> dict:
        if allowed_roles:
            user_role = current_user.get("role")
            if user_role not in allowed_roles:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=f"Access denied. Required roles: {', '.join(allowed_roles)}"
                )

        # Admins bypass plan gating entirely (they're not merchants with a purchased plan).
        if current_user.get("role") == "admin":
            return current_user

        _, plan_id = await resolve_owner_plan_tier(current_user)
        min_rank = PLAN_TIER_RANK.get(min_plan, 0)
        current_rank = PLAN_TIER_RANK.get(plan_id, -1) if plan_id else -1

        if current_rank < min_rank:
            plan_labels = {"pemikat": "Pemikat", "penglaris": "Penglaris", "primadona": "Primadona"}
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"PLAN_UPGRADE_REQUIRED:{min_plan}:Fitur ini tersedia mulai paket {plan_labels.get(min_plan, min_plan)}. Upgrade paket Anda untuk mengakses."
            )

        return current_user
    return tier_checker


async def check_billing_active(current_user: dict) -> dict:
    """
    DEPRECATED: legacy 5%-fee trial/suspension gate, replaced by require_quota_available.
    Kept only in case any old call site still imports it; no longer wired into active endpoints.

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
    DEPRECATED: legacy 5%-fee trial/suspension gate, replaced by require_quota_available above.
    Kept only in case any old call site still imports it; no longer wired into active endpoints.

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
