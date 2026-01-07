"""
WhatsApp Twilio Business API Service
Complete implementation for GiftuPoint multi-tenant loyalty platform

Features:
- Template Messages (Marketing & Utility)
- Interactive Messages (Buttons, Lists)
- Carousel Messages (Multi-Product Messages)
- Media Messages (Images, Videos)
- Promotional campaigns
- Transaction notifications

Multi-Tenant: ONE WhatsApp number serves ALL business owners
"""

from twilio.rest import Client
from twilio.base.exceptions import TwilioRestException
from typing import Optional, List, Dict, Any
import logging
import json
from ..core.config import settings

logger = logging.getLogger(__name__)


class WhatsAppTwilioService:
    """
    Advanced WhatsApp Twilio Business API Service

    GiftuPoint WhatsApp Business Account
    This ONE account is the BRIDGE between ALL business owners and their customers
    """

    def __init__(self):
        if not settings.TWILIO_ACCOUNT_SID or not settings.TWILIO_AUTH_TOKEN:
            raise ValueError("Twilio credentials not configured. Please set TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN.")

        self.account_sid = settings.TWILIO_ACCOUNT_SID
        self.auth_token = settings.TWILIO_AUTH_TOKEN
        self.from_number = f"whatsapp:{settings.TWILIO_WHATSAPP_NUMBER}"  # whatsapp:+6285123342224

        # Initialize Twilio client
        self.client = Client(self.account_sid, self.auth_token)

    def _format_to_number(self, to: str) -> str:
        """Format phone number for Twilio WhatsApp"""
        if not to.startswith("whatsapp:"):
            # Remove + if present and add whatsapp: prefix
            clean_number = to.replace("+", "")
            
            # Validate phone number format (should be digits only after country code)
            if not clean_number.isdigit():
                logger.warning(f"⚠️ Phone number contains non-digits: {to}")
                clean_number = ''.join(filter(str.isdigit, clean_number))
            
            # Must start with country code (not 0)
            if clean_number.startswith("0"):
                logger.warning(f"⚠️ Phone number starts with 0, should have country code: {to}")
            
            formatted = f"whatsapp:+{clean_number}"
            logger.info(f"📱 Formatted phone: {to} → {formatted}")
            return formatted
        return to

    async def _send_message(self, to: str, **kwargs) -> Dict[str, Any]:
        """Send message via Twilio API"""
        try:
            to_number = self._format_to_number(to)
            
            logger.info(f"📤 Twilio send: to={to_number}, from={self.from_number}, kwargs={kwargs}")

            message = self.client.messages.create(
                from_=self.from_number,
                to=to_number,
                **kwargs
            )

            logger.info(f"✅ Twilio WhatsApp API success: {message.sid}")
            return {
                "success": True,
                "message_id": message.sid,
                "status": message.status,
                "response": message
            }
        except TwilioRestException as e:
            logger.error(f"❌ Twilio WhatsApp API error: {e.msg} (Code: {e.code}, Status: {e.status})")
            logger.error(f"❌ Error details: {e.details if hasattr(e, 'details') else 'No details'}")
            return {
                "success": False,
                "error": str(e.msg),
                "error_code": e.code,
                "error_status": e.status
            }
        except Exception as e:
            logger.error(f"❌ WhatsApp API error: {str(e)}")
            return {
                "success": False,
                "error": str(e)
            }

    # ==================== TEXT MESSAGES ====================

    async def send_text(self, to: str, message: str) -> Dict:
        """Send simple text message"""
        logger.info(f"📝 Sending text message to {to}, length: {len(message)} chars")
        logger.info(f"📝 Message preview: {message[:100]}...")
        return await self._send_message(to=to, body=message)

    # ==================== TEMPLATE MESSAGES ====================

    async def send_template(
        self,
        to: str,
        content_sid: str,
        content_variables: Optional[Dict[str, str]] = None
    ) -> Dict:
        """
        Send template message (Marketing or Utility).
        Templates must be pre-approved via Twilio Content API.

        Args:
            to: Recipient WhatsApp number
            content_sid: Content template SID from Twilio (starts with HX...)
            content_variables: Variables to replace in template (e.g., {"1": "value1", "2": "value2"})
        """
        kwargs = {
            "content_sid": content_sid
        }

        if content_variables:
            # Twilio requires content_variables to be a JSON string
            kwargs["content_variables"] = json.dumps(content_variables)
            logger.info(f"📤 Sending template {content_sid} with variables: {content_variables}")

        return await self._send_message(to=to, **kwargs)

    async def send_welcome_carousel(self, to: str, customer_name: str, store_name: str) -> Dict:
        """
        Send welcome message with category carousel.
        Template: welcome_category_carousel (MARKETING)

        Multi-tenant: Personalized per business owner
        """
        # Use Twilio Content SID for pre-approved template
        return await self.send_template(
            to=to,
            content_sid=settings.TWILIO_TEMPLATE_WELCOME_CAROUSEL,
            content_variables={
                "1": customer_name,
                "2": store_name
            }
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
        return await self.send_template(
            to=to,
            content_sid=settings.TWILIO_TEMPLATE_TRANSACTION_CONFIRMATION,
            content_variables={
                "1": str(points_earned),
                "2": store_name,
                "3": str(total_points)
            }
        )

    async def send_voucher(
        self,
        to: str,
        merchant_name: str,
        reward_name: str,
        voucher_code: str,
        expiry_date: str,
        media_url: Optional[str] = None
    ) -> Dict:
        """
        Send voucher with barcode.
        Template: voucher_delivery (MARKETING with image header)

        Multi-tenant: Merchant-specific vouchers
        """
        variables = {
            "1": merchant_name,
            "2": reward_name,
            "3": voucher_code,
            "4": expiry_date
        }

        kwargs = {
            "content_sid": settings.TWILIO_TEMPLATE_VOUCHER_DELIVERY,
            "content_variables": variables
        }

        # Add media URL if provided
        if media_url:
            kwargs["media_url"] = [media_url]

        return await self._send_message(to=to, **kwargs)

    async def send_promotional_message(
        self,
        to: str,
        merchant_name: str,
        offer_title: str,
        offer_description: str,
        expiry_date: str,
        media_url: Optional[str] = None
    ) -> Dict:
        """
        Send promotional message from business owner.
        Template: promotional_offer (MARKETING)

        Multi-tenant: Business owner creates promos for their customers
        Feature: Owner dashboard → Create Promotion → Send to customers
        """
        variables = {
            "1": merchant_name,
            "2": offer_title,
            "3": offer_description,
            "4": expiry_date
        }

        kwargs = {
            "content_sid": settings.TWILIO_TEMPLATE_PROMOTIONAL_OFFER,
            "content_variables": variables
        }

        if media_url:
            kwargs["media_url"] = [media_url]

        return await self._send_message(to=to, **kwargs)

    # ==================== INTERACTIVE MESSAGES ====================

    async def send_interactive_buttons(
        self,
        to: str,
        body_text: str,
        buttons: List[Dict[str, str]],
        header_text: Optional[str] = None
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

        # Build Twilio persistent menu format
        actions = []
        for btn in buttons:
            actions.append({
                "title": btn["title"],
                "id": btn["id"]
            })

        # Twilio interactive message format
        persistent_action = [f"action_{i+1}:{btn['id']}" for i, btn in enumerate(buttons)]

        # Build message body with buttons
        message_body = body_text
        if header_text:
            message_body = f"*{header_text}*\n\n{body_text}"

        # Add button options to message
        message_body += "\n\nPilih salah satu:"
        for i, btn in enumerate(buttons, 1):
            message_body += f"\n{i}. {btn['title']}"

        return await self._send_message(
            to=to,
            body=message_body,
            persistent_action=persistent_action
        )

    async def send_interactive_list(
        self,
        to: str,
        body_text: str,
        button_text: str,
        sections: List[Dict],
        header_text: Optional[str] = None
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
            }
        ]
        """
        # Build list message for Twilio
        # Twilio supports list messages - format the sections into the body
        message_body = ""
        if header_text:
            message_body = f"*{header_text}*\n\n"

        message_body += f"{body_text}\n\n"

        # Add sections
        for section in sections:
            message_body += f"\n*{section['title']}*\n"
            for row in section.get('rows', []):
                message_body += f"• {row['title']} - {row.get('description', '')}\n"

        message_body += f"\nBalas dengan nomor pilihan Anda atau '{button_text}'"

        return await self._send_message(to=to, body=message_body)

    async def send_main_menu(self, to: str, customer_name: str, merchant_name: str = "GiftuPoint") -> Dict:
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
            ]
        )

    async def send_rewards_list(
        self,
        to: str,
        customer_points: int,
        available_rewards: List[Dict],
        locked_rewards: List[Dict],
        merchant_name: str = "GiftuPoint"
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
            sections=sections
        )

    # ==================== MEDIA MESSAGES ====================

    async def send_image(
        self,
        to: str,
        image_url: str,
        caption: Optional[str] = None
    ) -> Dict:
        """
        Send image message

        Feature: Business owner can send images (promo posters, new menu items)
        Multi-tenant: Each owner can broadcast images to their customers
        """
        kwargs = {
            "media_url": [image_url]
        }

        if caption:
            kwargs["body"] = caption

        return await self._send_message(to=to, **kwargs)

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

        # Limit to 10 cards (Twilio carousel limitation is 30, but we keep 10 for UX)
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
            sections=sections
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
            buttons=buttons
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
            sections=sections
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
            sections=sections
        )

    # ==================== UTILITY FUNCTIONS ====================

    async def mark_as_read(self, message_sid: str) -> Dict:
        """Mark message as read (Twilio handles this automatically for most cases)"""
        # Twilio automatically marks messages as delivered/read
        # This is a placeholder for compatibility
        logger.info(f"Message {message_sid} marked as read (Twilio auto-handles)")
        return {"success": True, "message_id": message_sid}


# Singleton instance
twilio_service = WhatsAppTwilioService() if settings.TWILIO_ACCOUNT_SID and settings.TWILIO_AUTH_TOKEN else None
