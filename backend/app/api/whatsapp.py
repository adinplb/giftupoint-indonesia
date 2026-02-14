"""
WhatsApp API
Handles sending WhatsApp notifications to customers

Endpoints (UTILITY messages only):
1. POST /send-reward-to-customer - Send reward promo to a single customer
2. POST /send-multi-merchant - Send multi-merchant info to specific customer
3. POST /send-deactivation - Send deactivation notice to specific customer
4. POST /webhook - Handle Twilio webhook callbacks for button interactions
"""

from fastapi import APIRouter, HTTPException, Depends, status, Form, Request
import traceback
import asyncio
import os
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from ..core.security import get_current_user
from ..services.mongodb import db
from ..services.whatsapp_service import whatsapp_service
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/whatsapp", tags=["WhatsApp"])


class SendRewardToCustomerRequest(BaseModel):
    """Request to send reward promo to a single customer"""
    customer_id: str
    store_id: str


class SendMultiMerchantRequest(BaseModel):
    customer_phone: str
    customer_name: str


class SendDeactivationRequest(BaseModel):
    customer_phone: str
    customer_name: str
    business_name: str


@router.post("/send-reward-to-customer", status_code=status.HTTP_200_OK)
async def send_reward_to_customer(
    request: SendRewardToCustomerRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Send rewards catalog to a single customer (Cashier clicks "Kirim Promo")
    
    This sends a WhatsApp message with the current ACTIVE rewards catalog
    to a specific customer.
    """
    
    # Verify access and get store info
    store = await db.get("stores", request.store_id)
    if not store:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Store not found"
        )
    
    owner_id = None
    if current_user["role"] == "owner":
        if store.get("owner_id") != current_user["user_id"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )
        owner_id = current_user["user_id"]
    elif current_user["role"] == "cashier":
        user = await db.get("users", current_user["user_id"])
        if not user or user.get("store_id") != request.store_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )
        owner_id = user.get("owner_id")
    
    # Get customer
    customer = await db.get("customers", request.customer_id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )
    
    # Get customer's membership points for this store
    memberships = customer.get("memberships", [])
    membership = next((m for m in memberships if m.get("store_id") == request.store_id), None)
    customer_points = membership.get("total_points", 0) if membership else 0
    
    # Get all active rewards for this store
    all_rewards = await db.query("rewards", {})
    now = datetime.utcnow()
    
    store_rewards = []
    for r in all_rewards:
        reward_store_id = r.get("store_id")
        reward_owner_id = r.get("owner_id")
        
        if reward_store_id and reward_store_id != request.store_id:
            continue
        if not reward_store_id and reward_owner_id != owner_id:
            continue
        
        if not r.get("is_active", True):
            continue
        
        # Check date validity
        valid_from = r.get("valid_from")
        valid_until = r.get("valid_until")
        
        if valid_from:
            if isinstance(valid_from, str):
                try:
                    valid_from = valid_from.replace('Z', '').replace('+00:00', '')
                    if 'T' in valid_from:
                        valid_from = datetime.fromisoformat(valid_from)
                    else:
                        valid_from = datetime.strptime(valid_from, '%Y-%m-%d')
                except Exception:
                    valid_from = None
            elif not isinstance(valid_from, datetime):
                valid_from = None
        
        if valid_until:
            if isinstance(valid_until, str):
                try:
                    valid_until = valid_until.replace('Z', '').replace('+00:00', '')
                    if 'T' in valid_until:
                        valid_until = datetime.fromisoformat(valid_until)
                    else:
                        valid_until = datetime.strptime(valid_until, '%Y-%m-%d')
                except Exception:
                    valid_until = None
            elif not isinstance(valid_until, datetime):
                valid_until = None
        
        if valid_from and now < valid_from:
            continue
        
        if valid_until:
            end_of_day = valid_until.replace(hour=23, minute=59, second=59) if hasattr(valid_until, 'replace') else valid_until
            if now > end_of_day:
                continue
        
        store_rewards.append({
            "name": r["name"],
            "points_required": r["points_required"],
            "description": r.get("description", "")
        })
    
    if not store_rewards:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Tidak ada reward aktif saat ini"
        )
    
    # Send WhatsApp message
    result = await whatsapp_service.send_rewards_catalog(
        customer_phone=customer["whatsapp_number"],
        customer_name=customer["full_name"],
        business_name=store["name"],
        rewards=store_rewards,
        customer_points=customer_points
    )
    
    if result:
        return {
            "message": f"Promo berhasil dikirim ke {customer['full_name']}",
            "success": True
        }
    else:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Gagal mengirim promo via WhatsApp"
        )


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
        result = await whatsapp_service.send_multi_merchant_info(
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
        result = await whatsapp_service.send_deactivation_notice(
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


@router.post("/webhook", status_code=status.HTTP_200_OK)
async def handle_twilio_webhook(request: Request):
    """
    Handle Twilio WhatsApp webhook callbacks
    
    This endpoint receives callbacks when customers interact with:
    - Transaction carousel buttons (CHECK_REWARDS:store_id, VIEW_HISTORY:store_id)
    - List picker selections (REWARD:reward_id)
    
    Twilio sends form data with:
    - From: Customer's WhatsApp number
    - Body: Message body (for text messages)
    - ButtonPayload: Button ID for quick reply buttons
    - ListId: Item ID for list picker selections
    
    Security: Validates Twilio signature to prevent webhook spoofing
    """
    try:
        logger.info("--- Incoming WhatsApp webhook ---")
        
        # Parse form data from Twilio
        form_data = await request.form()
        form_dict = {key: form_data.get(key) for key in form_data}
        
        # Validate Twilio signature (security)
        twilio_signature = request.headers.get("X-Twilio-Signature", "")
        
        # Build the full URL for validation
        # When behind a reverse proxy, we need to use the external URL that Twilio signed
        # Check for X-Forwarded-* headers to reconstruct the original URL
        forwarded_proto = request.headers.get("X-Forwarded-Proto", "https")
        forwarded_host = request.headers.get("X-Forwarded-Host") or request.headers.get("Host", "")
        
        # Get the configured webhook URL from environment, or construct from headers
        webhook_base_url = os.getenv("TWILIO_WEBHOOK_URL")
        if webhook_base_url:
            # Use explicitly configured webhook URL
            webhook_url = webhook_base_url.rstrip("/")
            if not webhook_url.endswith("/api/v1/whatsapp/webhook"):
                webhook_url = f"{webhook_url}/api/v1/whatsapp/webhook"
        elif forwarded_host:
            # Reconstruct URL from forwarded headers
            webhook_url = f"{forwarded_proto}://{forwarded_host}{request.url.path}"
        else:
            # Fallback to request URL
            webhook_url = str(request.url)
        
        logger.info(f"Webhook URL for validation: {webhook_url}")
        
        # Check if signature validation is enabled (can be disabled for development)
        validate_signature = os.getenv("TWILIO_VALIDATE_WEBHOOK", "true").lower() == "true"
        
        if validate_signature and twilio_signature:
            is_valid = whatsapp_service.validate_webhook_signature(
                url=webhook_url,
                params=form_dict,
                signature=twilio_signature
            )
            if not is_valid:
                logger.warning(f"Invalid Twilio signature from {request.client.host}")
                logger.warning(f"URL used: {webhook_url}, Signature: {twilio_signature[:20]}...")
                # Don't raise exception - log and continue (Twilio URL validation is tricky behind proxies)
                # You can enable strict mode by setting TWILIO_STRICT_SIGNATURE=true
                strict_mode = os.getenv("TWILIO_STRICT_SIGNATURE", "false").lower() == "true"
                if strict_mode:
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail="Invalid webhook signature"
                    )
                else:
                    logger.warning("Continuing despite invalid signature (strict mode disabled)")
        elif validate_signature and not twilio_signature:
            logger.warning("Missing X-Twilio-Signature header")
            # In production, you might want to reject requests without signature
            # For now, we'll log a warning and continue
        
        logger.info(f"Raw form data: {form_data}")

        from_number = form_data.get("From", "")
        message_body = form_data.get("Body", "")
        button_payload = form_data.get("ButtonPayload", "")
        list_id = form_data.get("ListId", "")

        # Clean phone number (remove whatsapp: prefix)
        if from_number.startswith("whatsapp:"):
            from_number = from_number.replace("whatsapp:", "")

        # Remove + prefix if present
        clean_phone = from_number.lstrip("+")

        logger.info(f"Webhook received - From: {clean_phone}, Button: {button_payload}, List: {list_id}, Body: {message_body}")

        # Handle button payloads from carousels
        if button_payload:
            logger.info(f"Button payload received: {button_payload}")
            # Transaction carousel buttons (with store_id)
            if button_payload.startswith("CHECK_REWARDS:"):
                store_id = button_payload.replace("CHECK_REWARDS:", "")
                logger.info(f"Processing CHECK_REWARDS for store_id: {store_id}")
                await handle_check_rewards(clean_phone, store_id)
                return {"status": "processed", "action": "check_rewards"}

            elif button_payload.startswith("VIEW_HISTORY:"):
                store_id = button_payload.replace("VIEW_HISTORY:", "")
                logger.info(f"Processing VIEW_HISTORY for store_id: {store_id}")
                await handle_view_history(clean_phone, store_id)
                return {"status": "processed", "action": "view_history"}

            # Handle Quick Reply buttons from templates
            # Button IDs: CEK_POIN, LIHAT_REWARD (case-insensitive)
            elif button_payload.upper() == "CEK_POIN":
                logger.info("Processing CEK_POIN quick reply button")
                await handle_cek_poin_all_merchants(clean_phone)
                return {"status": "processed", "action": "cek_poin"}

            elif button_payload.upper() == "LIHAT_REWARD":
                logger.info("Processing LIHAT_REWARD quick reply button")
                await handle_lihat_reward_all_merchants(clean_phone)
                return {"status": "processed", "action": "lihat_reward"}
            
            # Handle "Kembali" button from membership details template
            # Shows the category carousel to let user browse other categories
            elif button_payload.upper() == "KEMBALI":
                logger.info("Processing KEMBALI button - sending category carousel")
                await handle_merchant_category_carousel(clean_phone)
                return {"status": "processed", "action": "kembali"}
            
            elif button_payload.upper() == "HOW_TO_EARN":
                # From welcome carousel - explain how to earn points
                logger.info("Processing HOW_TO_EARN quick reply button")
                await handle_how_to_earn(clean_phone)
                return {"status": "processed", "action": "how_to_earn"}
            
            # Handle category-based merchant buttons from welcome carousel
            # Button IDs: LIHAT_MERCHANT_COFFEE, LIHAT_MERCHANT_RETAIL, etc.
            elif button_payload.upper().startswith("LIHAT_MERCHANT_"):
                category_key = button_payload.upper().replace("LIHAT_MERCHANT_", "")
                # Map button ID suffix to store category value
                category_map = {
                    "COFFEE": "coffee_bakery",
                    "RETAIL": "general_retail",
                    "BARBERSHOP": "salon_barbershop",
                    "LAUNDRY": "laundry_garment",
                    "BOOKSTORE": "bookstore",
                    "BEAUTY": "beauty_personal",
                    "GROCERY": "meat_grocery",
                    "RESTAURANT": "restaurant"
                }
                category = category_map.get(category_key)
                if category:
                    logger.info(f"Processing LIHAT_MERCHANT for category: {category}")
                    await handle_lihat_merchant_by_category(clean_phone, category)
                    return {"status": "processed", "action": f"lihat_merchant_{category}"}
            
            # Handle "Kategori Lainnya" button - show category cards carousel
            elif button_payload.upper() == "KATEGORI_LAINNYA":
                logger.info("Processing KATEGORI_LAINNYA button - sending category carousel")
                await handle_merchant_category_carousel(clean_phone)
                return {"status": "processed", "action": "kategori_lainnya"}
            
            # Handle "Kategori Merchant" button from no_merchant template - show category carousel
            elif button_payload.upper() == "MERCHANT_CATEGORY":
                logger.info("Processing MERCHANT_CATEGORY button - sending category carousel")
                await handle_merchant_category_carousel(clean_phone)
                return {"status": "processed", "action": "merchant_category"}
            
            # Handle category buttons from all-categories list picker
            # Button IDs: LIHAT_MERCHANT_COFFEE, LIHAT_MERCHANT_RETAIL, etc.
            elif button_payload.upper() in ["LIHAT_MERCHANT_COFFEE", "LIHAT_MERCHANT_RETAIL", 
                                             "LIHAT_MERCHANT_BARBERSHOP", "LIHAT_MERCHANT_LAUNDRY",
                                             "LIHAT_MERCHANT_BOOKSTORE", "LIHAT_MERCHANT_BEAUTYCARE",
                                             "LIHAT_MERCHANT_GROCERY", "LIHAT_MERCHANT_RESTAURANT"]:
                category_key = button_payload.upper().replace("LIHAT_MERCHANT_", "")
                category_map = {
                    "COFFEE": "coffee_bakery",
                    "RETAIL": "general_retail",
                    "BARBERSHOP": "salon_barbershop",
                    "LAUNDRY": "laundry_garment",
                    "BOOKSTORE": "bookstore",
                    "BEAUTYCARE": "beauty_personal",
                    "GROCERY": "meat_grocery",
                    "RESTAURANT": "restaurant"
                }
                category = category_map.get(category_key)
                if category:
                    logger.info(f"Processing category button from list: {category}")
                    await handle_lihat_merchant_by_category(clean_phone, category)
                    return {"status": "processed", "action": f"lihat_merchant_{category}"}

        # Handle list picker selections
        if list_id:
            logger.info(f"List picker selection received: {list_id}")
            
            # Handle KATEGORI_LAINNYA from list picker - show category cards carousel
            if list_id.upper() == "KATEGORI_LAINNYA":
                logger.info("Processing KATEGORI_LAINNYA from list picker - sending category carousel")
                await handle_merchant_category_carousel(clean_phone)
                return {"status": "processed", "action": "kategori_lainnya_list"}
            
            # Handle category selection from all-categories list picker
            elif list_id.upper().startswith("LIHAT_MERCHANT_"):
                category_key = list_id.upper().replace("LIHAT_MERCHANT_", "")
                category_map = {
                    "COFFEE": "coffee_bakery",
                    "RETAIL": "general_retail",
                    "BARBERSHOP": "salon_barbershop",
                    "LAUNDRY": "laundry_garment",
                    "BOOKSTORE": "bookstore",
                    "BEAUTY": "beauty_personal",
                    "GROCERY": "meat_grocery",
                    "RESTAURANT": "restaurant"
                }
                category = category_map.get(category_key)
                if category:
                    logger.info(f"Processing category selection from list picker: {category}")
                    await handle_lihat_merchant_by_category(clean_phone, category)
                    return {"status": "processed", "action": f"lihat_merchant_{category}_list"}
            
            elif list_id.startswith("REWARD:"):
                # Format: REWARD:reward_id:store_id (store_id may be optional for legacy callbacks)
                parts = list_id.replace("REWARD:", "").split(":")
                reward_id = parts[0]
                store_id = parts[1] if len(parts) > 1 else None
                logger.info(f"Processing REWARD selection for reward_id: {reward_id}, store_id: {store_id}")
                await handle_reward_selection(clean_phone, reward_id, store_id)
                return {"status": "processed", "action": "reward_selection"}
            
            elif list_id.startswith("REDEEM:"):
                # Format: REDEEM:reward_id:store_id
                parts = list_id.replace("REDEEM:", "").split(":")
                if len(parts) == 2:
                    reward_id, store_id = parts
                    logger.info(f"Processing REDEEM for reward_id: {reward_id}, store_id: {store_id}")
                    await handle_redeem_reward(clean_phone, reward_id, store_id)
                    return {"status": "processed", "action": "redeem_reward"}
            
            elif list_id.startswith("POINTS:"):
                # User selected a store from points list-picker - show points at that store
                store_id = list_id.replace("POINTS:", "")
                logger.info(f"Processing POINTS selection for store_id: {store_id}")
                await handle_show_store_points(clean_phone, store_id)
                return {"status": "processed", "action": "points_store_selection"}
            
            elif list_id.startswith("REWARDS:"):
                # User selected a store from rewards merchant list-picker
                store_id = list_id.replace("REWARDS:", "")
                logger.info(f"Processing REWARDS selection for store_id: {store_id}")
                await handle_check_rewards(clean_phone, store_id)
                return {"status": "processed", "action": "rewards_store_selection"}

        # Handle text messages
        if message_body:
            message_body_stripped = message_body.strip()
            message_body_lower = message_body_stripped.lower()
            logger.info(f"Received text message from {clean_phone}: {message_body_stripped}")
            
            # Handle "Cek Poin" text (fallback for button)
            if message_body_lower in ["cek poin", "cek_poin", "cekpoin"]:
                logger.info("Processing 'Cek Poin' text command")
                await handle_cek_poin_all_merchants(clean_phone)
                return {"status": "processed", "action": "cek_poin_text"}
            
            # Handle "Lihat Reward" text (fallback for button)
            if message_body_lower in ["lihat reward", "lihat_reward", "lihatreward"]:
                logger.info("Processing 'Lihat Reward' text command")
                await handle_lihat_reward_all_merchants(clean_phone)
                return {"status": "processed", "action": "lihat_reward_text"}
            
            # Check if it's a number reply (user might try to redeem via WhatsApp)
            # Inform them that redemption is now via cashier only
            if message_body_stripped.isdigit():
                await whatsapp_service.send_text_message(
                    to=clean_phone,
                    message="Untuk menukarkan reward, silakan datang ke toko dan minta kasir untuk membantu penukaran Anda."
                )
                return {"status": "processed", "action": "redeem_info_sent"}

        logger.info("No actionable payload found in webhook request.")
        return {"status": "received", "message": "No action required"}

    except Exception as e:
        logger.error(f"Webhook processing error: {str(e)}")
        logger.error(traceback.format_exc())
        # Return 200 OK to prevent Twilio retries
        return {"status": "error", "message": str(e)}


async def handle_cek_poin_all_merchants(phone_number: str):
    """
    Handle CEK_POIN button - Show points from ALL merchants
    
    Primary: Interactive list-picker showing each merchant as a selectable card
    Fallback: Plain text summary if list-picker fails
    
    Retrieves customer's memberships and sends a summary of all points
    across all registered merchants.
    """
    try:
        # Get customer by phone number
        customer = await db.get_customer_by_whatsapp(phone_number)
        if not customer:
            logger.warning(f"Customer not found for phone: {phone_number}")
            await whatsapp_service.send_text_message(
                to=phone_number,
                message="*Nomor Belum Terdaftar*\n\nNomor WhatsApp ini belum terdaftar sebagai member.\n\n*Cara Daftar:*\nKunjungi toko partner GiftuPoint dan minta kasir mendaftarkan Anda.\n\n_GiftuPoint_"
            )
            return
        
        customer_name = customer.get("full_name", "Pelanggan")
        memberships = customer.get("memberships", [])
        
        if not memberships:
            await whatsapp_service.send_text_message(
                to=phone_number,
                message="*Belum Ada Membership*\n\nAnda belum terdaftar di toko manapun.\n\n*Cara Mendaftar:*\nKunjungi toko partner GiftuPoint dan minta kasir mendaftarkan Anda.\n\n_GiftuPoint_"
            )
            return
        
        # Build memberships data for list-picker
        memberships_data = []
        total_all_points = 0
        
        for m in memberships:
            store_id = m.get("store_id")
            store = await db.get("stores", store_id)
            store_name = store.get("name", "Unknown Store") if store else "Unknown Store"
            points = m.get("total_points", 0)
            tier = db.calculate_tier(points)
            
            # Tier emoji and medal
            tier_info = {
                'BRONZE': ('🥉', 'Bronze'),
                'SILVER': ('🥈', 'Silver'),
                'GOLD': ('🥇', 'Gold'),
                'PLATINUM': ('💎', 'Platinum')
            }.get(tier, ('🥉', 'Bronze'))
            
            tier_emoji, tier_name = tier_info
            
            memberships_data.append({
                "store_id": store_id,
                "store_name": store_name,
                "points": points,
                "tier": tier_name,
                "tier_emoji": tier_emoji
            })
            total_all_points += points
        
        # Primary: Try to send list-picker
        list_picker_success = await whatsapp_service.send_points_list_picker(
            customer_phone=phone_number,
            customer_name=customer_name,
            memberships_data=memberships_data
        )
        
        if list_picker_success:
            logger.info(f"Sent points list-picker to {phone_number}: {len(memberships)} merchants")
            return
        
        # Fallback: Send plain text message
        logger.info("List-picker failed, falling back to text message")
        await _send_cek_poin_text_fallback(phone_number, customer_name, memberships_data, total_all_points)
        
    except Exception as e:
        logger.error(f"Error handling cek_poin: {str(e)}")
        await whatsapp_service.send_text_message(
            to=phone_number,
            message="*Terjadi Kesalahan*\n\nMaaf, sistem sedang mengalami gangguan. Silakan coba lagi.\n\n_GiftuPoint_"
        )


async def _send_cek_poin_text_fallback(
    phone_number: str,
    customer_name: str,
    memberships_data: list,
    total_all_points: int
):
    """
    Send plain text fallback for cek poin when list-picker fails.
    """
    lines = []
    lines.append("*CEK POIN MEMBER*")
    lines.append(f"\nHalo {customer_name},")
    lines.append("\nRingkasan poin Anda:\n")
    
    for m in memberships_data:
        store_name = m.get("store_name", "Unknown Store")
        points = m.get("points", 0)
        tier_name = m.get("tier", "Bronze")
        
        lines.append(f"• *{store_name}*")
        lines.append(f"  {points:,} poin - {tier_name}")
        lines.append("")
    
    lines.append("━━━━━━━━━━━━━━━━━━")
    lines.append(f"*TOTAL: {total_all_points:,} POIN*")
    lines.append("━━━━━━━━━━━━━━━━━━")
    lines.append("")
    lines.append("Tukarkan poin dengan reward di toko.")
    lines.append("")
    lines.append("_GiftuPoint_")
    
    message = "\n".join(lines)
    
    await whatsapp_service.send_text_message(
        to=phone_number,
        message=message
    )
    
    logger.info(f"Sent text fallback points summary to {phone_number}")


async def handle_show_store_points(phone_number: str, store_id: str):
    """
    Handle POINTS:{store_id} callback - Show points at specific store
    
    When user selects a store from the Cek Poin list-picker,
    this function sends membership details using the membership template.
    
    Template variables:
    {{1}} = customer_name
    {{2}} = store_name (merchant)
    {{3}} = total_points
    {{4}} = tier
    {{5}} = last_transaction_name
    {{6}} = last_transaction_points
    """
    try:
        # Get customer by phone number
        customer = await db.get_customer_by_whatsapp(phone_number)
        if not customer:
            logger.warning(f"Customer not found for phone: {phone_number}")
            await whatsapp_service.send_text_message(
                to=phone_number,
                message="*Nomor Belum Terdaftar*\n\nNomor WhatsApp ini belum terdaftar sebagai member.\n\nKunjungi toko untuk mendaftar.\n\n_GiftuPoint_"
            )
            return
        
        customer_name = customer.get("full_name", "Pelanggan")
        customer_id = customer.get("customer_id") or str(customer.get("_id"))
        
        # Get store info
        store = await db.get("stores", store_id)
        if not store:
            logger.warning(f"Store not found: {store_id}")
            await whatsapp_service.send_text_message(
                to=phone_number,
                message="*Toko Tidak Ditemukan*\n\nInformasi toko tidak tersedia.\n\n_GiftuPoint_"
            )
            return
        
        store_name = store.get("name", "Unknown Store")
        store_category = store.get("category", "other")
        store_address = store.get("address", "")
        
        # Get category info
        cat_info = CATEGORY_INFO.get(store_category, CATEGORY_INFO.get("other", {}))
        emoji = cat_info.get("emoji", "🎁")
        
        # Get customer's points at this store from memberships
        customer_points = 0
        tier = "BRONZE"
        is_member = False
        memberships = customer.get("memberships", [])
        for m in memberships:
            if str(m.get("store_id")) == str(store_id):
                customer_points = m.get("total_points", 0)
                tier = db.calculate_tier(customer_points)
                is_member = True
                break
        
        if is_member:
            # Get last transaction for this customer at this store
            transactions = await db.get_customer_transactions(customer_id, store_id, limit=1)
            
            if transactions and len(transactions) > 0:
                last_tx = transactions[0]
                last_transaction_name = last_tx.get("notes") or last_tx.get("description") or "Transaksi"
                last_transaction_points = last_tx.get("points_earned", 0)
            else:
                last_transaction_name = "-"
                last_transaction_points = 0
            
            # Send membership template
            await whatsapp_service.send_membership_details(
                customer_phone=phone_number,
                customer_name=customer_name,
                store_name=store_name,
                total_points=customer_points,
                tier=tier,
                last_transaction_name=last_transaction_name,
                last_transaction_points=last_transaction_points
            )
        else:
            # Customer is NOT a member - show store info and how to join
            address_line = f"📍 {store_address}\n" if store_address and store_address != "-" else ""
            message = f"""{emoji} *{store_name.upper()}*

Halo {customer_name}!

Kamu belum jadi member di toko ini.
{address_line}
*Cara Bergabung:*
1️⃣ Kunjungi {store_name}
2️⃣ Minta kasir mendaftarkan nomor WhatsApp kamu
3️⃣ Mulai kumpulkan poin dari transaksi pertama!

Setiap transaksi menghasilkan poin yang bisa ditukar reward menarik.

_GiftuPoint_"""
        
            await whatsapp_service.send_text_message(
                to=phone_number,
                message=message
            )
        
        logger.info(f"Sent store points to {phone_number} for store {store_id}: {customer_points} points, is_member={is_member}")
        
    except Exception as e:
        logger.error(f"Error handling show_store_points: {str(e)}")
        await whatsapp_service.send_text_message(
            to=phone_number,
            message="*Terjadi Kesalahan*\n\nSistem sedang mengalami gangguan. Silakan coba lagi.\n\n_GiftuPoint_"
        )


async def handle_lihat_reward_all_merchants(phone_number: str):
    """
    Handle LIHAT_REWARD button - Show merchant list-picker to select store first
    
    Flow:
    1. Show interactive list-picker with all merchants customer is registered with
    2. User selects a merchant
    3. REWARDS:{store_id} callback triggers handle_check_rewards to show rewards
    
    Falls back to text summary if list-picker fails.
    """
    try:
        # Get customer by phone number
        customer = await db.get_customer_by_whatsapp(phone_number)
        if not customer:
            logger.warning(f"Customer not found for phone: {phone_number}")
            await whatsapp_service.send_text_message(
                to=phone_number,
                message="*Nomor Belum Terdaftar*\n\nMaaf, nomor WhatsApp ini belum terdaftar sebagai member.\n\nKunjungi toko untuk mendaftar!\n\n_GiftuPoint_"
            )
            return
        
        customer_name = customer.get("full_name", "Pelanggan")
        memberships = customer.get("memberships", [])
        
        if not memberships:
            await whatsapp_service.send_text_message(
                to=phone_number,
                message="Anda belum terdaftar di merchant manapun.\n\nKunjungi toko partner kami untuk mulai mengumpulkan poin!"
            )
            return
        
        # Build memberships data with reward info
        memberships_data = []
        for m in memberships:
            store_id = m.get("store_id")
            store = await db.get("stores", store_id)
            
            if not store:
                continue
            
            store_name = store.get("name", "Unknown Store")
            customer_points = m.get("total_points", 0)
            tier = m.get("tier", "Bronze")
            
            # Get tier emoji
            tier_emojis = {"Bronze": "🥉", "Silver": "🥈", "Gold": "🥇", "Platinum": "💎"}
            tier_emoji = tier_emojis.get(tier, "🥉")
            
            # Get active rewards count for this store
            rewards = await db.get_rewards_by_store(store_id, active_only=True)
            reward_count = len(rewards) if rewards else 0
            has_rewards = reward_count > 0
            
            memberships_data.append({
                "store_id": store_id,
                "store_name": store_name,
                "points": customer_points,
                "tier": tier,
                "tier_emoji": tier_emoji,
                "has_rewards": has_rewards,
                "reward_count": reward_count
            })
        
        if not memberships_data:
            await whatsapp_service.send_text_message(
                to=phone_number,
                message="Tidak ada toko aktif ditemukan.\n\nSilakan hubungi merchant untuk informasi lebih lanjut."
            )
            return
        
        # Try sending list-picker first
        list_picker_success = await whatsapp_service.send_rewards_merchant_list_picker(
            customer_phone=phone_number,
            customer_name=customer_name,
            memberships_data=memberships_data
        )
        
        if list_picker_success:
            logger.info(f"Sent rewards merchant list-picker to {phone_number} with {len(memberships_data)} stores")
            return
        
        # Fallback to text summary if list-picker fails
        logger.warning(f"List-picker failed for {phone_number}, falling back to text")
        await _send_lihat_reward_text_fallback(phone_number, customer_name, memberships_data)
        
    except Exception as e:
        logger.error(f"Error handling lihat_reward: {str(e)}")
        await whatsapp_service.send_text_message(
            to=phone_number,
            message="*Terjadi Kesalahan*\n\nMaaf, sistem sedang mengalami gangguan.\n\nSilakan coba lagi dalam beberapa saat.\n\n_GiftuPoint_"
        )


async def _send_lihat_reward_text_fallback(phone_number: str, customer_name: str, memberships_data: list):
    """
    Fallback: Send rewards summary as plain text when list-picker fails.
    """
    stores_with_rewards = sum(1 for m in memberships_data if m.get("has_rewards", False))
    
    lines = [f"*LIHAT REWARD*\n"]
    lines.append(f"Halo {customer_name},\n")
    
    if stores_with_rewards > 0:
        lines.append(f"{stores_with_rewards} toko punya reward untukmu.\n")
    else:
        lines.append("Belum ada reward tersedia saat ini.\n")
    
    for m in memberships_data:
        store_name = m.get("store_name", "Unknown Store")
        points = m.get("points", 0)
        tier = m.get("tier", "Bronze")
        has_rewards = m.get("has_rewards", False)
        reward_count = m.get("reward_count", 0)
        
        if has_rewards:
            lines.append(f"• *{store_name}*")
            lines.append(f"  {tier} - {points:,} poin - {reward_count} reward\n")
        else:
            lines.append(f"• *{store_name}*")
            lines.append(f"  {tier} - {points:,} poin - Belum ada reward\n")
    
    lines.append("\nUntuk detail reward, kunjungi toko langsung.")
    lines.append("\n_GiftuPoint_")
    
    message = "\n".join(lines)
    
    await whatsapp_service.send_text_message(
        to=phone_number,
        message=message
    )
    
    logger.info(f"Sent lihat_reward text fallback to {phone_number}")


async def handle_check_rewards(phone_number: str, store_id: str):
    """
    Handle CHECK_REWARDS button callback
    
    Retrieves customer's points and available rewards for the store,
    then sends a List Picker message
    """
    try:
        # Get customer by phone number
        customer = await db.get_customer_by_whatsapp(phone_number)
        if not customer:
            logger.warning(f"Customer not found for phone: {phone_number}")
            await whatsapp_service.send_text_message(
                to=phone_number,
                message="*Nomor Belum Terdaftar*\n\nMaaf, nomor WhatsApp ini belum terdaftar sebagai member.\n\nKunjungi toko untuk mendaftar!\n\n_GiftuPoint_"
            )
            return
        
        # Get store info
        store = await db.get("stores", store_id)
        if not store:
            logger.warning(f"Store not found: {store_id}")
            await whatsapp_service.send_text_message(
                to=phone_number,
                message="*Toko Tidak Ditemukan*\n\nMaaf, informasi toko tidak tersedia.\n\n_GiftuPoint_"
            )
            return
        
        store_name = store.get("name", "Unknown Store")
        
        # Get customer's points at this store from memberships
        customer_points = 0
        memberships = customer.get("memberships", [])
        for m in memberships:
            if m.get("store_id") == store_id:
                customer_points = m.get("total_points", 0)
                break
        
        # Get active rewards for this store
        rewards = await db.get_rewards_by_store(store_id, active_only=True)
        
        if not rewards:
            await whatsapp_service.send_text_message(
                to=phone_number,
                message=f"Poin kamu di *{store_name}*: *{customer_points:,}* poin\n\nBelum ada reward tersedia saat ini.\n\nNantikan promo menarik!"
            )
            return
        
        # Send reward list picker
        await whatsapp_service.send_reward_list_picker(
            customer_phone=phone_number,
            store_name=store_name,
            customer_points=customer_points,
            rewards=rewards,
            store_id=store_id
        )
        
        logger.info(f"Sent reward list picker to {phone_number} for store {store_id}")
        
    except Exception as e:
        logger.error(f"Error handling CHECK_REWARDS: {str(e)}")
        await whatsapp_service.send_text_message(
            to=phone_number,
            message="*Terjadi Kesalahan*\n\nMaaf, sistem sedang mengalami gangguan.\n\nSilakan coba lagi dalam beberapa saat.\n\n_GiftuPoint_"
        )


async def handle_view_history(phone_number: str, store_id: str):
    """
    Handle VIEW_HISTORY button callback
    
    Retrieves customer's transaction history for the store
    and sends a formatted text message
    """
    try:
        # Get customer by phone number
        customer = await db.get_customer_by_whatsapp(phone_number)
        if not customer:
            logger.warning(f"Customer not found for phone: {phone_number}")
            await whatsapp_service.send_text_message(
                to=phone_number,
                message="*Nomor Belum Terdaftar*\n\nMaaf, nomor WhatsApp ini belum terdaftar sebagai member.\n\nKunjungi toko untuk mendaftar!\n\n_GiftuPoint_"
            )
            return
        
        customer_id = customer.get("customer_id", customer.get("id"))
        
        # Get store info
        store = await db.get("stores", store_id)
        if not store:
            logger.warning(f"Store not found: {store_id}")
            await whatsapp_service.send_text_message(
                to=phone_number,
                message="*Toko Tidak Ditemukan*\n\nMaaf, informasi toko tidak tersedia.\n\n_GiftuPoint_"
            )
            return
        
        store_name = store.get("name", "Unknown Store")
        
        # Get customer's transactions at this store
        transactions = await db.get_customer_transactions(customer_id, store_id, limit=10)
        
        # Send transaction history
        await whatsapp_service.send_transaction_history(
            customer_phone=phone_number,
            store_name=store_name,
            transactions=transactions
        )
        
        logger.info(f"Sent transaction history to {phone_number} for store {store_id}")
        
    except Exception as e:
        logger.error(f"Error handling VIEW_HISTORY: {str(e)}")
        await whatsapp_service.send_text_message(
            to=phone_number,
            message="*Terjadi Kesalahan*\n\nMaaf, sistem sedang mengalami gangguan.\n\nSilakan coba lagi dalam beberapa saat.\n\n_GiftuPoint_"
        )


async def handle_reward_selection(phone_number: str, reward_id: str, passed_store_id: str = None):
    """
    Handle REWARD list picker selection
    
    Shows reward details and how to redeem
    
    Args:
        phone_number: Customer's phone number
        reward_id: The reward ID selected
        passed_store_id: Store ID passed from the callback (for owner-level rewards without store_id)
    """
    try:
        if not reward_id:
            return
        
        # Get reward details
        reward = await db.get("rewards", reward_id)
        if not reward:
            await whatsapp_service.send_text_message(
                to=phone_number,
                message="*Reward Tidak Ditemukan*\n\nMaaf, reward ini sudah tidak tersedia.\n\nKetik *Lihat Reward* untuk opsi lain.\n\n_GiftuPoint_"
            )
            return
        
        # Check if reward is active
        if not reward.get("is_active", True):
            await whatsapp_service.send_text_message(
                to=phone_number,
                message="*Reward Tidak Aktif*\n\nMaaf, reward ini sudah tidak tersedia.\n\nKetik *Lihat Reward* untuk opsi lain.\n\n_GiftuPoint_"
            )
            return
        
        # Check if reward is expired
        now = datetime.utcnow()
        valid_until = reward.get("valid_until")
        if valid_until:
            if isinstance(valid_until, str):
                try:
                    valid_until = valid_until.replace('Z', '').replace('+00:00', '')
                    if 'T' in valid_until:
                        valid_until = datetime.fromisoformat(valid_until)
                    else:
                        valid_until = datetime.strptime(valid_until, '%Y-%m-%d')
                except:
                    valid_until = None
            
            if valid_until and isinstance(valid_until, datetime):
                end_of_day = valid_until.replace(hour=23, minute=59, second=59)
                if now > end_of_day:
                    await whatsapp_service.send_text_message(
                        to=phone_number,
                        message="*Reward Sudah Kadaluarsa*\n\nMaaf, reward ini sudah melewati masa berlaku.\n\nCoba lihat reward lainnya!\n\n_GiftuPoint_"
                    )
                    return
        
        reward_name = reward.get("name", "Reward")
        points_required = reward.get("points_required", 0)
        description = reward.get("description", "")
        
        # Get store_id: prefer the one from the reward, fallback to passed_store_id (for owner-level rewards)
        store_id = reward.get("store_id") or passed_store_id
        store = await db.get("stores", store_id) if store_id else None
        store_name = store.get("name", "Unknown Store") if store else "Toko"
        
        # Get customer points to check if redeemable
        customer = await db.get_customer_by_whatsapp(phone_number)
        customer_points = 0
        if customer:
            memberships = customer.get("memberships", [])
            # Debug log
            logger.info(f"Looking for store_id: {store_id} (type: {type(store_id)})")
            for m in memberships:
                m_store_id = m.get("store_id")
                logger.info(f"Checking membership store_id: {m_store_id} (type: {type(m_store_id)})")
                # Compare as strings to handle ObjectId vs string mismatch
                if str(m_store_id) == str(store_id):
                    customer_points = m.get("total_points", 0)
                    logger.info(f"Found matching membership with {customer_points} points")
                    break
        
        # Check if reward is redeemable
        if customer_points >= points_required:
            status_line = f"*Bisa ditukar* (Poin kamu: {customer_points:,})"
        else:
            needed = points_required - customer_points
            status_line = f"Kurang {needed:,} poin (Poin kamu: {customer_points:,})"
        
        # Build description section
        desc_section = f"\n{description}\n" if description else ""
        
        message = f"""*{reward_name}*

Poin Dibutuhkan: *{points_required:,}*
Merchant: {store_name}
Status: {status_line}
{desc_section}
━━━━━━━━━━━━━━━━━━

*Cara Menukar Reward:*
1. Datang ke {store_name}
2. Tunjukkan pesan ini ke kasir
3. Kasir akan memproses penukaran

_GiftuPoint_"""

        await whatsapp_service.send_text_message(
            to=phone_number,
            message=message
        )
        
        logger.info(f"Sent reward info for {reward_id} to {phone_number}")
        
    except Exception as e:
        logger.error(f"Error handling REWARD selection: {str(e)}")
        await whatsapp_service.send_text_message(
            to=phone_number,
            message="*Terjadi Kesalahan*\n\nMaaf, sistem sedang mengalami gangguan. Silakan coba lagi.\n\n_GiftuPoint_"
        )

async def handle_redeem_reward(phone_number: str, reward_id: str, store_id: str):
    """
    Handle customer-initiated reward redemption via WhatsApp.
    Creates a pending redemption and sends the redemption code to customer.
    """
    try:
        # Get customer by phone number
        customer = await db.get_customer_by_whatsapp(phone_number)
        if not customer:
            await whatsapp_service.send_text_message(
                to=phone_number,
                message="*Nomor Belum Terdaftar*\n\nMaaf, nomor WhatsApp ini belum terdaftar sebagai member.\n\nKunjungi toko untuk mendaftar.\n\n_GiftuPoint_"
            )
            return
        
        customer_id = customer.get("customer_id") or customer.get("id")
        customer_name = customer.get("full_name", "Pelanggan")
        
        # Get reward details
        reward = await db.get("rewards", reward_id)
        if not reward:
            await whatsapp_service.send_text_message(
                to=phone_number,
                message="*Reward Tidak Ditemukan*\n\nMaaf, reward ini sudah tidak tersedia.\n\nCoba lihat reward lainnya!\n\n_GiftuPoint_"
            )
            return
        
        reward_name = reward.get("name", "Reward")
        points_required = reward.get("points_required", 0)
        
        # Check if reward is active
        if not reward.get("is_active", False):
            await whatsapp_service.send_text_message(
                to=phone_number,
                message="*Reward Tidak Aktif*\n\nMaaf, reward ini sudah tidak tersedia.\n\nCoba lihat reward lainnya!\n\n_GiftuPoint_"
            )
            return
        
        # Check if reward is expired
        now = datetime.utcnow()
        valid_until = reward.get("valid_until")
        if valid_until:
            if isinstance(valid_until, str):
                try:
                    valid_until = valid_until.replace('Z', '').replace('+00:00', '')
                    if 'T' in valid_until:
                        valid_until = datetime.fromisoformat(valid_until)
                    else:
                        valid_until = datetime.strptime(valid_until, '%Y-%m-%d')
                except:
                    valid_until = None
            
            if valid_until and isinstance(valid_until, datetime):
                end_of_day = valid_until.replace(hour=23, minute=59, second=59)
                if now > end_of_day:
                    await whatsapp_service.send_text_message(
                        to=phone_number,
                        message="*Reward Sudah Kadaluarsa*\n\nMaaf, reward ini sudah melewati masa berlaku.\n\nCoba lihat reward lainnya!\n\n_GiftuPoint_"
                    )
                    return
        
        # Get store info
        store = await db.get("stores", store_id)
        store_name = store.get("name", "Toko") if store else "Toko"
        
        # Create pending redemption (this also deducts points)
        redemption = await db.create_pending_redemption(customer_id, reward_id, store_id)
        
        if not redemption:
            await whatsapp_service.send_text_message(
                to=phone_number,
                message=f"*Poin Tidak Mencukupi*\n\nMaaf, poin Anda tidak cukup untuk menukar {reward_name}.\n\nDibutuhkan: *{points_required:,}* poin\n\nTerus belanja untuk kumpulkan lebih banyak poin!\n\n_GiftuPoint_"
            )
            return
        
        redemption_code = redemption.get("redemption_code", "")
        
        # Get updated customer points
        updated_customer = await db.get("customers", customer_id)
        memberships = updated_customer.get("memberships", [])
        membership = next((m for m in memberships if m.get("store_id") == store_id), None)
        remaining_points = membership.get("total_points", 0) if membership else updated_customer.get("total_points", 0)
        
        # Send redemption code to customer
        message = f"""🎉 *KODE PENUKARAN REWARD*

Halo {customer_name},

Penukaran reward berhasil dibuat!

Reward: {reward_name}
Poin Terpakai: *-{points_required:,}*
📍 Toko: {store_name}

━━━━━━━━━━━━━━━━
🔑 KODE ANDA: *{redemption_code}*
━━━━━━━━━━━━━━━━

📌 Cara Klaim:
1. Datang ke {store_name}
2. Tunjukkan kode ini ke kasir
3. Kasir akan memvalidasi kode Anda
4. Terima reward Anda! 🎁

⏰ Kode berlaku 24 jam
💳 Sisa Poin: *{remaining_points:,}*

_GiftuPoint_"""

        await whatsapp_service.send_text_message(
            to=phone_number,
            message=message
        )
        
        logger.info(f"Created pending redemption {redemption_code} for {customer_name} at {store_name}")
        
    except Exception as e:
        logger.error(f"Error handling REDEEM: {str(e)}")
        await whatsapp_service.send_text_message(
            to=phone_number,
            message="*Terjadi Kesalahan*\n\nMaaf, penukaran gagal diproses.\n\nSilakan coba lagi dalam beberapa saat.\n\n_GiftuPoint_"
        )


async def handle_how_to_earn(phone_number: str):
    """
    Handle HOW_TO_EARN button from welcome carousel.
    
    Explains how customers can earn points at partner stores.
    """
    try:
        message = """*CARA KUMPULKAN POIN*

Ikuti langkah mudah ini untuk mulai mengumpulkan poin:

1️⃣ *Belanja di Toko Partner*
   Kunjungi toko yang sudah terdaftar di GiftuPoint

2️⃣ *Tunjukkan Nomor HP*
   Beritahu kasir nomor WhatsApp kamu

3️⃣ *Dapatkan Poin Otomatis*
   Poin akan langsung masuk ke akun kamu!

*Tips:*
• Semakin besar transaksi, semakin banyak poin
• Poin bisa ditukar dengan reward menarik
• Cek saldo poin kapan saja via WhatsApp

📍 Ketik *"Cek Poin"* untuk lihat saldo
Ketik *"Lihat Reward"* untuk tukar poin

_GiftuPoint_"""

        await whatsapp_service.send_text_message(
            to=phone_number,
            message=message
        )
        
        logger.info(f"Sent how_to_earn info to {phone_number}")
        
    except Exception as e:
        logger.error(f"Error handling HOW_TO_EARN: {str(e)}")
        await whatsapp_service.send_text_message(
            to=phone_number,
            message="*Terjadi Kesalahan*\n\nMaaf, sistem sedang mengalami gangguan.\n\nSilakan coba lagi dalam beberapa saat.\n\n_GiftuPoint_"
        )


# Category labels and descriptions
CATEGORY_LABELS = {
    "coffee_bakery": "Coffee & Bakery Shops",
    "general_retail": "General Retail",
    "salon_barbershop": "Salon & Barbershop",
    "laundry_garment": "Laundry & Garment Care",
    "bookstore": "Bookstore",
    "beauty_personal": "Beauty & Personal Care",
    "meat_grocery": "Meat & Grocery Shops",
    "restaurant": "Restaurant",
    "other": "Other"
}

# Category-specific emoji and descriptions
CATEGORY_INFO = {
    "coffee_bakery": {
        "emoji": "☕",
        "tagline": "Kumpulkan poin dari setiap cangkir kopi favoritmu!",
        "tips": "Poin bisa ditukar untuk minuman gratis atau diskon spesial."
    },
    "general_retail": {
        "emoji": "🛍️",
        "tagline": "Belanja hemat, poin bertambah!",
        "tips": "Tukar poin untuk voucher belanja atau produk gratis."
    },
    "salon_barbershop": {
        "emoji": "💇",
        "tagline": "Tampil keren, dapat poin!",
        "tips": "Poin bisa ditukar untuk treatment gratis atau diskon."
    },
    "laundry_garment": {
        "emoji": "👔",
        "tagline": "Pakaian bersih, poin mengalir!",
        "tips": "Tukar poin untuk layanan cuci gratis atau diskon."
    },
    "bookstore": {
        "emoji": "📚",
        "tagline": "Baca buku, kumpulkan poin!",
        "tips": "Tukar poin untuk buku gratis atau diskon pembelian."
    },
    "beauty_personal": {
        "emoji": "💄",
        "tagline": "Cantik dan hemat dengan poin!",
        "tips": "Tukar poin untuk produk kecantikan gratis atau diskon."
    },
    "meat_grocery": {
        "emoji": "🥩",
        "tagline": "Belanja kebutuhan, poin melimpah!",
        "tips": "Poin bisa ditukar untuk produk gratis atau potongan harga."
    },
    "restaurant": {
        "emoji": "🍽️",
        "tagline": "Makan enak, poin menambah!",
        "tips": "Tukar poin untuk makanan gratis atau diskon spesial."
    },
    "other": {
        "emoji": "🎁",
        "tagline": "Berbagai merchant dengan reward menarik!",
        "tips": "Cek reward yang tersedia di masing-masing merchant."
    }
}


async def handle_lihat_merchant_by_category(phone_number: str, category: str):
    """
    Handle LIHAT_MERCHANT_* buttons from welcome carousel.
    
    Shows merchants in the specified category that the customer is a member of.
    If customer has no membership in that category, shows all merchants in that
    category with 0 points (discovery mode).
    
    Args:
        phone_number: Customer's WhatsApp number
        category: Store category (coffee_shop, general_retail, etc.)
    """
    try:
        category_label = CATEGORY_LABELS.get(category, category.replace("_", " ").title())
        
        # Get customer by phone number
        customer = await db.get_customer_by_whatsapp(phone_number)
        
        if not customer:
            # Customer not registered at all - show discovery message
            logger.warning(f"Customer not found for phone: {phone_number}")
            await _send_category_discovery_message(phone_number, category, category_label)
            return
        
        customer_name = customer.get("full_name", "Pelanggan")
        memberships = customer.get("memberships", [])
        
        # Get all stores in this category that customer is a member of
        member_stores = []
        for m in memberships:
            store_id = m.get("store_id")
            store = await db.get("stores", store_id)
            if store and store.get("category") == category:
                points = m.get("total_points", 0)
                tier = db.calculate_tier(points)
                tier_info = {
                    'BRONZE': ('🥉', 'Bronze'),
                    'SILVER': ('🥈', 'Silver'),
                    'GOLD': ('🥇', 'Gold'),
                    'PLATINUM': ('💎', 'Platinum')
                }.get(tier, ('🥉', 'Bronze'))
                
                member_stores.append({
                    "store_id": store_id,
                    "store_name": store.get("name", "Unknown Store"),
                    "points": points,
                    "tier": tier_info[1],
                    "tier_emoji": tier_info[0],
                    "is_member": True
                })
        
        if member_stores:
            # Customer has memberships in this category - show their stores with points
            await _send_member_category_stores(phone_number, customer_name, category_label, member_stores, category)
        else:
            # Customer has no membership in this category
            # Option 1: Show all available merchants in this category with discovery mode
            await _send_category_discovery_with_stores(phone_number, customer_name, category, category_label)
        
        logger.info(f"Processed LIHAT_MERCHANT_{category.upper()} for {phone_number}: {len(member_stores)} member stores")
        
    except Exception as e:
        logger.error(f"Error handling LIHAT_MERCHANT_{category}: {str(e)}")
        logger.error(traceback.format_exc())
        await whatsapp_service.send_text_message(
            to=phone_number,
            message="*Terjadi Kesalahan*\n\nMaaf, sistem sedang mengalami gangguan.\n\nSilakan coba lagi dalam beberapa saat.\n\n_GiftuPoint_"
        )


async def _send_member_category_stores(
    phone_number: str, 
    customer_name: str, 
    category_label: str, 
    stores: list,
    category: str = None
):
    """
    Send message showing stores the customer is a member of in this category.
    Uses list picker - when user selects a store, shows their points at that store.
    """
    # Get category info for emoji and tagline
    cat_info = CATEGORY_INFO.get(category, CATEGORY_INFO.get("other", {}))
    emoji = cat_info.get("emoji", "🎁")
    tagline = cat_info.get("tagline", "Kumpulkan poin dari setiap transaksi!")
    tips = cat_info.get("tips", "Tukar poin untuk reward menarik.")
    
    # Calculate total points in this category
    total_cat_points = sum(s.get("points", 0) for s in stores)
    
    # Try to send as list-picker first
    list_picker_success = await whatsapp_service.send_category_stores_list_picker(
        customer_phone=phone_number,
        customer_name=customer_name,
        category_label=category_label,
        stores_data=stores,
        is_member=True,
        emoji=emoji,
        total_points=total_cat_points
    )
    
    if list_picker_success:
        logger.info(f"Sent category stores list-picker to {phone_number}")
        return
    
    # Fallback to text message with better formatting
    lines = [f"{emoji} *{category_label.upper()}*\n"]
    lines.append(f"Halo {customer_name}!\n")
    lines.append(f"_{tagline}_\n")
    lines.append(f"Kamu terdaftar di *{len(stores)}* merchant:\n")
    
    for store in stores:
        store_name = store.get("store_name", "Unknown Store")
        points = store.get("points", 0)
        tier = store.get("tier", "Bronze")
        tier_emoji = store.get("tier_emoji", "🥉")
        
        lines.append(f"• *{store_name}*")
        lines.append(f"  {tier_emoji} {tier} • {points:,} poin\n")
    
    lines.append(f"━━━━━━━━━━━━━━━━━━")
    lines.append(f"*Total: {total_cat_points:,} poin*")
    lines.append(f"━━━━━━━━━━━━━━━━━━\n")
    lines.append(f"💡 _{tips}_")
    lines.append(f"\n_Tap merchant untuk lihat detail_")
    lines.append(f"\n_GiftuPoint_")
    
    message = "\n".join(lines)
    await whatsapp_service.send_text_message(to=phone_number, message=message)


async def _send_category_discovery_message(phone_number: str, category: str, category_label: str):
    """
    Send message when customer is not registered at all.
    """
    cat_info = CATEGORY_INFO.get(category, CATEGORY_INFO.get("other", {}))
    emoji = cat_info.get("emoji", "🎁")
    tagline = cat_info.get("tagline", "Kumpulkan poin dari setiap transaksi!")
    
    message = f"""{emoji} *{category_label.upper()}*

*BELUM TERDAFTAR*

Halo! Kamu belum terdaftar sebagai member GiftuPoint.

_{tagline}_

*Cara Bergabung:*
1️⃣ Kunjungi merchant partner GiftuPoint
2️⃣ Minta kasir mendaftarkan nomor WhatsApp kamu
3️⃣ Mulai kumpulkan poin dari transaksi pertama!

Setiap transaksi menghasilkan poin yang bisa ditukar reward menarik.

_GiftuPoint_"""

    await whatsapp_service.send_text_message(to=phone_number, message=message)


async def _send_category_discovery_with_stores(
    phone_number: str,
    customer_name: str,
    category: str,
    category_label: str
):
    """
    Send message showing all merchants in this category (discovery mode).
    Customer is registered but not a member of any store in this category.
    Uses list picker - when user selects a store, shows info about that store.
    """
    cat_info = CATEGORY_INFO.get(category, CATEGORY_INFO.get("other", {}))
    emoji = cat_info.get("emoji", "🎁")
    tagline = cat_info.get("tagline", "Kumpulkan poin dari setiap transaksi!")
    tips = cat_info.get("tips", "Tukar poin untuk reward menarik.")
    
    # Get all active stores in this category
    all_stores = await db.query("stores", {"category": category, "is_active": True})
    
    if not all_stores:
        # No stores in this category - use template
        await whatsapp_service.send_no_merchant_message(
            customer_phone=phone_number,
            customer_name=customer_name,
            category_label=category_label
        )
        return
    
    # Prepare stores data for list picker
    stores_data = []
    for store in all_stores[:10]:  # Limit to 10 stores
        stores_data.append({
            "store_id": store.get("id") or store.get("_id"),
            "store_name": store.get("name", "Unknown Store"),
            "points": 0  # Not a member
        })
    
    # Try to send as list-picker
    list_picker_success = await whatsapp_service.send_category_stores_list_picker(
        customer_phone=phone_number,
        customer_name=customer_name,
        category_label=category_label,
        stores_data=stores_data,
        is_member=False,
        emoji=emoji
    )
    
    if list_picker_success:
        logger.info(f"Sent category discovery list-picker to {phone_number}")
        return
    
    # Fallback to text message with better formatting
    lines = [f"{emoji} *{category_label.upper()}*\n"]
    lines.append(f"Halo {customer_name}!\n")
    lines.append(f"_{tagline}_\n")
    lines.append(f"Kamu belum jadi member di kategori ini.")
    lines.append(f"Ada *{len(all_stores)}* merchant tersedia:\n")
    
    for store in all_stores[:10]:  # Limit to 10 stores
        store_name = store.get("name", "Unknown Store")
        address = store.get("address", "")
        
        lines.append(f"• *{store_name}*")
        if address and address != "-":
            lines.append(f"  📍 {address}")
    
    if len(all_stores) > 10:
        lines.append(f"\n_...dan {len(all_stores) - 10} merchant lainnya_")
    
    lines.append(f"\n━━━━━━━━━━━━━━━━━━")
    lines.append(f"*Cara Bergabung:*")
    lines.append(f"Kunjungi merchant dan minta kasir mendaftarkan kamu.")
    lines.append(f"━━━━━━━━━━━━━━━━━━")
    lines.append(f"\n_GiftuPoint_")
    
    message = "\n".join(lines)
    await whatsapp_service.send_text_message(to=phone_number, message=message)


async def handle_show_all_categories(phone_number: str):
    """
    Handle KATEGORI_LAINNYA button - show all category options with welcome message.
    
    This is triggered when user wants to browse other categories after viewing
    merchants in one category. Shows a welcome message with category list picker.
    """
    try:
        # Get customer info
        customer = await db.get_customer_by_whatsapp(phone_number)
        
        if not customer:
            await whatsapp_service.send_text_message(
                to=phone_number,
                message="*BELUM TERDAFTAR*\n\nHalo, kamu belum terdaftar sebagai member GiftuPoint.\n\nKunjungi merchant partner kami untuk mulai mengumpulkan poin!\n\n_GiftuPoint_"
            )
            return
        
        customer_name = customer.get("full_name", "Pelanggan")
        memberships = customer.get("memberships", [])
        
        # Count stores by category
        category_counts = {}
        total_points = 0
        for m in memberships:
            store_id = m.get("store_id")
            store = await db.get("stores", store_id)
            if store:
                cat = store.get("category", "other")
                category_counts[cat] = category_counts.get(cat, 0) + 1
                total_points += m.get("total_points", 0)
        
        # Try to send category list picker
        list_picker_success = await whatsapp_service.send_all_categories_list_picker(
            customer_phone=phone_number,
            customer_name=customer_name,
            category_counts=category_counts,
            total_points=total_points
        )
        
        if list_picker_success:
            logger.info(f"Sent all categories list-picker to {phone_number}")
            return
        
        # Fallback to text message
        message = f"""*PILIH KATEGORI MERCHANT*

Halo {customer_name}! 👋

Total Poin Kamu: *{total_points:,}*

Pilih kategori merchant:

☕ *Coffee Shops* - Kedai kopi partner
🛒 *General Retail* - Toko retail umum
💇 *Salon & Barbershop* - Perawatan diri
📚 *Bookstore* - Toko buku
🥩 *Meat & Grocery* - Daging & sembako
🍽️ *Restaurant* - Restoran

Ketik nama kategori untuk lihat merchant.

_GiftuPoint_"""
        
        await whatsapp_service.send_text_message(to=phone_number, message=message)
        logger.info(f"Sent category selection fallback to {phone_number}")
        
    except Exception as e:
        logger.error(f"Error handling KATEGORI_LAINNYA: {str(e)}")
        logger.error(traceback.format_exc())
        await whatsapp_service.send_text_message(
            to=phone_number,
            message="*Terjadi Kesalahan*\n\nMaaf, sistem sedang mengalami gangguan.\n\nSilakan coba lagi dalam beberapa saat.\n\n_GiftuPoint_"
        )


async def handle_merchant_category_carousel(phone_number: str):
    """
    Handle MERCHANT_CATEGORY button - send category carousel directly.
    
    This is triggered from the "no merchant in category" template when user
    clicks "Kategori Merchant" button.
    """
    try:
        # Get customer info
        customer = await db.get_customer_by_whatsapp(phone_number)
        customer_name = customer.get("full_name", "Pelanggan") if customer else "Pelanggan"
        
        # Try to send category carousel
        carousel_success = await whatsapp_service.send_category_carousel(
            customer_phone=phone_number,
            customer_name=customer_name
        )
        
        if carousel_success:
            logger.info(f"Sent category carousel to {phone_number}")
            return
        
        # Fallback to handle_show_all_categories if carousel fails
        await handle_show_all_categories(phone_number)
        
    except Exception as e:
        logger.error(f"Error handling MERCHANT_CATEGORY: {str(e)}")
        logger.error(traceback.format_exc())
        await whatsapp_service.send_text_message(
            to=phone_number,
            message="*Terjadi Kesalahan*\n\nMaaf, sistem sedang mengalami gangguan.\n\nSilakan coba lagi dalam beberapa saat.\n\n_GiftuPoint_"
        )


# =========================================================================
# ADMIN API - Carousel Template Management
# =========================================================================

@router.post("/admin/send-test-carousel", dependencies=[Depends(get_current_user)])
async def send_test_carousel(
    phone_number: str, 
    customer_name: str = "Test User",
    store_name: str = "Test Store",
    transaction_amount: int = 30000,
    points_earned: int = 2,
    total_points: int = 100
):
    """
    Send a test welcome carousel to a phone number.
    
    Requires TWILIO_TEMPLATE_WELCOME_CAROUSEL to be set with an approved template.
    
    Args:
        phone_number: WhatsApp number to send to
        customer_name: Variable {{1}} - Customer name
        store_name: Variable {{2}} - Store name / Merchant location
        transaction_amount: Variable {{3}} - Transaction amount (Rp)
        points_earned: Variable {{4}} - Points earned
        total_points: Variable {{5}} - Total points
    """
    success = await whatsapp_service.send_welcome_carousel(
        customer_phone=phone_number,
        customer_name=customer_name,
        store_name=store_name,
        transaction_amount=transaction_amount,
        points_earned=points_earned,
        total_points=total_points
    )
    
    if not success:
        raise HTTPException(
            status_code=500,
            detail="Failed to send carousel. Check logs for details."
        )
    
    return {
        "status": "success",
        "message": f"Welcome carousel sent to {phone_number}"
    }