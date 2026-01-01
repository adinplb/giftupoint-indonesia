"""
WhatsApp Meta Business API Service
Complete implementation for GiftuPoint multi-tenant loyalty platform

Features:
- Template Messages (Marketing & Utility)
- Interactive Messages (Buttons, Lists)
- Carousel Messages
- Media Messages (Images, Videos)
- WhatsApp Flows
- Promotional campaigns
- Transaction notifications

Multi-Tenant: ONE WhatsApp number (+6285123342224) serves ALL business owners
"""

import httpx
from typing import Optional, List, Dict, Any
import logging
from ..core.config import settings

logger = logging.getLogger(__name__)


class WhatsAppMetaService:
    """
    Advanced WhatsApp Meta Business API Service

    GiftuPoint WhatsApp: +6285123342224
    This ONE number is the BRIDGE between ALL business owners and their customers
    """

    def __init__(self):
        if not settings.META_ACCESS_TOKEN or not settings.META_PHONE_NUMBER_ID:
            raise ValueError("Meta WhatsApp credentials not configured. Please set META_ACCESS_TOKEN and META_PHONE_NUMBER_ID.")

        self.access_token = settings.META_ACCESS_TOKEN
        self.phone_number_id = settings.META_PHONE_NUMBER_ID
        self.api_version = settings.META_GRAPH_API_VERSION
        self.base_url = f"https://graph.facebook.com/{self.api_version}/{self.phone_number_id}"

    async def _make_api_call(self, endpoint: str, payload: Dict) -> Dict[str, Any]:
        """Make API call to Meta WhatsApp"""
        url = f"{self.base_url}/{endpoint}"

        headers = {
            "Authorization": f"Bearer {self.access_token}",
            "Content-Type": "application/json"
        }

        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(url, headers=headers, json=payload)
                response.raise_for_status()
                result = response.json()

                logger.info(f"✅ WhatsApp API success: {result}")
                return {
                    "success": True,
                    "message_id": result.get("messages", [{}])[0].get("id"),
                    "response": result
                }
        except Exception as e:
            logger.error(f"❌ WhatsApp API error: {str(e)}")
            return {
                "success": False,
                "error": str(e)
            }

    # ==================== TEXT MESSAGES ====================

    async def send_text(self, to: str, message: str, preview_url: bool = False) -> Dict:
        """Send simple text message"""
        payload = {
            "messaging_product": "whatsapp",
            "recipient_type": "individual",
            "to": to,
            "type": "text",
            "text": {
                "preview_url": preview_url,
                "body": message
            }
        }

        return await self._make_api_call("messages", payload)

    # ==================== TEMPLATE MESSAGES ====================

    async def send_template(
        self,
        to: str,
        template_name: str,
        language_code: str = "id",
        components: Optional[List[Dict]] = None
    ) -> Dict:
        """
        Send template message (Marketing or Utility).
        Templates must be pre-approved by Meta.
        """
        payload = {
            "messaging_product": "whatsapp",
            "to": to,
            "type": "template",
            "template": {
                "name": template_name,
                "language": {
                    "code": language_code
                }
            }
        }

        if components:
            payload["template"]["components"] = components

        return await self._make_api_call("messages", payload)

    async def send_welcome_carousel(self, to: str, customer_name: str, store_name: str) -> Dict:
        """
        Send welcome message with category carousel.
        Template: welcome_category_carousel (MARKETING)

        Multi-tenant: Personalized per business owner
        """
        components = [
            {
                "type": "body",
                "parameters": [
                    {"type": "text", "text": customer_name},
                    {"type": "text", "text": store_name}
                ]
            },
            {
                "type": "button",
                "sub_type": "quick_reply",
                "index": "0",
                "parameters": [
                    {"type": "payload", "payload": "btn_start"}
                ]
            }
        ]

        return await self.send_template(
            to=to,
            template_name="welcome_category_carousel",
            components=components
        )

    async def send_transaction_confirmation(
        self,
        to: str,
        store_name: str,
        points_earned: int,
        total_points: int
    ) -> Dict:
        """
        Send transaction confirmation with points earned.
        Template: transaction_confirmation (UTILITY)

        Multi-tenant: Shows store-specific points
        """
        components = [
            {
                "type": "body",
                "parameters": [
                    {"type": "text", "text": store_name},
                    {"type": "text", "text": str(points_earned)},
                    {"type": "text", "text": str(total_points)}
                ]
            }
        ]

        return await self.send_template(
            to=to,
            template_name="transaction_confirmation",
            components=components
        )

    async def send_voucher(
        self,
        to: str,
        merchant_name: str,
        reward_name: str,
        voucher_code: str,
        expiry_date: str,
        barcode_image_id: Optional[str] = None
    ) -> Dict:
        """
        Send voucher with barcode.
        Template: voucher_delivery (MARKETING with image header)

        Multi-tenant: Merchant-specific vouchers
        """
        components = [
            {
                "type": "body",
                "parameters": [
                    {"type": "text", "text": merchant_name},
                    {"type": "text", "text": reward_name},
                    {"type": "text", "text": voucher_code},
                    {"type": "text", "text": expiry_date}
                ]
            }
        ]

        # Add barcode image if provided
        if barcode_image_id:
            components.insert(0, {
                "type": "header",
                "parameters": [
                    {
                        "type": "image",
                        "image": {"id": barcode_image_id}
                    }
                ]
            })

        return await self.send_template(
            to=to,
            template_name="voucher_delivery",
            components=components
        )

    async def send_promotional_message(
        self,
        to: str,
        template_name: str,
        merchant_name: str,
        offer_title: str,
        offer_description: str,
        expiry_date: str,
        image_id: Optional[str] = None
    ) -> Dict:
        """
        Send promotional message from business owner.
        Template: promotional_offer (MARKETING)

        Multi-tenant: Business owner creates promos for their customers
        Feature: Owner dashboard → Create Promotion → Send to customers
        """
        components = [
            {
                "type": "body",
                "parameters": [
                    {"type": "text", "text": merchant_name},
                    {"type": "text", "text": offer_title},
                    {"type": "text", "text": offer_description},
                    {"type": "text", "text": expiry_date}
                ]
            }
        ]

        # Add promotional image if provided
        if image_id:
            components.insert(0, {
                "type": "header",
                "parameters": [
                    {
                        "type": "image",
                        "image": {"id": image_id}
                    }
                ]
            })

        return await self.send_template(
            to=to,
            template_name=template_name,
            components=components
        )

    # ==================== INTERACTIVE MESSAGES ====================

    async def send_interactive_buttons(
        self,
        to: str,
        body_text: str,
        buttons: List[Dict[str, str]],
        header_text: Optional[str] = None,
        footer_text: Optional[str] = None
    ) -> Dict:
        """
        Send message with reply buttons (max 3 buttons).

        Feature: Customer interaction via WhatsApp
        Example: "Check Points", "View Rewards", "Contact Merchant"

        Multi-tenant: Buttons can trigger owner-specific actions

        Example buttons:
        [
            {"id": "btn_points", "title": "Cek Poin"},
            {"id": "btn_rewards", "title": "Lihat Reward"},
            {"id": "btn_contact", "title": "Hubungi Merchant"}
        ]
        """
        if len(buttons) > 3:
            raise ValueError("Maximum 3 buttons allowed")

        payload = {
            "messaging_product": "whatsapp",
            "recipient_type": "individual",
            "to": to,
            "type": "interactive",
            "interactive": {
                "type": "button",
                "body": {"text": body_text},
                "action": {
                    "buttons": [
                        {
                            "type": "reply",
                            "reply": {
                                "id": btn["id"],
                                "title": btn["title"]
                            }
                        }
                        for btn in buttons
                    ]
                }
            }
        }

        if header_text:
            payload["interactive"]["header"] = {
                "type": "text",
                "text": header_text
            }

        if footer_text:
            payload["interactive"]["footer"] = {
                "text": footer_text
            }

        return await self._make_api_call("messages", payload)

    async def send_interactive_list(
        self,
        to: str,
        body_text: str,
        button_text: str,
        sections: List[Dict],
        header_text: Optional[str] = None,
        footer_text: Optional[str] = None
    ) -> Dict:
        """
        Send interactive list message.

        Feature: Show rewards catalog to customer
        Multi-tenant: List shows rewards from customer's merchant

        Example use case:
        - Customer replies "REWARDS"
        - System shows list of available rewards from their merchant
        - Customer selects reward to redeem

        Example sections:
        [
            {
                "title": "Bisa Ditukar",
                "rows": [
                    {
                        "id": "reward_1",
                        "title": "Gratis 1 Donat",
                        "description": "50 poin"
                    }
                ]
            },
            {
                "title": "Poin Belum Cukup",
                "rows": [
                    {
                        "id": "reward_2",
                        "title": "Gratis 1 Coffee",
                        "description": "Butuh 25 poin lagi"
                    }
                ]
            }
        ]
        """
        payload = {
            "messaging_product": "whatsapp",
            "recipient_type": "individual",
            "to": to,
            "type": "interactive",
            "interactive": {
                "type": "list",
                "body": {"text": body_text},
                "action": {
                    "button": button_text,
                    "sections": sections
                }
            }
        }

        if header_text:
            payload["interactive"]["header"] = {
                "type": "text",
                "text": header_text
            }

        if footer_text:
            payload["interactive"]["footer"] = {
                "text": footer_text
            }

        return await self._make_api_call("messages", payload)

    async def send_main_menu(self, to: str, customer_name: str, merchant_name: str) -> Dict:
        """
        Send main menu with buttons

        Feature: Customer can interact with their loyalty program
        Multi-tenant: Menu is personalized per merchant
        """
        return await self.send_interactive_buttons(
            to=to,
            header_text=f"Halo, {customer_name}! 👋",
            body_text=f"""Selamat datang di program loyalitas {merchant_name}!

Pilih menu di bawah ini:""",
            buttons=[
                {"id": "btn_check_points", "title": "💎 Cek Poin"},
                {"id": "btn_rewards", "title": "🎁 Lihat Reward"},
                {"id": "btn_contact", "title": "📞 Hubungi Kami"}
            ],
            footer_text=f"GiftuPoint - {merchant_name}"
        )

    async def send_rewards_list(
        self,
        to: str,
        customer_points: int,
        available_rewards: List[Dict],
        locked_rewards: List[Dict],
        merchant_name: str
    ) -> Dict:
        """
        Send rewards catalog as interactive list

        Feature: Show customer what rewards they can redeem
        Multi-tenant: Each merchant has different rewards
        """
        sections = []

        # Available rewards section
        if available_rewards:
            rows = [
                {
                    "id": f"reward_{reward['id']}",
                    "title": reward["name"][:24],  # Max 24 chars
                    "description": f"{reward['points_required']} poin"
                }
                for reward in available_rewards[:10]  # Max 10 items
            ]
            sections.append({
                "title": "✅ Bisa Ditukar",
                "rows": rows
            })

        # Locked rewards section
        if locked_rewards:
            rows = [
                {
                    "id": f"locked_{reward['id']}",
                    "title": reward["name"][:24],
                    "description": f"Butuh {reward['points_required'] - customer_points} poin lagi"
                }
                for reward in locked_rewards[:10]
            ]
            sections.append({
                "title": "🔒 Poin Belum Cukup",
                "rows": rows
            })

        return await self.send_interactive_list(
            to=to,
            header_text=f"Katalog Reward {merchant_name}",
            body_text=f"Poin Anda: {customer_points}\n\nPilih reward yang ingin ditukar:",
            button_text="Pilih Reward",
            sections=sections,
            footer_text="GiftuPoint"
        )

    # ==================== MEDIA MESSAGES ====================

    async def send_image(
        self,
        to: str,
        image_url: Optional[str] = None,
        image_id: Optional[str] = None,
        caption: Optional[str] = None
    ) -> Dict:
        """
        Send image message

        Feature: Business owner can send images (promo posters, new menu items)
        Multi-tenant: Each owner can broadcast images to their customers
        """
        if not image_url and not image_id:
            raise ValueError("Either image_url or image_id must be provided")

        payload = {
            "messaging_product": "whatsapp",
            "recipient_type": "individual",
            "to": to,
            "type": "image",
            "image": {}
        }

        if image_id:
            payload["image"]["id"] = image_id
        else:
            payload["image"]["link"] = image_url

        if caption:
            payload["image"]["caption"] = caption

        return await self._make_api_call("messages", payload)

    async def upload_media(self, file_path: str, mime_type: str) -> Optional[str]:
        """
        Upload media to Meta servers and get media ID.
        This is more efficient than sending URL every time.

        Feature: Owner uploads promotional images → Gets ID → Sends to customers
        """
        url = f"{self.base_url}/media"

        headers = {
            "Authorization": f"Bearer {self.access_token}",
        }

        data = {
            "messaging_product": "whatsapp",
            "type": mime_type
        }

        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                with open(file_path, "rb") as f:
                    files = {"file": (file_path, f, mime_type)}
                    response = await client.post(url, headers=headers, data=data, files=files)
                    response.raise_for_status()
                    result = response.json()
                    return result.get("id")
        except Exception as e:
            logger.error(f"Media upload error: {str(e)}")
            return None

    # ==================== MARKETING MESSAGES (FROM OWNER DASHBOARD) ====================

    async def send_broadcast_message(
        self,
        to: str,
        message: str,
        image_url: Optional[str] = None
    ) -> Dict:
        """
        Send broadcast/blast message from business owner.

        Feature: Owner Dashboard → Broadcasts → Send to All Customers
        Use Case:
          - New menu items
          - Special promotions
          - Store announcements
          - Holiday greetings

        Multi-tenant: Each owner broadcasts only to THEIR customers
        Note: These count as Marketing conversations (charged).
        Customer must have opted in to receive these.
        """
        if image_url:
            return await self.send_image(to=to, image_url=image_url, caption=message)
        else:
            return await self.send_text(to=to, message=message)

    # ==================== MULTI-CARD CAROUSEL MESSAGES ====================

    async def send_loyalty_cards_carousel(
        self,
        to: str,
        customer_name: str,
        memberships: List[Dict]
    ) -> Dict:
        """
        Multi-Card Feature: Send carousel of all customer's loyalty cards

        UPDATED: Each card now has 3 ACTION BUTTONS:
        1. 🎁 Lihat Reward - Shows rewards from owner's dashboard (REAL-TIME)
        2. 📊 Riwayat Transaksi - Shows transaction history (REAL-TIME)
        3. 📢 Pesan & Penawaran - Shows owner's promotional messages (REAL-TIME)

        All data comes from owner's dashboard - updates instantly!
        GiftuPoint is the BRIDGE between owners and customers.
        """
        if not memberships:
            return await self.send_text(
                to=to,
                message=f"Halo {customer_name}, Anda belum memiliki kartu loyalitas. Mulai belanja di merchant GiftuPoint untuk mendapatkan poin!"
            )

        # Limit to 10 cards (Meta carousel limitation)
        memberships = memberships[:10]

        # Build carousel sections (each section is a swipeable card)
        sections = []

        for idx, membership in enumerate(memberships, 1):
            merchant_name = membership.get("merchant_name", "Merchant")
            store_name = membership.get("store_name", "")
            points = membership.get("points", 0)
            tier = membership.get("tier", "bronze").capitalize()
            transactions = membership.get("transactions_count", 0)

            # Tier emoji
            tier_emoji = {"Bronze": "🥉", "Silver": "🥈", "Gold": "🥇"}.get(tier, "💳")

            # Card title and description
            title = f"{tier_emoji} {merchant_name}"[:24]  # Max 24 chars
            description = f"{points} poin • {tier} • {transactions}x transaksi"[:72]  # Max 72 chars

            sections.append({
                "title": f"Kartu {idx}",
                "rows": [
                    {
                        "id": f"card_{membership.get('merchant_id')}",
                        "title": title,
                        "description": description
                    }
                ]
            })

        # Send as interactive list (closest to carousel experience in WhatsApp)
        return await self.send_interactive_list(
            to=to,
            header_text=f"Kartu Loyalitas {customer_name}",
            body_text=f"""Anda memiliki {len(memberships)} kartu loyalitas aktif!

Pilih kartu untuk melihat detail:""",
            button_text="Lihat Kartu",
            sections=sections,
            footer_text="GiftuPoint - Your Loyalty Wallet"
        )

    async def send_loyalty_cards_carousel_v2(
        self,
        to: str,
        customer_name: str,
        memberships: List[Dict]
    ) -> Dict:
        """
        Alternative Multi-Card Carousel using button layout
        Shows 3 cards at a time with buttons
        """
        if not memberships:
            return await self.send_text(
                to=to,
                message=f"Halo {customer_name}, Anda belum memiliki kartu loyalitas."
            )

        # Take first 3 cards for button display
        top_memberships = memberships[:3]

        buttons = []
        for membership in top_memberships:
            merchant_name = membership.get("merchant_name", "Merchant")
            points = membership.get("points", 0)
            tier = membership.get("tier", "bronze").capitalize()
            tier_emoji = {"Bronze": "🥉", "Silver": "🥈", "Gold": "🥇"}.get(tier, "💳")

            buttons.append({
                "id": f"view_{membership.get('merchant_id')}",
                "title": f"{tier_emoji} {merchant_name}"[:20]  # Max 20 chars for buttons
            })

        body_text = f"""Halo {customer_name}! 👋

Anda memiliki {len(memberships)} kartu loyalitas aktif.

"""

        # Add card details
        for idx, membership in enumerate(top_memberships, 1):
            merchant_name = membership.get("merchant_name", "Merchant")
            points = membership.get("points", 0)
            tier = membership.get("tier", "bronze").capitalize()

            body_text += f"\n{idx}. {merchant_name}\n   💎 {points} poin • {tier}"

        if len(memberships) > 3:
            body_text += f"\n\n+{len(memberships) - 3} kartu lainnya"

        return await self.send_interactive_buttons(
            to=to,
            body_text=body_text,
            buttons=buttons,
            footer_text="GiftuPoint - Your Loyalty Wallet"
        )

    async def send_single_card_detail(
        self,
        to: str,
        customer_name: str,
        membership: Dict
    ) -> Dict:
        """
        Show detailed view of a single loyalty card with 3 ACTION BUTTONS

        BUTTONS (Data from Owner Dashboard - REAL-TIME):
        1. 🎁 Lihat Reward - Owner's rewards catalog
        2. 📊 Riwayat Transaksi - Customer's transaction history
        3. 📢 Pesan & Penawaran - Owner's promotional messages
        """
        merchant_name = membership.get("merchant_name", "Merchant")
        merchant_id = membership.get("merchant_id", "")
        store_name = membership.get("store_name", "")
        points = membership.get("points", 0)
        tier = membership.get("tier", "bronze").capitalize()
        transactions = membership.get("transactions_count", 0)
        total_spent = membership.get("total_spent", 0)
        last_visit = membership.get("last_visit")

        tier_emoji = {"Bronze": "🥉", "Silver": "🥈", "Gold": "🥇"}.get(tier, "💳")

        # Format last visit
        last_visit_text = "Belum pernah transaksi"
        if last_visit:
            from datetime import datetime
            if isinstance(last_visit, datetime):
                last_visit_text = last_visit.strftime("%d %B %Y")
            else:
                last_visit_text = str(last_visit)

        # Build message with card details
        body_text = f"""{tier_emoji} *{merchant_name}*
{store_name}

━━━━━━━━━━━━━━━━━
💎 *Poin Anda: {points}*
🏆 Tier: {tier}
📊 Total Transaksi: {transactions}x
💰 Total Belanja: Rp {total_spent:,}
📅 Terakhir: {last_visit_text}
━━━━━━━━━━━━━━━━━

Pilih menu di bawah untuk melihat detail:"""

        # 3 ACTION BUTTONS (Max 3 buttons in WhatsApp)
        buttons = [
            {
                "id": f"rewards_{merchant_id}",
                "title": "🎁 Lihat Reward"
            },
            {
                "id": f"history_{merchant_id}",
                "title": "📊 Riwayat Transaksi"
            },
            {
                "id": f"promos_{merchant_id}",
                "title": "📢 Pesan & Penawaran"
            }
        ]

        return await self.send_interactive_buttons(
            to=to,
            body_text=body_text,
            buttons=buttons,
            footer_text="GiftuPoint - Your Loyalty Wallet"
        )

    # ==================== CARD ACTION BUTTONS (REAL-TIME DATA FROM OWNER DASHBOARD) ====================

    async def send_merchant_rewards(
        self,
        to: str,
        customer_points: int,
        merchant_name: str,
        merchant_id: str,
        rewards: List[Dict]
    ) -> Dict:
        """
        Button 1: 🎁 LIHAT REWARD

        Shows rewards from owner's dashboard (REAL-TIME)
        - Owner adds/updates reward in dashboard → instantly available here
        - Shows which rewards customer can redeem (based on points)
        - Shows locked rewards (need more points)

        Data source: Owner dashboard → Firestore → WhatsApp
        """
        if not rewards:
            return await self.send_text(
                to=to,
                message=f"""📭 Belum Ada Reward

Merchant *{merchant_name}* belum menambahkan reward.

Owner sedang menyiapkan reward menarik untuk Anda! 🎁

_GiftuPoint - Your Loyalty Wallet_"""
            )

        # Separate available vs locked rewards
        available_rewards = [r for r in rewards if r.get("points_required", 999999) <= customer_points]
        locked_rewards = [r for r in rewards if r.get("points_required", 999999) > customer_points]

        # Build sections for interactive list
        sections = []

        # Available rewards section
        if available_rewards:
            rows = []
            for reward in available_rewards[:10]:  # Max 10
                rows.append({
                    "id": f"redeem_{reward.get('id')}",
                    "title": reward.get("name", "Reward")[:24],
                    "description": f"{reward.get('points_required', 0)} poin • Bisa ditukar!"[:72]
                })
            sections.append({
                "title": "✅ Bisa Ditukar Sekarang",
                "rows": rows
            })

        # Locked rewards section
        if locked_rewards:
            rows = []
            for reward in locked_rewards[:10]:
                points_needed = reward.get("points_required", 0) - customer_points
                rows.append({
                    "id": f"locked_{reward.get('id')}",
                    "title": reward.get("name", "Reward")[:24],
                    "description": f"Butuh {points_needed} poin lagi"[:72]
                })
            sections.append({
                "title": "🔒 Poin Belum Cukup",
                "rows": rows
            })

        return await self.send_interactive_list(
            to=to,
            header_text=f"Reward {merchant_name}",
            body_text=f"""💎 Poin Anda: *{customer_points}*

Pilih reward untuk melihat detail atau menukarnya:""",
            button_text="Pilih Reward",
            sections=sections,
            footer_text="Data dari dashboard owner - Real-time!"
        )

    async def send_transaction_history(
        self,
        to: str,
        customer_name: str,
        merchant_name: str,
        merchant_id: str,
        transactions: List[Dict]
    ) -> Dict:
        """
        Button 2: 📊 RIWAYAT TRANSAKSI

        Shows customer's transaction history with this merchant (REAL-TIME)
        - Every new transaction from owner dashboard → appears instantly here
        - Shows: date, amount, points earned, transaction type

        Data source: Owner creates transaction → Firestore → WhatsApp
        """
        if not transactions:
            return await self.send_text(
                to=to,
                message=f"""📭 Belum Ada Transaksi

Anda belum pernah bertransaksi di *{merchant_name}*.

Yuk mulai belanja dan kumpulkan poin! 💎

_GiftuPoint - Your Loyalty Wallet_"""
            )

        # Limit to last 10 transactions
        recent_transactions = transactions[:10]

        # Build message
        message = f"""📊 *Riwayat Transaksi*
{merchant_name}

━━━━━━━━━━━━━━━━━
"""

        from datetime import datetime
        for idx, txn in enumerate(recent_transactions, 1):
            txn_type = txn.get("transaction_type", "earn")
            points = txn.get("points_earned", 0)
            amount = txn.get("transaction_amount", 0)
            created_at = txn.get("created_at")

            # Format date
            date_str = "Hari ini"
            if created_at and isinstance(created_at, datetime):
                date_str = created_at.strftime("%d/%m/%Y")

            # Icon based on type
            icon = "💰" if txn_type == "earn" else "🎁"
            points_str = f"+{points}" if points >= 0 else str(points)

            message += f"""
{idx}. {icon} {date_str}
   Rp {amount:,} → {points_str} poin
"""

        message += f"""
━━━━━━━━━━━━━━━━━

Total {len(transactions)} transaksi
Data real-time dari dashboard owner

_GiftuPoint - Your Loyalty Wallet_"""

        return await self.send_text(to=to, message=message)

    async def send_merchant_promotions(
        self,
        to: str,
        customer_name: str,
        merchant_name: str,
        merchant_id: str,
        promotions: List[Dict]
    ) -> Dict:
        """
        Button 3: 📢 PESAN & PENAWARAN

        Shows owner's promotional messages and offers (REAL-TIME)
        - Owner creates promotion in dashboard → instantly appears here
        - Owner creates "Kirim Notifikasi" → instantly appears here
        - Owner creates "Pesan Blasting Dipersonalisasi" → appears here

        Data source: Owner dashboard → Firestore broadcasts/notifications → WhatsApp
        """
        if not promotions:
            return await self.send_text(
                to=to,
                message=f"""📭 Belum Ada Penawaran

Belum ada pesan atau penawaran dari *{merchant_name}*.

Kami akan segera mengirimkan penawaran menarik! 📢

_GiftuPoint - Your Loyalty Wallet_"""
            )

        # Build sections for interactive list
        sections = []
        rows = []

        for promo in promotions[:10]:  # Max 10 recent promos
            promo_title = promo.get("title", "Penawaran Spesial")[:24]
            promo_date = promo.get("created_at", "")

            # Format date
            from datetime import datetime
            date_str = "Baru"
            if promo_date and isinstance(promo_date, datetime):
                days_ago = (datetime.utcnow() - promo_date).days
                if days_ago == 0:
                    date_str = "Hari ini"
                elif days_ago == 1:
                    date_str = "Kemarin"
                else:
                    date_str = f"{days_ago} hari lalu"

            rows.append({
                "id": f"promo_{promo.get('id')}",
                "title": promo_title,
                "description": f"{date_str} • Tap untuk detail"[:72]
            })

        sections.append({
            "title": f"Pesan dari {merchant_name}",
            "rows": rows
        })

        return await self.send_interactive_list(
            to=to,
            header_text="📢 Pesan & Penawaran",
            body_text=f"""Halo {customer_name}! 👋

*{merchant_name}* punya {len(promotions)} pesan untuk Anda.

Pilih untuk melihat detail:""",
            button_text="Lihat Pesan",
            sections=sections,
            footer_text="Data dari dashboard owner - Real-time!"
        )

    # ==================== UTILITY FUNCTIONS ====================

    async def mark_as_read(self, message_id: str) -> Dict:
        """Mark message as read"""
        payload = {
            "messaging_product": "whatsapp",
            "status": "read",
            "message_id": message_id
        }

        return await self._make_api_call("messages", payload)


# Singleton instance
meta_service = WhatsAppMetaService() if settings.META_ACCESS_TOKEN and settings.META_PHONE_NUMBER_ID else None
