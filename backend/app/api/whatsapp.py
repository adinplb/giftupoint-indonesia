"""
WhatsApp Broadcast API
Handles sending WhatsApp notifications to customers

Endpoints (UTILITY messages only):
1. POST /broadcast-rewards - Send rewards catalog to all store customers
2. POST /send-multi-merchant - Send multi-merchant info to specific customer
3. POST /send-deactivation - Send deactivation notice to specific customer
"""

from fastapi import APIRouter, HTTPException, Depends, status
from pydantic import BaseModel
from typing import List
from ..core.security import get_current_user
from ..services.mongodb import db
from ..services.whatsapp_service import whatsapp_service
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/whatsapp", tags=["WhatsApp"])


class BroadcastRewardsRequest(BaseModel):
    store_id: str
    business_name: str


class SendMultiMerchantRequest(BaseModel):
    customer_phone: str
    customer_name: str


class SendDeactivationRequest(BaseModel):
    customer_phone: str
    customer_name: str
    business_name: str


class BroadcastPointRuleRequest(BaseModel):
    store_id: str
    business_name: str
    rule_description: str
    multiplier: float
    start_date: str
    end_date: str


@router.post("/broadcast-point-rule", status_code=status.HTTP_200_OK)
async def broadcast_point_rule(
    request: BroadcastPointRuleRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Broadcast new point rule to all customers of a store (UTILITY message)
    
    This sends a WhatsApp message informing customers about a new point rule
    (e.g., double points promotion).
    """
    
    # Verify access
    if current_user["role"] == "owner":
        store = await db.get("stores", request.store_id)
        if not store or store.get("owner_id") != current_user["user_id"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )
    elif current_user["role"] == "cashier":
        user = await db.get("users", current_user["user_id"])
        if not user or user.get("store_id") != request.store_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )
    
    # Get all customers for this store
    store_customers = await db.get_customers_by_store(request.store_id)
    
    if not store_customers:
        return {
            "message": "No customers found for this store",
            "success_count": 0,
            "total_count": 0
        }
    
    # Send WhatsApp messages
    success_count = 0
    failed_customers = []
    
    # Prepare the message
    multiplier_text = f"{int(request.multiplier)}x" if request.multiplier > 1 else "normal"
    message = f"""🎉 *Promo Poin Spesial!*

Halo dari *{request.business_name}*!

📣 *{request.rule_description}*

✨ Poin: *{multiplier_text}* lipat
📅 Periode: {request.start_date} - {request.end_date}

Yuk belanja dan kumpulkan poin lebih banyak! 🛍️

_Pesan ini dikirim otomatis oleh GiftuPoint_"""
    
    for customer in store_customers:
        phone = customer.get("phone") or customer.get("whatsapp_number")
        if not phone:
            continue
            
        try:
            result = await whatsapp_service.send_text_message(
                to=phone,
                message=message
            )
            
            if result:
                success_count += 1
            else:
                failed_customers.append(customer.get("name", "Unknown"))
                
        except Exception as e:
            logger.error(f"Failed to send point rule to {customer.get('name', 'Unknown')}: {str(e)}")
            failed_customers.append(customer.get("name", "Unknown"))
    
    return {
        "message": f"Point rule broadcast sent to {success_count}/{len(store_customers)} customers",
        "success_count": success_count,
        "total_count": len(store_customers),
        "failed_customers": failed_customers if failed_customers else []
    }


@router.post("/broadcast-rewards", status_code=status.HTTP_200_OK)
async def broadcast_rewards_catalog(
    request: BroadcastRewardsRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Broadcast rewards catalog to all customers of a store (UTILITY message)

    This sends a WhatsApp message with the current rewards catalog
    to all registered customers of the specified store.
    """

    # Verify access
    if current_user["role"] == "owner":
        store = await db.get("stores", request.store_id)
        if not store or store.get("owner_id") != current_user["user_id"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )
    elif current_user["role"] == "cashier":
        user = await db.get("users", current_user["user_id"])
        if not user or user.get("store_id") != request.store_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )

    # Get all customers for this store
    all_customers = await db.query("customers", {})
    store_customers = []

    for customer in all_customers:
        # Check if customer has membership with this store
        for membership in customer.get("memberships", []):
            if membership.get("store_id") == request.store_id:
                store_customers.append({
                    "customer": customer,
                    "membership": membership
                })
                break

    if not store_customers:
        return {
            "message": "No customers found for this store",
            "success_count": 0,
            "total_count": 0
        }

    # Get all active rewards for this store
    all_rewards = await db.query("rewards", {})
    store_rewards = [
        {
            "name": r["name"],
            "points_required": r["points_required"],
            "description": r.get("description", "")
        }
        for r in all_rewards
        if r.get("store_id") == request.store_id and r.get("is_active", True)
    ]

    # Send WhatsApp messages
    success_count = 0
    failed_customers = []

    for item in store_customers:
        customer = item["customer"]
        membership = item["membership"]

        try:
            result = whatsapp_service.send_rewards_catalog(
                customer_phone=customer["whatsapp_number"],
                customer_name=customer["full_name"],
                business_name=request.business_name,
                rewards=store_rewards,
                customer_points=membership.get("total_points", 0)
            )

            if result:
                success_count += 1
            else:
                failed_customers.append(customer["full_name"])

        except Exception as e:
            logger.error(f"Failed to send rewards to {customer['full_name']}: {str(e)}")
            failed_customers.append(customer["full_name"])

    return {
        "message": f"Rewards catalog sent to {success_count}/{len(store_customers)} customers",
        "success_count": success_count,
        "total_count": len(store_customers),
        "failed_customers": failed_customers if failed_customers else []
    }


@router.post("/send-multi-merchant", status_code=status.HTTP_200_OK)
async def send_multi_merchant_info(
    request: SendMultiMerchantRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Send multi-merchant information using WhatsApp Interactive List (UTILITY message)

    This shows the customer all their loyalty cards across different merchants,
    similar to a digital wallet view.
    """

    # Get customer by phone number
    all_customers = await db.query("customers", {})
    customer = None

    for c in all_customers:
        if c.get("whatsapp_number") == request.customer_phone:
            customer = c
            break

    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )

    # Get all merchant cards for this customer
    merchant_cards = []

    for membership in customer.get("memberships", []):
        store_id = membership.get("store_id")
        store = await db.get("stores", store_id)

        if not store:
            continue

        # Count active rewards for this store
        all_rewards = await db.query("rewards", {})
        rewards_count = len([
            r for r in all_rewards
            if r.get("store_id") == store_id and r.get("is_active", True)
        ])

        merchant_cards.append({
            "business_name": store.get("name", "Unknown Store"),
            "points": membership.get("total_points", 0),
            "rewards_count": rewards_count,
            "tier": membership.get("tier", "BRONZE")
        })

    if not merchant_cards:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No merchant memberships found for this customer"
        )

    # Send multi-merchant info (WhatsApp Interactive List)
    try:
        result = whatsapp_service.send_multi_merchant_info(
            customer_phone=request.customer_phone,
            customer_name=request.customer_name,
            merchant_cards=merchant_cards
        )

        if result:
            return {
                "message": f"Multi-merchant info sent to {request.customer_name}",
                "success": True,
                "total_merchants": len(merchant_cards)
            }
        else:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to send WhatsApp message"
            )

    except Exception as e:
        logger.error(f"Failed to send multi-merchant info: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to send multi-merchant info: {str(e)}"
        )


@router.post("/send-deactivation", status_code=status.HTTP_200_OK)
async def send_deactivation_notice(
    request: SendDeactivationRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Send membership deactivation notice to customer (UTILITY message)

    This informs the customer about the deactivation procedure and consequences.
    """

    # Only owner or cashier can send deactivation notice
    if current_user["role"] not in ["owner", "cashier"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )

    try:
        result = whatsapp_service.send_deactivation_notice(
            customer_phone=request.customer_phone,
            customer_name=request.customer_name,
            business_name=request.business_name
        )

        if result:
            return {
                "message": f"Deactivation notice sent to {request.customer_name}",
                "success": True
            }
        else:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to send WhatsApp message"
            )

    except Exception as e:
        logger.error(f"Failed to send deactivation notice: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to send deactivation notice: {str(e)}"
        )
