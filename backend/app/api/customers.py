from fastapi import APIRouter, HTTPException, status, Depends, Query
from typing import List, Optional
import logging
from ..models.schemas import (
    CustomerCreate,
    CustomerUpdate,
    CustomerResponse,
    CustomerPointsPerStore,
    CustomerCardsResponse,
    MerchantMembership
)
from ..core.security import get_current_user
from ..services.mongodb import db
from ..services.whatsapp import whatsapp_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/customers", tags=["Customers"])


@router.post("", response_model=CustomerResponse, status_code=status.HTTP_201_CREATED)
async def create_customer(
    customer_data: CustomerCreate,
    current_user: dict = Depends(get_current_user)
):
    """
    Create a new customer (MULTI-CARD FEATURE)

    Flow:
    1. If customer exists → Add new membership to existing customer
    2. If customer new → Create customer with first membership

    This enables ONE customer to have loyalty cards from MULTIPLE merchants!
    """

    # Verify store access
    store = db.get("stores", customer_data.store_id)
    if not store:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Store not found"
        )

    owner_id = store["owner_id"]

    # Check access permissions
    if current_user["role"] == "owner":
        if owner_id != current_user["user_id"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )
    else:
        user = db.get("users", current_user["user_id"])
        if not user or user.get("store_id") != customer_data.store_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )

    # MULTI-CARD: Create customer or add new membership
    customer_id, is_new_customer = db.create_or_add_membership(
        whatsapp_number=customer_data.whatsapp_number,
        full_name=customer_data.full_name,
        store_id=customer_data.store_id,
        owner_id=owner_id,
        email=customer_data.email
    )

    # If initial_points provided, create a welcome bonus transaction
    initial_points = customer_data.initial_points or 0
    if initial_points > 0:
        transaction_dict = {
            "customer_id": customer_id,
            "store_id": customer_data.store_id,
            "transaction_amount": 0,
            "points_earned": initial_points,
            "transaction_type": "earn",
            "description": customer_data.points_description or f"Welcome bonus from {store['name']}",
            "applied_rule_id": None,
            "created_by": current_user["user_id"]
        }
        db.create_transaction(transaction_dict)

    # Get updated customer data (with latest points)
    created_customer = db.get("customers", customer_id)

    # Determine tier based on points
    tier = "BRONZE"
    tier_emoji = "🥉"
    total_points = created_customer.get("total_points", initial_points)
    if total_points >= 1000:
        tier = "GOLD"
        tier_emoji = "🥇"
    elif total_points >= 500:
        tier = "SILVER"
        tier_emoji = "🥈"

    # Send welcome message via WhatsApp
    logger.info(f"🎯 Customer created: is_new={is_new_customer}, initial_points={initial_points}")
    
    if is_new_customer:
        try:
            if initial_points > 0:
                # Send welcome with points (combined message)
                logger.info(f"📤 Sending welcome with points to {created_customer['whatsapp_number']}")
                result = await whatsapp_service.send_welcome_with_points(
                    customer_whatsapp=created_customer["whatsapp_number"],
                    customer_name=created_customer["full_name"],
                    store_name=store["name"],
                    points_earned=initial_points,
                    tier=tier,
                    tier_emoji=tier_emoji
                )
                logger.info(f"📬 WhatsApp result: {result}")
            else:
                # Send regular welcome message
                logger.info(f"📤 Sending regular welcome to {created_customer['whatsapp_number']}")
                await whatsapp_service.send_welcome_message(
                    customer_whatsapp=created_customer["whatsapp_number"],
                    customer_name=created_customer["full_name"],
                    store_name=store["name"]
                )
        except Exception as e:
            # Log error but don't fail customer creation
            logger.error(f"❌ Failed to send welcome message: {str(e)}")
    else:
        # Existing customer - send notification about new card with points if any
        try:
            merchant_name = store["name"]
            if initial_points > 0:
                message = f"""🎉 Selamat!

Anda sekarang tergabung dengan program loyalitas *{merchant_name}*!

Sebagai hadiah selamat datang, *+{initial_points} Poin Reward* telah ditambahkan ke dompet {merchant_name} Anda.

💎 Total Poin: *{total_points}*

Ketik *KARTU* untuk melihat semua kartu loyalitas Anda.

_GiftuPoint - Your Loyalty Wallet_"""
            else:
                message = f"""🎉 Selamat!

Anda sekarang tergabung dengan program loyalitas *{merchant_name}*!

Mulai kumpulkan poin di {merchant_name} dan dapatkan reward menarik.

Ketik *KARTU* untuk melihat semua kartu loyalitas Anda.

_GiftuPoint - Your Loyalty Wallet_"""

            await whatsapp_service.send_message(
                to=created_customer["whatsapp_number"],
                message=message
            )
        except Exception as e:
            print(f"Failed to send new membership notification: {str(e)}")

    return CustomerResponse(**created_customer)


@router.get("", response_model=List[CustomerResponse])
async def get_customers(
    store_id: Optional[str] = Query(None),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    current_user: dict = Depends(get_current_user)
):
    """Get customers for a store or all stores (owner)"""

    if store_id:
        # Get customers for specific store
        store = db.get("stores", store_id)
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
            user = db.get("users", current_user["user_id"])
            if not user or user.get("store_id") != store_id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Access denied"
                )

        customers = db.get_customers_by_store(store_id, limit=limit, offset=offset)
    else:
        # Owner can get all customers from all their stores
        if current_user["role"] != "owner":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only owners can view all customers"
            )

        # Get all customers from all owner's stores
        stores = db.get_stores_by_owner(current_user["user_id"])
        all_customers = set()

        for store in stores:
            store_customers = db.get_customers_by_store(store["id"])
            all_customers.update([c["id"] for c in store_customers])

        customers = []
        for customer_id in list(all_customers)[offset:offset + limit]:
            customer = db.get("customers", customer_id)
            if customer:
                # Ensure all required fields exist with defaults for backward compatibility
                customer.setdefault("total_points", 0)
                customer.setdefault("tier", "bronze")
                customer.setdefault("total_visits", 0)
                customer.setdefault("total_spent", 0)
                customer.setdefault("last_visit", None)
                customer.setdefault("segment", "new")
                customer.setdefault("total_cards", len(customer.get("memberships", [])))
                customer.setdefault("memberships", [])
                customer.setdefault("created_at", None)
                customer.setdefault("updated_at", None)
                customers.append(customer)

    # Ensure all customers have required fields
    for customer in customers:
        customer.setdefault("total_points", 0)
        customer.setdefault("tier", "bronze")
        customer.setdefault("total_visits", 0)
        customer.setdefault("total_spent", 0)
        customer.setdefault("last_visit", None)
        customer.setdefault("segment", "new")
        customer.setdefault("total_cards", len(customer.get("memberships", [])))
        customer.setdefault("memberships", [])
        customer.setdefault("created_at", None)
        customer.setdefault("updated_at", None)

    return [CustomerResponse(**customer) for customer in customers]


@router.get("/{customer_id}", response_model=CustomerResponse)
async def get_customer(
    customer_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get customer by ID"""

    customer = db.get("customers", customer_id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )

    return CustomerResponse(**customer)


@router.put("/{customer_id}", response_model=CustomerResponse)
async def update_customer(
    customer_id: str,
    customer_data: CustomerUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update customer information"""

    customer = db.get("customers", customer_id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )

    # Update customer
    update_dict = customer_data.model_dump(exclude_unset=True)
    db.update("customers", customer_id, update_dict)

    updated_customer = db.get("customers", customer_id)
    return CustomerResponse(**updated_customer)


@router.get("/{customer_id}/points-breakdown", response_model=List[CustomerPointsPerStore])
async def get_customer_points_breakdown(
    customer_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get customer points breakdown per store"""

    customer = db.get("customers", customer_id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )

    points_breakdown = db.get_customer_points_per_store(customer_id)

    return [
        CustomerPointsPerStore(
            customer_id=customer_id,
            store_id=item["store_id"],
            store_name=item["store_name"],
            points=item["points"]
        )
        for item in points_breakdown
    ]


@router.post("/{customer_id}/deactivate", response_model=CustomerResponse)
async def deactivate_customer(
    customer_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Deactivate a customer (prevents them from earning or redeeming points)
    Available to both Owner and Cashier
    """

    customer = db.get("customers", customer_id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )

    # Deactivate customer
    db.update("customers", customer_id, {"is_active": False})

    updated_customer = db.get("customers", customer_id)
    return CustomerResponse(**updated_customer)


@router.post("/{customer_id}/reactivate", response_model=CustomerResponse)
async def reactivate_customer(
    customer_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Reactivate a deactivated customer
    Available to both Owner and Cashier
    """

    customer = db.get("customers", customer_id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )

    # Reactivate customer
    db.update("customers", customer_id, {"is_active": True})

    updated_customer = db.get("customers", customer_id)
    return CustomerResponse(**updated_customer)


@router.get("/search/by-whatsapp")
async def search_customer_by_whatsapp(
    whatsapp_number: str = Query(...),
    current_user: dict = Depends(get_current_user)
):
    """Search customer by WhatsApp number"""

    customer = db.get_customer_by_whatsapp(whatsapp_number)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )

    return CustomerResponse(**customer)


# ============= MULTI-CARD ENDPOINTS =============

@router.get("/{customer_id}/cards", response_model=CustomerCardsResponse)
async def get_customer_cards(
    customer_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Multi-Card Feature: Get all loyalty cards for a customer

    Returns all merchant memberships (loyalty cards) for this customer.
    Each membership represents a loyalty card from a different merchant.

    Use Case: Owner/Cashier can see all cards customer has
    """
    customer = db.get("customers", customer_id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )

    memberships = customer.get("memberships", [])

    return CustomerCardsResponse(
        whatsapp_number=customer["whatsapp_number"],
        customer_name=customer["full_name"],
        total_cards=len(memberships),
        memberships=[MerchantMembership(**m) for m in memberships]
    )


@router.post("/{customer_id}/send-cards-carousel")
async def send_cards_carousel_to_customer(
    customer_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Multi-Card Feature: Send loyalty cards carousel to customer via WhatsApp

    KILLER FEATURE: Sends swipeable carousel of all loyalty cards to customer's WhatsApp!

    Use Case:
    - Owner wants to remind customer about their loyalty cards
    - Customer requests to see their cards
    - Promotional purpose (show customer all their memberships)
    """
    customer = db.get("customers", customer_id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )

    memberships = customer.get("memberships", [])

    # Send carousel via WhatsApp
    try:
        result = await whatsapp_service.send_loyalty_cards_carousel(
            customer_whatsapp=customer["whatsapp_number"],
            customer_name=customer["full_name"],
            memberships=memberships
        )

        return {
            "success": result.get("success", False),
            "message": f"Loyalty cards carousel sent to {customer['whatsapp_number']}",
            "total_cards": len(memberships),
            "whatsapp_response": result
        }

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to send carousel: {str(e)}"
        )


@router.get("/whatsapp/{whatsapp_number}/cards", response_model=CustomerCardsResponse)
async def get_customer_cards_by_whatsapp(
    whatsapp_number: str
):
    """
    Multi-Card Feature: Get all loyalty cards by WhatsApp number (PUBLIC ENDPOINT)

    This is a PUBLIC endpoint for WhatsApp webhook integration.
    When customer sends "KARTU" or "CARDS", webhook calls this to get their cards.

    No authentication required - identified by WhatsApp number.
    """
    customer = db.get_customer_by_whatsapp(whatsapp_number)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No loyalty cards found for this WhatsApp number"
        )

    memberships = customer.get("memberships", [])

    return CustomerCardsResponse(
        whatsapp_number=customer["whatsapp_number"],
        customer_name=customer["full_name"],
        total_cards=len(memberships),
        memberships=[MerchantMembership(**m) for m in memberships]
    )
