from fastapi import APIRouter, HTTPException, status, Depends, Query
from typing import List, Optional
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
from ..services.whatsapp_service import whatsapp_service

router = APIRouter(prefix="/customers", tags=["Customers"])


@router.get("/debug/all")
async def debug_all_customers(current_user: dict = Depends(get_current_user)):
    """DEBUG: Get ALL customers in database (for debugging only)"""
    cursor = db.db.customers.find({})
    all_customers = await cursor.to_list(length=100)
    
    # Get stores for current user
    if current_user["role"] == "owner":
        stores = await db.get_stores_by_owner(current_user["user_id"])
    else:
        user = await db.get("users", current_user["user_id"])
        store = await db.get("stores", user.get("store_id")) if user else None
        stores = [store] if store else []
    
    return {
        "current_user_id": current_user["user_id"],
        "current_user_role": current_user["role"],
        "stores_count": len(stores),
        "stores": [{
            "id": s.get("id"),
            "store_id": s.get("store_id"),
            "name": s.get("name"),
            "owner_id": s.get("owner_id")
        } for s in stores],
        "total_customers_in_db": len(all_customers),
        "customers": [{
            "id": c.get("id") or c.get("customer_id"),
            "customer_id": c.get("customer_id"),
            "full_name": c.get("full_name"),
            "whatsapp_number": c.get("whatsapp_number"),
            "store_id": c.get("store_id"),
            "owner_id": c.get("owner_id"),
            "memberships": c.get("memberships", [])
        } for c in all_customers]
    }


@router.post("", response_model=CustomerResponse, status_code=status.HTTP_201_CREATED)
async def create_customer(
    customer_data: CustomerCreate,
    current_user: dict = Depends(get_current_user)
):
    """
    Create a new customer (MULTI-CARD FEATURE)
    Only cashiers can create customers. Owners have read-only access.

    Flow:
    1. If customer exists → Add new membership to existing customer
    2. If customer new → Create customer with first membership

    This enables ONE customer to have loyalty cards from MULTIPLE merchants!
    """
    
    print(f"📝 Create customer request from user: {current_user.get('user_id')}, role: {current_user.get('role')}")
    print(f"   User store_id from token: {current_user.get('store_id')}")
    print(f"   Request store_id: {customer_data.store_id}")
    
    # Only cashiers can create customers - owners are read-only
    if current_user.get("role") == "owner":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Owners cannot create customers. Only cashiers can register new customers."
        )

    # Verify store access
    store = await db.get("stores", customer_data.store_id)
    if not store:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Store not found"
        )

    owner_id = store["owner_id"]

    # Check cashier has access to this store
    # First try from current_user (from token), then from database
    cashier_store_id = current_user.get("store_id")
    if not cashier_store_id:
        user = await db.get("users", current_user["user_id"])
        cashier_store_id = user.get("store_id") if user else None
        print(f"   Fetched store_id from DB: {cashier_store_id}")
    
    if not cashier_store_id or cashier_store_id != customer_data.store_id:
        print(f"❌ Access denied: cashier_store_id={cashier_store_id}, request_store_id={customer_data.store_id}")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Access denied. Your store: {cashier_store_id}, requested: {customer_data.store_id}"
        )

    # MULTI-CARD: Create customer or add new membership
    try:
        initial_points = customer_data.initial_points or 0
        print(f"📝 Creating customer: phone={customer_data.whatsapp_number}, store={customer_data.store_id}, initial_points={initial_points}")
        customer_id, is_new_customer = await db.create_or_add_membership(
            whatsapp_number=customer_data.whatsapp_number,
            full_name=customer_data.full_name,
            store_id=customer_data.store_id,
            owner_id=owner_id,
            email=customer_data.email,
            initial_points=initial_points
        )
        print(f"✅ Customer created/updated: {customer_id}, is_new={is_new_customer}, points={initial_points}")
    except ValueError as e:
        print(f"❌ Customer creation failed: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

    # Get updated customer data
    created_customer = await db.get("customers", customer_id)

    # Send welcome message via WhatsApp (only for new customers)
    if is_new_customer:
        try:
            # Calculate initial points (if any from first transaction)
            initial_points = 0
            membership = next(
                (m for m in created_customer.get("memberships", []) if m["store_id"] == customer_data.store_id),
                None
            )
            if membership:
                initial_points = membership.get("total_points", 0)

            whatsapp_service.send_welcome_message(
                customer_phone=created_customer["whatsapp_number"],
                customer_name=created_customer["full_name"],
                business_name=store["name"],
                initial_points=initial_points
            )
        except Exception as e:
            # Log error but don't fail customer creation
            print(f"Failed to send welcome message: {str(e)}")
    else:
        # Existing customer - send notification about new card
        try:
            merchant_name = store["name"]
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
        store = await db.get("stores", store_id)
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
            user = await db.get("users", current_user["user_id"])
            if not user or user.get("store_id") != store_id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Access denied"
                )

        customers = await db.get_customers_by_store(store_id, limit=limit, skip=offset)
    else:
        # Owner can get all customers from all their stores
        if current_user["role"] != "owner":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only owners can view all customers"
            )

        # Get all customers from all owner's stores
        stores = await db.get_stores_by_owner(current_user["user_id"])
        print(f"📊 Owner {current_user['user_id']} has {len(stores)} stores")
        print(f"📊 Store data: {[{k: s.get(k) for k in ['id', 'store_id', 'name', 'owner_id']} for s in stores]}")
        
        all_customers = []
        seen_ids = set()

        for store in stores:
            store_id = store.get("id") or store.get("store_id")
            print(f"📍 Fetching customers for store_id: {store_id}")
            store_customers = await db.get_customers_by_store(store_id, limit=500)
            print(f"   Found {len(store_customers)} customers")
            if store_customers:
                print(f"   Customer IDs: {[c.get('id') or c.get('customer_id') for c in store_customers]}")
            
            for c in store_customers:
                cust_id = c.get("id") or c.get("customer_id")
                if cust_id and cust_id not in seen_ids:
                    seen_ids.add(cust_id)
                    all_customers.append(c)

        # Apply pagination
        customers = all_customers[offset:offset + limit]
        print(f"✅ Returning {len(customers)} customers (offset={offset}, limit={limit})")

    return [CustomerResponse(**customer) for customer in customers]


@router.get("/{customer_id}", response_model=CustomerResponse)
async def get_customer(
    customer_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get customer by ID"""

    customer = await db.get("customers", customer_id)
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

    customer = await db.get("customers", customer_id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )

    # Update customer
    update_dict = customer_data.model_dump(exclude_unset=True)
    await db.update("customers", customer_id, update_dict)

    updated_customer = await db.get("customers", customer_id)
    return CustomerResponse(**updated_customer)


@router.get("/{customer_id}/points-breakdown", response_model=List[CustomerPointsPerStore])
async def get_customer_points_breakdown(
    customer_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get customer points breakdown per store"""

    customer = await db.get("customers", customer_id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )

    points_breakdown = await db.get_customer_points_per_store(customer_id)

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

    customer = await db.get("customers", customer_id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )

    # Deactivate customer
    await db.update("customers", customer_id, {"is_active": False})

    updated_customer = await db.get("customers", customer_id)
    return CustomerResponse(**updated_customer)


@router.delete("/{customer_id}", status_code=status.HTTP_200_OK)
async def delete_customer(
    customer_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Permanently delete a customer
    Only cashiers can delete customers (owners are read-only)
    """
    
    # Only cashiers can delete customers
    if current_user.get("role") == "owner":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Owners cannot delete customers. Only cashiers can remove customers."
        )

    customer = await db.get("customers", customer_id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )

    # Verify cashier has access to this customer's store
    cashier_store_id = current_user.get("store_id")
    if not cashier_store_id:
        user = await db.get("users", current_user["user_id"])
        cashier_store_id = user.get("store_id") if user else None
    
    # Check if customer has membership at cashier's store
    customer_store_ids = [m.get("store_id") for m in customer.get("memberships", [])]
    if not customer_store_ids:
        customer_store_ids = [customer.get("store_id")]
    
    if cashier_store_id not in customer_store_ids:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Customer is not registered at your store."
        )

    # Update transactions to set customer_name to null (keep transaction history)
    await db.db.transactions.update_many(
        {"customer_id": customer_id},
        {"$set": {"customer_name": None, "customer_whatsapp": None}}
    )

    # Delete the customer
    deleted = await db.delete("customers", customer_id)
    
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete customer"
        )

    return {"message": f"Customer {customer.get('full_name')} has been permanently deleted"}


@router.post("/{customer_id}/reactivate", response_model=CustomerResponse)
async def reactivate_customer(
    customer_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Reactivate a deactivated customer
    Available to both Owner and Cashier
    """

    customer = await db.get("customers", customer_id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )

    # Reactivate customer
    await db.update("customers", customer_id, {"is_active": True})

    updated_customer = await db.get("customers", customer_id)
    return CustomerResponse(**updated_customer)


@router.get("/search/by-whatsapp")
async def search_customer_by_whatsapp(
    whatsapp_number: str = Query(...),
    current_user: dict = Depends(get_current_user)
):
    """Search customer by WhatsApp number"""

    customer = await db.get_customer_by_whatsapp(whatsapp_number)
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
    customer = await db.get("customers", customer_id)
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
    customer = await db.get("customers", customer_id)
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
    customer = await db.get_customer_by_whatsapp(whatsapp_number)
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
