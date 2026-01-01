"""
GiftuPoint WhatsApp Service
Multi-tenant WhatsApp messaging for loyalty programs
Using Meta Business API (Official BSP)

GiftuPoint WhatsApp: +6285123342224
This is the BRIDGE between ALL business owners and their customers
"""

import httpx
from typing import Optional, List, Dict
from ..core.config import settings
import logging

logger = logging.getLogger(__name__)


class WhatsAppService:
    """
    WhatsApp messaging service using Meta Business API

    Multi-Tenant Architecture:
    - ONE WhatsApp number (+6285123342224) serves ALL business owners
    - Messages are personalized per business owner
    - Customers receive messages from GiftuPoint, but content is merchant-specific
    - Data isolation via owner_id
    """

    def __init__(self):
        self.phone_number = settings.WHATSAPP_PHONE_NUMBER

        # Initialize Meta service
        self.meta_service = None
        if settings.META_ACCESS_TOKEN and settings.META_PHONE_NUMBER_ID:
            from .whatsapp_meta import meta_service
            self.meta_service = meta_service
            logger.info("✅ Meta WhatsApp Business API initialized")
            logger.info(f"📱 GiftuPoint WhatsApp: +{self.phone_number}")
        else:
            logger.warning("⚠️ Meta WhatsApp credentials not configured")

    async def send_message(
        self,
        to: str,
        message: str,
        image_url: Optional[str] = None
    ) -> Dict[str, any]:
        """Send WhatsApp message via Meta Business API"""
        if not self.meta_service:
            raise ValueError("Meta Business API credentials not configured")

        try:
            if image_url:
                return await self.meta_service.send_image(to=to, image_url=image_url, caption=message)
            else:
                return await self.meta_service.send_text(to=to, message=message)
        except Exception as e:
            logger.error(f"Meta Business API error: {str(e)}")
            return {
                "success": False,
                "error": str(e)
            }

    async def send_bulk_message(
        self,
        recipients: List[str],
        message: str,
        image_url: Optional[str] = None
    ) -> Dict[str, any]:
        """
        Send bulk WhatsApp messages

        Feature: Business owner broadcasts to all their customers
        Multi-tenant: Only sends to recipients belonging to that owner
        Use Case: Promotional campaigns, announcements
        """
        results = {
            "total": len(recipients),
            "success": 0,
            "failed": 0,
            "errors": []
        }

        async with httpx.AsyncClient(timeout=30.0) as client:
            for recipient in recipients:
                try:
                    result = await self.send_message(recipient, message, image_url)
                    if result.get("success"):
                        results["success"] += 1
                    else:
                        results["failed"] += 1
                        results["errors"].append({
                            "recipient": recipient,
                            "error": result.get("error", "Unknown error")
                        })
                except Exception as e:
                    results["failed"] += 1
                    results["errors"].append({
                        "recipient": recipient,
                        "error": str(e)
                    })
                    logger.error(f"Failed to send message to {recipient}: {str(e)}")

        return results

    async def send_points_notification(
        self,
        customer_whatsapp: str,
        customer_name: str,
        points_earned: int,
        total_points: int,
        store_name: str
    ) -> Dict[str, any]:
        """
        Send points earned notification using Meta template

        Feature: Automatic notification when customer makes purchase
        Multi-tenant: Store name is merchant-specific
        Template: transaction_confirmation (UTILITY)
        """
        if not self.meta_service:
            raise ValueError("Meta Business API not configured")

        try:
            # Use Meta transaction_confirmation template (Utility)
            return await self.meta_service.send_transaction_confirmation(
                to=customer_whatsapp,
                store_name=store_name,
                points_earned=points_earned,
                total_points=total_points
            )
        except Exception as e:
            logger.warning(f"Failed to send Meta template, falling back to text: {str(e)}")

            # Fallback to simple text message
            message = f"""🎉 Selamat, {customer_name}!

Anda mendapatkan *{points_earned} poin* dari {store_name}!

💎 Total Poin Anda: *{total_points}*

Tukarkan poin Anda dengan reward menarik! 🎁

_GiftuPoint - Your Loyalty Rewards_"""

            return await self.send_message(customer_whatsapp, message)

    async def send_redemption_notification(
        self,
        customer_whatsapp: str,
        customer_name: str,
        reward_name: str,
        points_used: int,
        remaining_points: int,
        store_name: str,
        redemption_code: str
    ) -> Dict[str, any]:
        """
        Send redemption confirmation using Meta voucher template

        Feature: Automatic notification when customer redeems reward
        Multi-tenant: Voucher code is unique per merchant
        Template: voucher_delivery (MARKETING)
        """
        if not self.meta_service:
            raise ValueError("Meta Business API not configured")

        try:
            # Use Meta voucher_delivery template (Marketing)
            return await self.meta_service.send_voucher(
                to=customer_whatsapp,
                merchant_name=store_name,
                reward_name=reward_name,
                voucher_code=redemption_code,
                expiry_date="30 hari"
            )
        except Exception as e:
            logger.warning(f"Failed to send voucher template, falling back to text: {str(e)}")

            # Fallback to simple text message
            message = f"""✨ Penukaran Reward Berhasil!

Halo *{customer_name}*,

Anda telah menukarkan *{reward_name}* dengan {points_used} poin di {store_name}.

🎟️ *KODE PENUKARAN*
*{redemption_code}*

Tunjukkan kode ini ke kasir untuk mengambil reward Anda.

💎 Sisa Poin Anda: *{remaining_points}*

_GiftuPoint - Your Loyalty Rewards_"""

            return await self.send_message(customer_whatsapp, message)

    async def send_welcome_message(
        self,
        customer_whatsapp: str,
        customer_name: str,
        store_name: str
    ) -> Dict[str, any]:
        """
        Send welcome message to new customer using Meta template

        Feature: Onboard new customers with interactive carousel
        Multi-tenant: Welcome message is personalized per merchant
        Template: welcome_category_carousel (MARKETING)
        """
        if not self.meta_service:
            raise ValueError("Meta Business API not configured")

        try:
            # Use Meta welcome_category_carousel template (Marketing)
            return await self.meta_service.send_welcome_carousel(
                to=customer_whatsapp,
                customer_name=customer_name,
                store_name=store_name
            )
        except Exception as e:
            logger.warning(f"Failed to send welcome template, falling back to text: {str(e)}")

            # Fallback to simple text message
            message = f"""👋 Selamat Datang, *{customer_name}*!

Terima kasih telah bergabung dengan program loyalitas GiftuPoint di {store_name}!

🎁 Dapatkan poin setiap pembelanjaan
💎 Tukarkan poin dengan reward menarik
📱 Pantau poin Anda via WhatsApp ini

Yuk mulai kumpulkan poin sekarang! ✨

_GiftuPoint - Your Loyalty Rewards_"""

            return await self.send_message(customer_whatsapp, message)

    async def send_promotional_message(
        self,
        customer_whatsapp: str,
        merchant_name: str,
        offer_title: str,
        offer_description: str,
        expiry_date: str,
        template_name: str = "promotional_offer",
        image_id: Optional[str] = None
    ) -> Dict[str, any]:
        """
        Send promotional message from business owner dashboard

        Feature: Owner Dashboard → Create Promotion → Send to Customers
        Multi-tenant: Each owner sends promos only to THEIR customers
        Template: promotional_offer (MARKETING)

        Use Cases:
        - Flash sales
        - New menu items
        - Special events
        - Holiday promotions
        """
        if not self.meta_service:
            raise ValueError("Meta Business API not configured")

        try:
            return await self.meta_service.send_promotional_message(
                to=customer_whatsapp,
                template_name=template_name,
                merchant_name=merchant_name,
                offer_title=offer_title,
                offer_description=offer_description,
                expiry_date=expiry_date,
                image_id=image_id
            )
        except Exception as e:
            logger.error(f"Failed to send promotional message: {str(e)}")
            return {
                "success": False,
                "error": str(e)
            }

    async def send_main_menu(
        self,
        customer_whatsapp: str,
        customer_name: str,
        merchant_name: str
    ) -> Dict[str, any]:
        """
        Send interactive main menu with buttons

        Feature: Customer can interact with loyalty program via WhatsApp
        Multi-tenant: Menu is personalized per merchant
        Interactive: Buttons for checking points, viewing rewards, contacting merchant
        """
        if not self.meta_service:
            raise ValueError("Meta Business API not configured")

        try:
            return await self.meta_service.send_main_menu(
                to=customer_whatsapp,
                customer_name=customer_name,
                merchant_name=merchant_name
            )
        except Exception as e:
            logger.error(f"Failed to send main menu: {str(e)}")
            return {
                "success": False,
                "error": str(e)
            }

    async def send_rewards_catalog(
        self,
        customer_whatsapp: str,
        customer_points: int,
        available_rewards: List[Dict],
        locked_rewards: List[Dict],
        merchant_name: str
    ) -> Dict[str, any]:
        """
        Send rewards catalog as interactive list

        Feature: Customer views available rewards from their merchant
        Multi-tenant: Each merchant has different rewards catalog
        Interactive: Customer can select reward to redeem directly
        """
        if not self.meta_service:
            raise ValueError("Meta Business API not configured")

        try:
            return await self.meta_service.send_rewards_list(
                to=customer_whatsapp,
                customer_points=customer_points,
                available_rewards=available_rewards,
                locked_rewards=locked_rewards,
                merchant_name=merchant_name
            )
        except Exception as e:
            logger.error(f"Failed to send rewards catalog: {str(e)}")
            return {
                "success": False,
                "error": str(e)
            }

    # ==================== MULTI-CARD CAROUSEL FEATURES ====================

    async def send_loyalty_cards_carousel(
        self,
        customer_whatsapp: str,
        customer_name: str,
        memberships: List[Dict]
    ) -> Dict[str, any]:
        """
        Multi-Card Feature: Send carousel of all customer's loyalty cards

        KILLER FEATURE: Customer can view ALL their loyalty cards from different merchants
        in ONE WhatsApp conversation - swipeable left/right!

        Feature: WhatsApp Super App - customer's loyalty wallet
        Multi-tenant: Shows cards from all merchants customer has joined
        Interactive: Customer can select card to view details

        Use Case:
        - Customer sends "CARDS" or "KARTU"
        - System fetches all memberships
        - Displays as swipeable carousel
        - Customer taps card to see detailed points/tier info
        """
        if not self.meta_service:
            raise ValueError("Meta Business API not configured")

        try:
            return await self.meta_service.send_loyalty_cards_carousel(
                to=customer_whatsapp,
                customer_name=customer_name,
                memberships=memberships
            )
        except Exception as e:
            logger.error(f"Failed to send loyalty cards carousel: {str(e)}")
            return {
                "success": False,
                "error": str(e)
            }

    async def send_single_card_detail(
        self,
        customer_whatsapp: str,
        customer_name: str,
        membership: Dict
    ) -> Dict[str, any]:
        """
        Multi-Card Feature: Show detailed view of specific loyalty card

        Called when customer selects a card from carousel
        Shows complete details: points, tier, transactions, total spent

        NOW WITH 3 ACTION BUTTONS:
        1. 🎁 Lihat Reward
        2. 📊 Riwayat Transaksi
        3. 📢 Pesan & Penawaran
        """
        if not self.meta_service:
            raise ValueError("Meta Business API not configured")

        try:
            return await self.meta_service.send_single_card_detail(
                to=customer_whatsapp,
                customer_name=customer_name,
                membership=membership
            )
        except Exception as e:
            logger.error(f"Failed to send card detail: {str(e)}")
            return {
                "success": False,
                "error": str(e)
            }

    # ==================== CARD ACTION BUTTONS (REAL-TIME DATA) ====================

    async def send_merchant_rewards(
        self,
        customer_whatsapp: str,
        customer_points: int,
        merchant_name: str,
        merchant_id: str,
        rewards: List[Dict]
    ) -> Dict[str, any]:
        """
        Button Action 1: 🎁 LIHAT REWARD

        REAL-TIME dari dashboard owner!
        - Owner add reward → instantly shows here
        - Owner update reward → changes reflect immediately
        - Owner delete reward → removed from list

        Data flow: Owner Dashboard → Firestore → WhatsApp
        """
        if not self.meta_service:
            raise ValueError("Meta Business API not configured")

        try:
            return await self.meta_service.send_merchant_rewards(
                to=customer_whatsapp,
                customer_points=customer_points,
                merchant_name=merchant_name,
                merchant_id=merchant_id,
                rewards=rewards
            )
        except Exception as e:
            logger.error(f"Failed to send merchant rewards: {str(e)}")
            return {"success": False, "error": str(e)}

    async def send_transaction_history(
        self,
        customer_whatsapp: str,
        customer_name: str,
        merchant_name: str,
        merchant_id: str,
        transactions: List[Dict]
    ) -> Dict[str, any]:
        """
        Button Action 2: 📊 RIWAYAT TRANSAKSI

        REAL-TIME dari dashboard owner!
        - Owner create transaction → appears instantly
        - Shows last 10 transactions
        - Updates automatically

        Data flow: Owner Dashboard → Firestore → WhatsApp
        """
        if not self.meta_service:
            raise ValueError("Meta Business API not configured")

        try:
            return await self.meta_service.send_transaction_history(
                to=customer_whatsapp,
                customer_name=customer_name,
                merchant_name=merchant_name,
                merchant_id=merchant_id,
                transactions=transactions
            )
        except Exception as e:
            logger.error(f"Failed to send transaction history: {str(e)}")
            return {"success": False, "error": str(e)}

    async def send_merchant_promotions(
        self,
        customer_whatsapp: str,
        customer_name: str,
        merchant_name: str,
        merchant_id: str,
        promotions: List[Dict]
    ) -> Dict[str, any]:
        """
        Button Action 3: 📢 PESAN & PENAWARAN

        REAL-TIME dari dashboard owner!
        - Owner create "Kirim Notifikasi" → shows here
        - Owner create broadcast → shows here
        - Owner create promotion → shows here

        Data flow: Owner Dashboard → Firestore broadcasts → WhatsApp
        """
        if not self.meta_service:
            raise ValueError("Meta Business API not configured")

        try:
            return await self.meta_service.send_merchant_promotions(
                to=customer_whatsapp,
                customer_name=customer_name,
                merchant_name=merchant_name,
                merchant_id=merchant_id,
                promotions=promotions
            )
        except Exception as e:
            logger.error(f"Failed to send merchant promotions: {str(e)}")
            return {"success": False, "error": str(e)}


# Singleton instance
whatsapp_service = WhatsAppService()
