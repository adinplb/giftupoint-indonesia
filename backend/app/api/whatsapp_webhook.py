from fastapi import APIRouter, HTTPException, Request, Query, status
from typing import Dict, Any
import hmac
import hashlib
import logging
from ..core.config import settings
from ..services.mongodb import db
from ..services.whatsapp import whatsapp_service
from ..services.whatsapp_meta import meta_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/whatsapp", tags=["WhatsApp Webhook"])


@router.get("/webhook")
async def verify_webhook(
    hub_mode: str = Query(None, alias="hub.mode"),
    hub_verify_token: str = Query(None, alias="hub.verify_token"),
    hub_challenge: str = Query(None, alias="hub.challenge")
):
    """
    Webhook verification endpoint for Meta WhatsApp API.
    Meta will call this endpoint to verify webhook configuration.
    """
    logger.info(f"Webhook verification request: mode={hub_mode}, token={hub_verify_token}")

    # Verify the token matches what we configured
    if hub_mode == "subscribe" and hub_verify_token == settings.META_VERIFY_TOKEN:
        logger.info("Webhook verified successfully")
        # Return the challenge to confirm verification
        return int(hub_challenge)
    else:
        logger.error("Webhook verification failed")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Verification token mismatch"
        )


@router.post("/webhook")
async def receive_webhook(request: Request):
    """
    Webhook endpoint to receive messages and events from Meta WhatsApp API.
    This handles incoming messages, button clicks, list selections, etc.
    """
    try:
        # Get the raw body for signature verification
        raw_body = await request.body()
        
        # Verify the request signature (security)
        signature = request.headers.get("X-Hub-Signature-256", "")
        if settings.META_VERIFY_TOKEN and signature:
            if not verify_webhook_signature(raw_body, signature):
                logger.warning("Invalid webhook signature")
                raise HTTPException(status_code=403, detail="Invalid signature")
        
        # Parse JSON body
        body = await request.json()
        logger.info(f"Webhook received: {body}")

        # Process webhook entry
        if body.get("object") == "whatsapp_business_account":
            entries = body.get("entry", [])

            for entry in entries:
                changes = entry.get("changes", [])

                for change in changes:
                    value = change.get("value", {})

                    # Handle incoming messages
                    if "messages" in value:
                        await handle_incoming_messages(value)

                    # Handle message status updates (delivered, read, etc.)
                    if "statuses" in value:
                        await handle_status_updates(value)

        # Always return 200 OK to Meta
        return {"status": "received"}

    except Exception as e:
        logger.error(f"Error processing webhook: {str(e)}")
        # Still return 200 to prevent Meta from disabling webhook
        return {"status": "error", "message": str(e)}


async def handle_incoming_messages(value: Dict[str, Any]):
    """
    Handle incoming messages from customers.
    This is where customer interactions happen.
    """
    messages = value.get("messages", [])
    metadata = value.get("metadata", {})

    for message in messages:
        sender = message.get("from")  # Customer's WhatsApp number
        message_type = message.get("type")
        message_id = message.get("id")
        timestamp = message.get("timestamp")

        logger.info(f"Processing message from {sender}: type={message_type}")

        # Get or create customer from database
        customer = db.query(
            "customers",
            filters=[("whatsapp_number", "==", sender)],
            limit=1
        )

        if not customer:
            logger.info(f"New customer detected: {sender}")
            # This is a new customer - send welcome message
            await send_welcome_flow(sender)
            return

        customer = customer[0]

        # Handle different message types
        if message_type == "text":
            await handle_text_message(customer, message)

        elif message_type == "interactive":
            await handle_interactive_response(customer, message)

        elif message_type == "button":
            await handle_button_click(customer, message)

        # Mark message as read
        await mark_message_as_read(message_id)


async def handle_text_message(customer: Dict, message: Dict):
    """Handle text messages from customers"""
    text = message.get("text", {}).get("body", "").lower().strip()
    sender = customer.get("whatsapp_number")

    # Simple command handling
    if text in ["hi", "hello", "halo", "start", "mulai"]:
        await send_main_menu(sender, customer.get("name", "Customer"))

    elif text in ["poin", "point", "points", "saldo"]:
        await send_points_summary(sender, customer)

    elif text in ["reward", "hadiah", "tukar"]:
        await send_rewards_catalog(sender, customer)

    elif text in ["kartu", "card", "cards", "wallet"]:
        # MULTI-CARD FEATURE: Show loyalty cards carousel
        await send_loyalty_cards_carousel(sender, customer)

    elif text in ["help", "bantuan"]:
        await send_help_menu(sender)

    else:
        # Default response
        await send_main_menu(sender, customer.get("name", "Customer"))


async def handle_interactive_response(customer: Dict, message: Dict):
    """
    Handle interactive message responses (list selections, button clicks).
    This is for user-initiated interactions.
    """
    interactive = message.get("interactive", {})
    response_type = interactive.get("type")

    if response_type == "list_reply":
        # User selected from a list
        list_reply = interactive.get("list_reply", {})
        selected_id = list_reply.get("id")

        # Route based on selection
        await handle_list_selection(customer, selected_id)

    elif response_type == "button_reply":
        # User clicked a button
        button_reply = interactive.get("button_reply", {})
        button_id = button_reply.get("id")

        await handle_button_selection(customer, button_id)


async def handle_button_click(customer: Dict, message: Dict):
    """Handle quick reply button clicks"""
    button = message.get("button", {})
    payload = button.get("payload")

    logger.info(f"Button clicked: {payload} by {customer.get('whatsapp_number')}")

    # Route based on button payload
    await handle_button_selection(customer, payload)


async def handle_list_selection(customer: Dict, selection_id: str):
    """Handle list menu selections"""
    sender = customer.get("whatsapp_number")

    # Parse selection ID to determine action
    if selection_id.startswith("reward_"):
        # User selected a reward to redeem
        reward_id = selection_id.replace("reward_", "")
        await process_reward_redemption(customer, reward_id)

    elif selection_id.startswith("locked_"):
        # User selected a locked reward - show encouragement
        reward_id = selection_id.replace("locked_", "")
        reward = db.get("rewards", reward_id)
        if reward and meta_service:
            # Get customer total points
            memberships = db.query(
                "store_memberships",
                filters=[("customer_id", "==", customer["id"])],
                limit=50
            )
            total_points = sum(m.get("current_points", 0) for m in memberships)
            points_needed = reward["points_required"] - total_points

            await meta_service.send_text(
                to=sender,
                message=f"""🔒 **{reward['name']}** masih terkunci.

Anda butuh **{points_needed} poin** lagi untuk menukar reward ini.
Poin Anda saat ini: {total_points}
Poin yang dibutuhkan: {reward['points_required']}

Yuk belanja lagi untuk dapat lebih banyak poin! 💪"""
            )

    elif selection_id.startswith("card_"):
        # MULTI-CARD FEATURE: Customer selected a loyalty card from carousel
        # Show detailed card view with 3 action buttons
        merchant_id = selection_id.replace("card_", "")
        await send_card_detail_view(sender, customer, merchant_id)


async def handle_button_selection(customer: Dict, button_id: str):
    """Handle button clicks"""
    sender = customer.get("whatsapp_number")

    if button_id == "btn_check_points":
        await send_points_summary(sender, customer)

    elif button_id == "btn_rewards":
        await send_rewards_catalog(sender, customer)

    elif button_id == "btn_preferences":
        await send_notification_preferences(sender, customer)

    elif button_id == "btn_help":
        await send_help_menu(sender)

    elif button_id.startswith("opt_in_"):
        # Customer opted in for notifications
        notification_type = button_id.replace("opt_in_", "")
        await update_notification_preference(customer, notification_type, True)

    elif button_id.startswith("opt_out_"):
        # Customer opted out
        notification_type = button_id.replace("opt_out_", "")
        await update_notification_preference(customer, notification_type, False)

    # === MULTI-CARD FEATURE: 3 Action Buttons ===
    # These buttons appear on each loyalty card detail view
    # Data is REAL-TIME from owner dashboard → Firestore → WhatsApp

    elif button_id.startswith("rewards_"):
        # Button 1: 🎁 LIHAT REWARD
        # Shows rewards from owner's dashboard (REAL-TIME)
        merchant_id = button_id.replace("rewards_", "")
        await send_merchant_rewards_view(sender, customer, merchant_id)

    elif button_id.startswith("history_"):
        # Button 2: 📊 RIWAYAT TRANSAKSI
        # Shows customer's transaction history (REAL-TIME)
        merchant_id = button_id.replace("history_", "")
        await send_merchant_transaction_history(sender, customer, merchant_id)

    elif button_id.startswith("promos_"):
        # Button 3: 📢 PESAN & PENAWARAN
        # Shows owner's promotional messages (REAL-TIME)
        merchant_id = button_id.replace("promos_", "")
        await send_merchant_promotions_view(sender, customer, merchant_id)


async def handle_status_updates(value: Dict[str, Any]):
    """Handle message status updates (delivered, read, failed)"""
    statuses = value.get("statuses", [])

    for status_update in statuses:
        message_id = status_update.get("id")
        status_type = status_update.get("status")
        timestamp = status_update.get("timestamp")

        logger.info(f"Message {message_id} status: {status_type}")

        # You can update message status in database here
        # db.update_message_status(message_id, status_type, timestamp)


# Helper functions for sending messages

async def send_welcome_flow(sender: str):
    """Send welcome message to new customers"""
    if not meta_service:
        logger.error("Meta service not configured")
        return

    # Send welcome text message
    await meta_service.send_text(
        to=sender,
        message="""👋 Selamat datang di GiftuPoint!

Saya adalah asisten virtual untuk program loyalitas GiftuPoint.

Anda bisa:
🎁 Cek poin Anda
💎 Tukar reward
🔔 Atur notifikasi

Ketik 'MULAI' untuk memulai!"""
    )


async def send_main_menu(sender: str, customer_name: str):
    """Send main menu with interactive buttons"""
    if not meta_service:
        logger.error("Meta service not configured")
        return

    await meta_service.send_main_menu(to=sender, customer_name=customer_name)


async def send_points_summary(sender: str, customer: Dict):
    """Send customer's points summary"""
    if not meta_service:
        logger.error("Meta service not configured")
        return

    # Get all store memberships for this customer
    memberships = db.query(
        "store_memberships",
        filters=[("customer_id", "==", customer["id"])],
        limit=50
    )

    if not memberships:
        await meta_service.send_text(
            to=sender,
            message="Anda belum terdaftar di merchant manapun. Hubungi merchant untuk mendaftar!"
        )
        return

    # Build points summary
    summary_text = f"💎 **Ringkasan Poin Anda**\n\n"
    total_points = 0

    for membership in memberships:
        store = db.get("stores", membership["store_id"])
        if store:
            points = membership.get("current_points", 0)
            total_points += points
            summary_text += f"🏪 {store['name']}: {points} poin\n"

    summary_text += f"\n**Total: {total_points} poin**"

    await meta_service.send_text(to=sender, message=summary_text)


async def send_rewards_catalog(sender: str, customer: Dict):
    """Send available rewards as a list"""
    if not meta_service:
        logger.error("Meta service not configured")
        return

    # Get customer's total points across all stores
    memberships = db.query(
        "store_memberships",
        filters=[("customer_id", "==", customer["id"])],
        limit=50
    )

    total_points = sum(m.get("current_points", 0) for m in memberships)

    # Get available rewards from all stores
    store_ids = [m["store_id"] for m in memberships]
    all_rewards = []

    for store_id in store_ids:
        rewards = db.query(
            "rewards",
            filters=[("store_id", "==", store_id), ("is_active", "==", True)],
            limit=50
        )
        all_rewards.extend(rewards)

    if not all_rewards:
        await meta_service.send_text(
            to=sender,
            message="Belum ada reward yang tersedia saat ini. Cek lagi nanti!"
        )
        return

    # Separate available vs locked rewards
    available_rewards = [r for r in all_rewards if r["points_required"] <= total_points]
    locked_rewards = [r for r in all_rewards if r["points_required"] > total_points]

    # Sort by points required
    available_rewards.sort(key=lambda x: x["points_required"])
    locked_rewards.sort(key=lambda x: x["points_required"])

    await meta_service.send_rewards_list(
        to=sender,
        customer_points=total_points,
        available_rewards=available_rewards[:10],
        locked_rewards=locked_rewards[:10]
    )


async def send_notification_preferences(sender: str, customer: Dict):
    """Send notification preferences settings"""
    if not meta_service:
        logger.error("Meta service not configured")
        return

    # Get current preferences (default all to True except promotions)
    current_preferences = customer.get("notification_preferences", {
        "points": True,
        "rewards": True,
        "promotions": False
    })

    await meta_service.send_notification_preferences(
        to=sender,
        current_preferences=current_preferences
    )


async def send_help_menu(sender: str):
    """Send help menu"""
    if not meta_service:
        logger.error("Meta service not configured")
        return

    help_text = """📚 **Menu Bantuan GiftuPoint**

**Perintah yang bisa digunakan:**

🏠 MULAI / HELLO - Menu utama
🎴 KARTU - Lihat semua kartu loyalty Anda
💎 POIN - Cek total poin Anda
🎁 REWARD - Lihat katalog reward
⚙️ PENGATURAN - Atur notifikasi
❓ HELP - Menu bantuan ini

**Fitur Multi-Card:**
✅ Satu WhatsApp untuk semua merchant
✅ Kelola banyak kartu loyalty dalam satu tempat
✅ Swipe untuk lihat semua kartu Anda

**Cara kerja:**
1. Dapatkan poin setiap berbelanja
2. Tukar poin dengan reward
3. Atur notifikasi sesuai keinginan Anda

Butuh bantuan? Ketik salah satu perintah di atas!"""

    await meta_service.send_text(to=sender, message=help_text)


async def update_notification_preference(customer: Dict, notification_type: str, enabled: bool):
    """Update customer notification preferences"""
    customer_id = customer.get("id")

    # Get current preferences
    preferences = customer.get("notification_preferences", {
        "points": True,
        "rewards": True,
        "promotions": False
    })
    preferences[notification_type] = enabled

    # Update in database
    db.update("customers", customer_id, {
        "notification_preferences": preferences
    })

    # Send confirmation
    status = "AKTIF" if enabled else "NONAKTIF"
    notification_name = {
        "points": "Notifikasi Poin",
        "rewards": "Notifikasi Reward Baru",
        "promotions": "Promosi & Penawaran"
    }.get(notification_type, notification_type)

    if meta_service:
        await meta_service.send_text(
            to=customer.get("whatsapp_number"),
            message=f"✅ {notification_name} telah di{status.lower()}kan."
        )


async def process_reward_redemption(customer: Dict, reward_id: str):
    """Process reward redemption request"""
    sender = customer.get("whatsapp_number")

    if not meta_service:
        logger.error("Meta service not configured")
        return

    # Get reward details
    reward = db.get("rewards", reward_id)
    if not reward:
        await meta_service.send_text(to=sender, message="❌ Reward tidak ditemukan.")
        return

    # Get customer points
    memberships = db.query(
        "store_memberships",
        filters=[("customer_id", "==", customer["id"])],
        limit=50
    )
    total_points = sum(m.get("current_points", 0) for m in memberships)

    # Check if customer has enough points
    if total_points < reward["points_required"]:
        points_needed = reward["points_required"] - total_points
        await meta_service.send_text(
            to=sender,
            message=f"""❌ Poin Anda belum cukup untuk menukar **{reward['name']}**.

Poin Anda: {total_points}
Poin dibutuhkan: {reward['points_required']}
Kurang: {points_needed} poin

Yuk belanja lagi! 💪"""
        )
        return

    # Generate voucher code
    import random
    import string
    voucher_code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=8))

    # Create redemption record
    redemption_data = {
        "customer_id": customer["id"],
        "reward_id": reward_id,
        "store_id": reward["store_id"],
        "points_used": reward["points_required"],
        "voucher_code": voucher_code,
        "status": "pending",
        "redeemed_at": None
    }

    redemption_id = db.create("redemptions", redemption_data)

    # Deduct points from customer
    # Find the membership with the most points
    memberships.sort(key=lambda x: x.get("current_points", 0), reverse=True)
    points_to_deduct = reward["points_required"]

    for membership in memberships:
        if points_to_deduct <= 0:
            break

        current_points = membership.get("current_points", 0)
        deduction = min(current_points, points_to_deduct)

        db.update("store_memberships", membership["id"], {
            "current_points": current_points - deduction
        })

        points_to_deduct -= deduction

    # Get store and merchant name
    store = db.get("stores", reward["store_id"])
    merchant_name = store.get("name", "Merchant") if store else "Merchant"

    # Send voucher via template message
    await meta_service.send_voucher(
        to=sender,
        merchant_name=merchant_name,
        reward_name=reward["name"],
        voucher_code=voucher_code,
        expiry_date="30 hari"  # You can make this configurable
    )

    logger.info(f"Reward redeemed: {reward_id} by customer {customer['id']}, voucher: {voucher_code}")


async def mark_message_as_read(message_id: str):
    """Mark a message as read"""
    if not settings.META_ACCESS_TOKEN or not settings.META_PHONE_NUMBER_ID:
        return

    url = f"https://graph.facebook.com/{settings.META_GRAPH_API_VERSION}/{settings.META_PHONE_NUMBER_ID}/messages"

    payload = {
        "messaging_product": "whatsapp",
        "status": "read",
        "message_id": message_id
    }

    # Send read receipt
    # await whatsapp_service._make_api_call(url, payload)


def verify_webhook_signature(payload: bytes, signature: str) -> bool:
    """
    Verify that the webhook request came from Meta.
    Security measure to prevent unauthorized access.
    """
    if not settings.META_ACCESS_TOKEN:
        return True  # Skip verification in development

    # Extract signature
    if not signature.startswith("sha256="):
        return False

    signature = signature.replace("sha256=", "")

    # Calculate expected signature
    expected_signature = hmac.new(
        settings.META_ACCESS_TOKEN.encode(),
        payload,
        hashlib.sha256
    ).hexdigest()

    return hmac.compare_digest(expected_signature, signature)


async def send_loyalty_cards_carousel(sender: str, customer: Dict):
    """
    MULTI-CARD FEATURE: Send loyalty cards carousel

    Customer sends "KARTU" → receives swipeable carousel of all their cards
    Each card shows: merchant name, points, tier, transactions

    When customer taps a card → shows detailed view with 3 action buttons
    """
    if not whatsapp_service:
        logger.error("WhatsApp service not configured")
        return

    # Get all customer's memberships (cards)
    memberships = db.get_customer_memberships(customer.get("whatsapp_number"))

    if not memberships:
        await meta_service.send_text(
            to=sender,
            message=f"""📭 Belum Ada Kartu Loyalty

Halo {customer.get('name', 'Customer')}!

Anda belum memiliki kartu loyalty dari merchant manapun.

Kunjungi merchant partner GiftuPoint dan daftarkan diri Anda untuk mendapatkan kartu loyalty pertama!

_GiftuPoint - Your Loyalty Wallet_"""
        )
        return

    # Send carousel using WhatsApp service
    await whatsapp_service.send_loyalty_cards_carousel(
        to=sender,
        customer_name=customer.get("name", "Customer"),
        memberships=memberships
    )

    logger.info(f"Sent loyalty cards carousel to {sender}: {len(memberships)} cards")


async def send_card_detail_view(sender: str, customer: Dict, merchant_id: str):
    """
    MULTI-CARD FEATURE: Show detailed view of a single card

    Customer taps card from carousel → shows detailed view with:
    - Points, tier, transactions, total spent, last visit
    - 3 ACTION BUTTONS:
      1. 🎁 Lihat Reward
      2. 📊 Riwayat Transaksi
      3. 📢 Pesan & Penawaran
    """
    if not whatsapp_service:
        logger.error("WhatsApp service not configured")
        return

    # Get specific membership
    membership = db.get_merchant_membership(
        customer_whatsapp=sender,
        merchant_id=merchant_id
    )

    if not membership:
        await meta_service.send_text(
            to=sender,
            message=f"❌ Kartu loyalty tidak ditemukan."
        )
        return

    # Send detailed card view with 3 action buttons
    await whatsapp_service.send_single_card_detail(
        to=sender,
        customer_name=customer.get("name", "Customer"),
        membership=membership
    )

    logger.info(f"Sent card detail view for {merchant_id} to {sender}")


# ============================================================================
# MULTI-CARD FEATURE: 3 Action Buttons Handler Functions
# ============================================================================
# These functions handle the 3 action buttons that appear on each card:
# 1. 🎁 Lihat Reward - rewards from owner dashboard
# 2. 📊 Riwayat Transaksi - customer transaction history
# 3. 📢 Pesan & Penawaran - owner promotional messages
#
# KEY FEATURE: All data is REAL-TIME from owner dashboard
# Owner Dashboard → Firestore → WhatsApp (NO CACHING)
# ============================================================================


async def send_merchant_rewards_view(sender: str, customer: Dict, merchant_id: str):
    """
    Button 1: 🎁 LIHAT REWARD

    Shows rewards from owner's dashboard (REAL-TIME)
    - Owner adds/updates reward → instantly available here
    - Shows which rewards customer can redeem
    - Shows locked rewards (need more points)

    Data flow: Owner Dashboard → Firestore → WhatsApp
    """
    if not whatsapp_service:
        logger.error("WhatsApp service not configured")
        return

    # Get customer's membership with this merchant
    membership = db.get_merchant_membership(
        customer_whatsapp=sender,
        merchant_id=merchant_id
    )

    if not membership:
        await meta_service.send_text(
            to=sender,
            message=f"❌ Anda tidak memiliki kartu loyalty dari merchant ini."
        )
        return

    customer_points = membership.get("points", 0)
    merchant_name = membership.get("merchant_name", "Merchant")

    # Query rewards from Firestore (REAL-TIME, no cache)
    rewards = db.query(
        "rewards",
        filters=[
            ("owner_id", "==", merchant_id),
            ("is_active", "==", True)
        ],
        limit=50
    )

    # Send rewards using WhatsApp service
    await whatsapp_service.send_merchant_rewards(
        customer_whatsapp=sender,
        customer_points=customer_points,
        merchant_name=merchant_name,
        merchant_id=merchant_id,
        rewards=rewards
    )

    logger.info(f"Sent merchant rewards for {merchant_id} to {sender}")


async def send_merchant_transaction_history(sender: str, customer: Dict, merchant_id: str):
    """
    Button 2: 📊 RIWAYAT TRANSAKSI

    Shows customer's transaction history with this merchant (REAL-TIME)
    - Every new transaction → appears instantly here
    - Shows: date, amount, points earned

    Data flow: Owner creates transaction → Firestore → WhatsApp
    """
    if not whatsapp_service:
        logger.error("WhatsApp service not configured")
        return

    customer_id = customer.get("id")
    customer_name = customer.get("name", "Customer")

    # Get merchant info
    membership = db.get_merchant_membership(
        customer_whatsapp=sender,
        merchant_id=merchant_id
    )

    if not membership:
        await meta_service.send_text(
            to=sender,
            message=f"❌ Anda tidak memiliki kartu loyalty dari merchant ini."
        )
        return

    merchant_name = membership.get("merchant_name", "Merchant")

    # Query transactions from Firestore (REAL-TIME, no cache)
    transactions = db.query(
        "transactions",
        filters=[
            ("customer_id", "==", customer_id),
            ("owner_id", "==", merchant_id)
        ],
        order_by="-created_at",
        limit=20
    )

    # Send transaction history using WhatsApp service
    await whatsapp_service.send_transaction_history(
        customer_whatsapp=sender,
        customer_name=customer_name,
        merchant_name=merchant_name,
        merchant_id=merchant_id,
        transactions=transactions
    )

    logger.info(f"Sent transaction history for {merchant_id} to {sender}")


async def send_merchant_promotions_view(sender: str, customer: Dict, merchant_id: str):
    """
    Button 3: 📢 PESAN & PENAWARAN

    Shows owner's promotional messages and offers (REAL-TIME)
    - Owner creates promotion → instantly appears here
    - Owner creates "Kirim Notifikasi" → appears here
    - Owner creates broadcast → appears here

    Data flow: Owner Dashboard → Firestore broadcasts → WhatsApp
    """
    if not whatsapp_service:
        logger.error("WhatsApp service not configured")
        return

    customer_name = customer.get("name", "Customer")

    # Get merchant info
    membership = db.get_merchant_membership(
        customer_whatsapp=sender,
        merchant_id=merchant_id
    )

    if not membership:
        await meta_service.send_text(
            to=sender,
            message=f"❌ Anda tidak memiliki kartu loyalty dari merchant ini."
        )
        return

    merchant_name = membership.get("merchant_name", "Merchant")

    # Query broadcasts/promotions from Firestore (REAL-TIME, no cache)
    promotions = db.query(
        "broadcasts",
        filters=[
            ("owner_id", "==", merchant_id),
            ("status", "==", "sent")
        ],
        order_by="-created_at",
        limit=20
    )

    # Send promotions using WhatsApp service
    await whatsapp_service.send_merchant_promotions(
        customer_whatsapp=sender,
        customer_name=customer_name,
        merchant_name=merchant_name,
        merchant_id=merchant_id,
        promotions=promotions
    )

    logger.info(f"Sent merchant promotions for {merchant_id} to {sender}")
