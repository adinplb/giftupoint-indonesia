from fastapi import APIRouter, HTTPException, status, Query, Depends
from typing import List
from ..models.schemas import (
    OwnerRegistration, OwnerRegistrationResponse,
    CashierRegistration, CashierRegistrationResponse,
    AdminLogin, AdminLoginResponse, UserRole,
    MessageResponse, ResendVerificationRequest,
    RegistrationPaymentProofUpload, RegistrationPaymentResponse
)
from ..core.security import create_access_token, get_password_hash, verify_password, require_role
from ..core.config import settings, PRICING_PLANS_BY_ID
from ..services.mongodb import db
from ..services.email_service import send_email_verification
from datetime import datetime, timedelta
import random
import string
import secrets

router = APIRouter(prefix="/registration", tags=["Registration"])

# Admin whitelist - emails allowed to access Admin GiftuPoint (from env)
ADMIN_WHITELIST = [e.strip() for e in getattr(settings, 'ADMIN_WHITELIST', '').split(",") if e.strip()]

# Admin access code (from env)
ADMIN_ACCESS_CODE = getattr(settings, 'ADMIN_ACCESS_CODE', 'GIFTU2024')


async def generate_access_code(length: int = 8) -> str:
    """Generate a unique access code for store/owner.

    This code is the SOLE credential for cashier login (no password) — must
    be generated with `secrets`, not `random`, so it isn't predictable to an
    attacker scripting an access-code brute-force attempt.
    """
    while True:
        # Generate alphanumeric code (uppercase letters and digits)
        code = ''.join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(length))

        # Check if code already exists in stores
        existing = await db.get_store_by_access_code(code)
        if not existing:
            return code


def generate_default_password() -> str:
    """Generate a random default password"""
    return ''.join(secrets.choice(string.ascii_letters + string.digits) for _ in range(12))


@router.post("/owner", response_model=OwnerRegistrationResponse, status_code=status.HTTP_201_CREATED)
async def register_owner(data: OwnerRegistration):
    """
    Register a new coffee shop owner
    - No login required before registration
    - Instant access to dashboard
    - Generates unique access code for cashiers
    """

    # Check if email already exists
    existing_user = await db.get_user_by_email(data.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email sudah terdaftar. Gunakan email lain."
        )

    # Check if coffee shop name already exists
    existing_store = await db.get_store_by_name(data.coffee_shop_name)
    if existing_store:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Coffee shop '{data.coffee_shop_name}' sudah terdaftar. Gunakan nama lain."
        )

    # Generate unique access code for this store
    access_code = await generate_access_code()

    # Use provided password or WhatsApp number as default
    password = data.password if data.password else data.whatsapp_number
    hashed_password = get_password_hash(password)

    # Format whatsapp number
    whatsapp = data.whatsapp_number.strip()
    whatsapp = ''.join(filter(str.isdigit, whatsapp))
    if whatsapp.startswith('0'):
        whatsapp = '62' + whatsapp[1:]
    elif not whatsapp.startswith('62'):
        whatsapp = '62' + whatsapp

    # Note: the legacy 14-day-trial / 5%-fee billing_status fields are no longer set here.
    # Pricing is now token/quota-based (see set_preferred_plan/credit_quota below) — the owner's
    # quota starts at 0 and is credited once a real top-up is paid and verified.
    user_data = {
        "email": data.email.lower(),
        "full_name": data.full_name,
        "whatsapp_number": whatsapp,
        "role": "owner",
        "is_active": True,
        "email_verified": False,  # Must verify email first
        "hashed_password": hashed_password,
        "owner_id": None,  # Owner has no owner_id
    }

    user = await db.create_user(user_data)
    user_id = user['user_id']

    # Generate email verification token
    verification_token = secrets.token_urlsafe(32)
    expires_at = datetime.utcnow() + timedelta(hours=24)
    
    await db.db["email_verifications"].insert_one({
        "user_id": user_id,
        "email": data.email.lower(),
        "token": verification_token,
        "expires_at": expires_at,
        "verified": False,
        "created_at": datetime.utcnow()
    })
    
    # Send verification email
    await send_email_verification(data.email, verification_token, data.full_name)

    # Create coffee shop store with access code
    store_data = {
        "name": data.coffee_shop_name,
        "address": "-",  # Can be updated later by owner
        "phone_number": data.whatsapp_number,
        "category": data.store_category or "other",  # Store category
        "owner_id": user_id,
        "is_active": True,
        "access_code": access_code  # Unique code for cashiers
    }

    store = await db.create_store(store_data)
    store_id = store['store_id']

    # Create default base point rule (1 point per Rp 10.000)
    default_rule = {
        "name": "Default Rule",
        "rule_type": "fixed",
        "min_transaction_amount": 10000,  # Rp 10.000
        "points_awarded": 1,  # 1 point per Rp 10.000
        "is_active": True,
        "is_base_rule": True,  # Cannot be deleted
        "priority": 0,  # Lowest priority (base rule)
        "store_id": store_id,
        "owner_id": user_id
    }
    await db.create_point_rule(default_rule)

    # Record the quota plan the owner selected during the survey/registration flow.
    # This is only a preference — quota_balance starts at 0 and is credited once a real
    # top-up is paid and verified (see POST /quota/owner/topup).
    if data.selected_plan_id:
        await db.set_preferred_plan(user_id, data.selected_plan_id.value)

    # Link the pre-registration survey response to this new owner account, if one was submitted
    # earlier in the flow (POST /survey returns an id the frontend carries into this call).
    if data.survey_response_id:
        await db.update("survey_responses", data.survey_response_id, {
            "owner_id": user_id,
            "store_id": store_id
        })

    # If the owner picked a paid plan (Enterprise is a custom quote, price 0 — no gate needed),
    # login stays blocked until an admin verifies the uploaded bank-transfer proof. See
    # POST /registration/owner/{user_id}/payment-proof and the admin pending-payments endpoints.
    plan = PRICING_PLANS_BY_ID.get(data.selected_plan_id.value) if data.selected_plan_id else None
    requires_payment = bool(plan and plan["price"] > 0)

    if requires_payment:
        await db.db["users"].update_one({"user_id": user_id}, {"$set": {"payment_verified": False}})
        await db.create_registration_payment(owner_id=user_id, store_id=store_id, plan=plan)
        return OwnerRegistrationResponse(
            user_id=user_id,
            store_id=store_id,
            access_code=access_code,
            payment_verification_required=True,
        )

    # No paid plan selected — instant access, same as before.
    access_token = create_access_token(user_id)
    return OwnerRegistrationResponse(
        user_id=user_id,
        store_id=store_id,
        access_code=access_code,
        payment_verification_required=False,
        access_token=access_token,
        token_type="bearer"
    )


@router.post("/owner/{user_id}/payment-proof", response_model=RegistrationPaymentResponse)
async def upload_registration_payment_proof(user_id: str, data: RegistrationPaymentProofUpload):
    """
    Owner uploads bank-transfer proof for their registration payment.
    No auth required: the account can't log in yet at this point (payment_verified is
    still False), so this is looked up by the user_id returned from POST /registration/owner.
    Safe to expose publicly — it only accepts a file for an existing pending payment record
    and reveals no other account data.
    """
    payment = await db.get_registration_payment_by_owner(user_id)
    if not payment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Payment record not found")
    if payment["status"] not in ("pending",):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Payment is already '{payment['status']}'")

    updated = await db.upload_registration_payment_proof(payment["id"], data.file_name, data.file_url)
    return RegistrationPaymentResponse(**updated)


@router.get("/admin/pending-payments", response_model=List[RegistrationPaymentResponse])
async def admin_get_pending_payments(
    status_filter: str = Query("paid", alias="status", description="Filter by status, defaults to 'paid' (proof uploaded, awaiting verification)"),
    current_user: dict = Depends(require_role(["admin"]))
):
    """Admin queue of registration payments awaiting verification (proof uploaded but not yet verified)."""
    payments = await db.get_registration_payments(status=status_filter)
    return [RegistrationPaymentResponse(**p) for p in payments]


@router.post("/admin/pending-payments/{payment_id}/verify", response_model=RegistrationPaymentResponse)
async def admin_verify_registration_payment(
    payment_id: str,
    current_user: dict = Depends(require_role(["admin"]))
):
    """Admin verifies a registration payment: unlocks the owner's login and credits their quota."""
    payment = await db.get_registration_payment(payment_id)
    if not payment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Payment not found")
    if payment["status"] == "verified":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Payment already verified")
    if not payment.get("payment_proof"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No payment proof uploaded yet")

    updated = await db.verify_registration_payment(payment_id, admin_id=current_user["user_id"])
    return RegistrationPaymentResponse(**updated)


@router.post("/admin/pending-payments/{payment_id}/reject", response_model=RegistrationPaymentResponse)
async def admin_reject_registration_payment(
    payment_id: str,
    reason: str = Query(..., description="Reason shown to the owner"),
    current_user: dict = Depends(require_role(["admin"]))
):
    """Admin rejects a registration payment (e.g. invalid proof); owner stays unable to log in."""
    payment = await db.get_registration_payment(payment_id)
    if not payment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Payment not found")

    updated = await db.reject_registration_payment(payment_id, admin_id=current_user["user_id"], reason=reason)
    return RegistrationPaymentResponse(**updated)


@router.post("/cashier", response_model=CashierRegistrationResponse, status_code=status.HTTP_201_CREATED)
async def register_cashier(data: CashierRegistration):
    """
    Register a new cashier
    - Requires access code from owner
    - Coffee shop name must match
    - Instant access to dashboard
    """

    # Find store by access code
    store = await db.get_store_by_access_code(data.access_code)

    if not store:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Kode akses tidak valid. Minta kode akses dari owner toko Anda."
        )

    # Verify store name matches
    if store["name"].lower().strip() != data.coffee_shop_name.lower().strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Nama toko tidak cocok. Nama yang terdaftar: '{store['name']}'"
        )

    # Get owner information
    owner = await db.get_user_by_id(store["owner_id"])
    if not owner:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Owner tidak ditemukan"
        )

    # Generate email for cashier (using their name + store)
    # Format: firstname.storename@giftupoint.com
    first_name = data.full_name.split()[0].lower()
    store_name_slug = store["name"].lower().replace(" ", "")[:10]
    cashier_email = f"{first_name}.{store_name_slug}@giftupoint.com"

    # Check if cashier email already exists
    existing_cashier = await db.get_user_by_email(cashier_email)
    if existing_cashier:
        # Add random number to make it unique
        random_num = random.randint(100, 999)
        cashier_email = f"{first_name}.{store_name_slug}{random_num}@giftupoint.com"

    # Generate default password
    default_password = generate_default_password()
    hashed_password = get_password_hash(default_password)

    # Create cashier user
    user_data = {
        "email": cashier_email,
        "full_name": data.full_name,
        "whatsapp_number": None,
        "role": "cashier",
        "is_active": True,
        "hashed_password": hashed_password,
        "owner_id": store["owner_id"],
        "store_id": store["store_id"]
    }

    user = await db.create_user(user_data)
    user_id = user['user_id']

    # Generate access token for instant login
    access_token = create_access_token(user_id)

    return CashierRegistrationResponse(
        user_id=user_id,
        store_id=store["store_id"],
        owner_id=store["owner_id"],
        access_token=access_token,
        token_type="bearer"
    )


@router.post("/login-cashier")
async def login_cashier_by_token(access_code: str):
    """
    Login as cashier using store access code
    - Used by existing cashiers to login with just the access code
    - Returns access token and user info
    """
    # Find store by access code
    store = await db.get_store_by_access_code(access_code)
    
    if not store:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Kode akses tidak valid. Minta kode akses dari owner coffee shop Anda."
        )
    
    # Check if store is suspended
    if store.get("is_suspended", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="ACCOUNT_SUSPENDED"
        )
    
    # Find a cashier associated with this store
    # Query users with role=cashier and store_id matching
    # Note: db.query expects list of tuples like [("field", "==", value)]
    cashiers = await db.query("users", [
        ("store_id", "==", store["store_id"]),
        ("role", "==", "cashier")
    ])
    
    if not cashiers:
        # No cashier found - auto-create a default cashier for this store
        
        # Get owner info
        owner = await db.get_user_by_id(store["owner_id"])
        owner_name = owner.get("full_name", "Owner") if owner else "Owner"
        
        # Generate email for default cashier
        store_name_slug = store["name"].lower().replace(" ", "")[:10]
        cashier_email = f"kasir.{store_name_slug}@giftupoint.com"
        
        # Check if this email already exists, add random number if so
        existing = await db.get_user_by_email(cashier_email)
        if existing:
            random_num = random.randint(100, 999)
            cashier_email = f"kasir.{store_name_slug}{random_num}@giftupoint.com"
        
        # Generate default password
        default_password = ''.join(random.choices(string.ascii_letters + string.digits, k=8))
        hashed_password = get_password_hash(default_password)
        
        # Create default cashier user
        user_data = {
            "email": cashier_email,
            "full_name": f"Kasir {store['name']}",
            "whatsapp_number": None,
            "role": "cashier",
            "is_active": True,
            "hashed_password": hashed_password,
            "owner_id": store["owner_id"],
            "store_id": store["store_id"]
        }
        
        cashier = await db.create_user(user_data)
    else:
        # Use the first active and non-suspended cashier found
        cashier = None
        for c in cashiers:
            if c.get("is_active", True) and not c.get("is_suspended", False):
                cashier = c
                break
        
        if not cashier:
            # Check if there are suspended cashiers
            suspended = any(c.get("is_suspended", False) for c in cashiers)
            if suspended:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="ACCOUNT_SUSPENDED"
                )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Akun kasir tidak aktif. Hubungi owner."
            )
    
    # Generate access token - use user_id, not id
    cashier_user_id = cashier.get("user_id") or cashier.get("id")
    access_token = create_access_token(cashier_user_id)
    
    # Return login response with user info
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": cashier_user_id,
            "user_id": cashier_user_id,
            "email": cashier.get("email"),
            "full_name": cashier.get("full_name"),
            "role": "cashier",
            "store_id": store["store_id"],
            "owner_id": store["owner_id"],
            "store_name": store.get("name")
        },
        "access_code": access_code
    }


@router.post("/admin", response_model=AdminLoginResponse)
async def admin_login(data: AdminLogin):
    """
    Admin GiftuPoint login
    - Founder, Co-Founder, or whitelisted staff only
    - Requires admin access code
    - Full access to all system features
    """

    # Verify email is in admin whitelist
    if data.email not in ADMIN_WHITELIST:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Email tidak terdaftar sebagai Admin GiftuPoint"
        )

    # Verify admin access code
    if data.access_code != ADMIN_ACCESS_CODE:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Kode akses admin salah"
        )

    # Check if admin user already exists
    admin_user = await db.get_user_by_email(data.email)

    if not admin_user:
        # Create admin user on first login
        user_data = {
            "email": data.email.lower(),
            "full_name": "Admin GiftuPoint",
            "whatsapp_number": None,
            "role": "admin",
            "is_active": True,
            "hashed_password": get_password_hash(data.access_code),
            "owner_id": None
        }
        admin_user = await db.create_user(user_data)

    # Verify role is admin
    if admin_user.get("role") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User bukan Admin GiftuPoint"
        )

    # Generate access token
    access_token = create_access_token(admin_user["user_id"])

    return AdminLoginResponse(
        user_id=admin_user["user_id"],
        role=UserRole.ADMIN,
        full_name=admin_user["full_name"],
        access_token=access_token,
        token_type="bearer"
    )


@router.get("/verify-email", response_model=MessageResponse)
async def verify_email(token: str):
    """
    Verify email address using token from email link
    """
    # Find valid verification token
    verification = await db.db["email_verifications"].find_one({
        "token": token,
        "verified": False,
        "expires_at": {"$gt": datetime.utcnow()}
    })
    
    if not verification:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Link verifikasi tidak valid atau sudah kadaluarsa"
        )
    
    # Update user as verified
    await db.update_user(verification["user_id"], {
        "email_verified": True,
        "updated_at": datetime.utcnow()
    })
    
    # Mark token as used
    await db.db["email_verifications"].update_one(
        {"_id": verification["_id"]},
        {"$set": {"verified": True, "verified_at": datetime.utcnow()}}
    )
    
    return MessageResponse(
        message="Email berhasil diverifikasi! Silakan login.",
        success=True
    )


@router.post("/resend-verification", response_model=MessageResponse)
async def resend_verification(request: ResendVerificationRequest):
    """
    Resend email verification link
    """
    user = await db.get_user_by_email(request.email)
    
    if not user:
        # Don't reveal if email exists
        return MessageResponse(
            message="Jika email terdaftar, link verifikasi akan dikirim.",
            success=True
        )
    
    if user.get("email_verified", False):
        return MessageResponse(
            message="Email sudah terverifikasi. Silakan login.",
            success=True
        )
    
    # Generate new verification token
    verification_token = secrets.token_urlsafe(32)
    expires_at = datetime.utcnow() + timedelta(hours=24)
    
    # Invalidate old tokens
    await db.db["email_verifications"].update_many(
        {"user_id": user["user_id"], "verified": False},
        {"$set": {"verified": True, "invalidated": True}}
    )
    
    # Create new token
    await db.db["email_verifications"].insert_one({
        "user_id": user["user_id"],
        "email": request.email.lower(),
        "token": verification_token,
        "expires_at": expires_at,
        "verified": False,
        "created_at": datetime.utcnow()
    })
    
    # Send verification email
    await send_email_verification(request.email, verification_token, user.get("full_name", ""))
    
    return MessageResponse(
        message="Link verifikasi baru telah dikirim ke email Anda.",
        success=True
    )
