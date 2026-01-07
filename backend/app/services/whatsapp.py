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
        self.phone_number = settings.TWILIO_WHATSAPP_NUMBER
        self.provider = settings.WHATSAPP_PROVIDER  # "twilio" or "meta"

        # Initialize the appropriate service based on provider
        self.twilio_service = None
        self.meta_service = None
        
        if self.provider == "twilio":
            # Initialize Twilio service
            if settings.TWILIO_ACCOUNT_SID and settings.TWILIO_AUTH_TOKEN:
                from .whatsapp_twilio import twilio_service
                self.twilio_service = twilio_service
                logger.info("✅ Twilio WhatsApp Business API initialized")
                logger.info(f"📱 GiftuPoint WhatsApp: {self.phone_number}")
            else:
                logger.warning("⚠️ Twilio WhatsApp credentials not configured")
        else:
            # Initialize Meta service (legacy)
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
        """Send WhatsApp message via configured provider (Twilio or Meta)"""
        
        if self.provider == "twilio":
            if not self.twilio_service:
                raise ValueError("Twilio WhatsApp credentials not configured")
            try:
                if image_url:
                    return await self.twilio_service.send_media(to=to, media_url=image_url, caption=message)
                else:
                    return await self.twilio_service.send_text(to=to, message=message)
            except Exception as e:
                logger.error(f"Twilio WhatsApp API error: {str(e)}")
                return {"success": False, "error": str(e)}
        else:
            if not self.meta_service:
                raise ValueError("Meta Business API credentials not configured")
            try:
                if image_url:
                    return await self.meta_service.send_image(to=to, image_url=image_url, caption=message)
                else:
                    return await self.meta_service.send_text(to=to, message=message)
            except Exception as e:
                logger.error(f"Meta Business API error: {str(e)}")
                return {"success": False, "error": str(e)}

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
        Send points earned notification

        Feature: Automatic notification when customer makes purchase
        Multi-tenant: Store name is merchant-specific
        Template: transaction_confirmation (UTILITY)
        """
        logger.info(f"📤 send_points_notification called: to={customer_whatsapp}, points={points_earned}, store={store_name}")
        
        # Build the message
        message = f"""🎉 Selamat, {customer_name}!

Anda mendapatkan *{points_earned} poin* dari {store_name}!

💎 Total Poin Anda: *{total_points}*

Tukarkan poin Anda dengan reward menarik! 🎁

_GiftuPoint - Your Loyalty Rewards_"""

        if self.provider == "twilio" and self.twilio_service:
            try:
                # Try template first if available
                template_sid = settings.TWILIO_TEMPLATE_TRANSACTION_CONFIRMATION
                logger.info(f"📋 Transaction template SID: {template_sid or 'NOT CONFIGURED'}")
                
                # Check if template is actually configured (not None or empty string)
                if template_sid and template_sid.strip():
                    logger.info(f"📤 Sending transaction template to {customer_whatsapp}")
                    result = await self.twilio_service.send_template(
                        to=customer_whatsapp,
                        content_sid=template_sid,
                        content_variables={
                            "1": customer_name,
                            "2": str(points_earned),
                            "3": store_name,
                            "4": str(total_points)
                        }
                    )
                    logger.info(f"📬 Transaction template result: {result}")
                    return result
                else:
                    # Fallback to text
                    logger.info(f"📤 No template configured, sending text to {customer_whatsapp}")
                    result = await self.twilio_service.send_text(to=customer_whatsapp, message=message)
                    logger.info(f"📬 Text send result: {result}")
                    return result
            except Exception as e:
                logger.warning(f"Twilio template failed, falling back to text: {str(e)}")
                return await self.send_message(customer_whatsapp, message)
                return await self.send_message(customer_whatsapp, message)
        elif self.meta_service:
            try:
                return await self.meta_service.send_transaction_confirmation(
                    to=customer_whatsapp,
                    store_name=store_name,
                    points_earned=points_earned,
                    total_points=total_points
                )
            except Exception as e:
                logger.warning(f"Meta template failed, falling back to text: {str(e)}")
                return await self.send_message(customer_whatsapp, message)
        else:
            raise ValueError("No WhatsApp provider configured")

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
        Send redemption confirmation

        Feature: Automatic notification when customer redeems reward
        Multi-tenant: Voucher code is unique per merchant
        Template: voucher_delivery (MARKETING)
        """
        # Build the message
        message = f"""✨ Penukaran Reward Berhasil!

Halo *{customer_name}*,

Anda telah menukarkan *{reward_name}* dengan {points_used} poin di {store_name}.

🎟️ *KODE PENUKARAN*
*{redemption_code}*

Tunjukkan kode ini ke kasir untuk mengambil reward Anda.

💎 Sisa Poin Anda: *{remaining_points}*

_GiftuPoint - Your Loyalty Rewards_"""

        if self.provider == "twilio" and self.twilio_service:
            try:
                if settings.TWILIO_TEMPLATE_VOUCHER_DELIVERY:
                    return await self.twilio_service.send_template(
                        to=customer_whatsapp,
                        content_sid=settings.TWILIO_TEMPLATE_VOUCHER_DELIVERY,
                        content_variables={
                            "1": customer_name,
                            "2": reward_name,
                            "3": redemption_code,
                            "4": store_name
                        }
                    )
                return await self.twilio_service.send_text(to=customer_whatsapp, message=message)
            except Exception as e:
                logger.warning(f"Twilio template failed, falling back to text: {str(e)}")
                return await self.send_message(customer_whatsapp, message)
        elif self.meta_service:
            try:
                return await self.meta_service.send_voucher(
                    to=customer_whatsapp,
                    merchant_name=store_name,
                    reward_name=reward_name,
                    voucher_code=redemption_code,
                    expiry_date="30 hari"
                )
            except Exception as e:
                logger.warning(f"Meta template failed, falling back to text: {str(e)}")
                return await self.send_message(customer_whatsapp, message)
        else:
            raise ValueError("No WhatsApp provider configured")

    async def send_welcome_message(
        self,
        customer_whatsapp: str,
        customer_name: str,
        store_name: str
    ) -> Dict[str, any]:
        """
        Send welcome message to new customer

        Feature: Onboard new customers with interactive carousel
        Multi-tenant: Welcome message is personalized per merchant
        Template: welcome_category_carousel (MARKETING)
        """
        # Build the message
        message = f"""👋 Selamat Datang, *{customer_name}*!

Terima kasih telah bergabung dengan program loyalitas GiftuPoint di {store_name}!

🎁 Dapatkan poin setiap pembelanjaan
💎 Tukarkan poin dengan reward menarik
📱 Pantau poin Anda via WhatsApp ini

Yuk mulai kumpulkan poin sekarang! ✨

_GiftuPoint - Your Loyalty Rewards_"""

        if self.provider == "twilio" and self.twilio_service:
            try:
                if settings.TWILIO_TEMPLATE_WELCOME_CAROUSEL:
                    return await self.twilio_service.send_template(
                        to=customer_whatsapp,
                        content_sid=settings.TWILIO_TEMPLATE_WELCOME_CAROUSEL,
                        content_variables={
                            "1": customer_name,
                            "2": store_name
                        }
                    )
                return await self.twilio_service.send_text(to=customer_whatsapp, message=message)
            except Exception as e:
                logger.warning(f"Twilio template failed, falling back to text: {str(e)}")
                return await self.send_message(customer_whatsapp, message)
        elif self.meta_service:
            try:
                return await self.meta_service.send_welcome_carousel(
                    to=customer_whatsapp,
                    customer_name=customer_name,
                    store_name=store_name
                )
            except Exception as e:
                logger.warning(f"Meta template failed, falling back to text: {str(e)}")
                return await self.send_message(customer_whatsapp, message)
        else:
            raise ValueError("No WhatsApp provider configured")

    async def send_welcome_with_points(
        self,
        customer_whatsapp: str,
        customer_name: str,
        store_name: str,
        points_earned: int,
        tier: str = "BRONZE",
        tier_emoji: str = "🥉"
    ) -> Dict[str, any]:
        """
        Send welcome message with bonus points to new customer

        Feature: Onboard new customers with welcome bonus points
        Multi-tenant: Welcome message is personalized per merchant
        Template: welcome_with_points (UTILITY)
        
        Used when adding new customer via "Kirim Poin Pertama" feature
        """
        logger.info(f"📤 send_welcome_with_points called: to={customer_whatsapp}, store={store_name}, points={points_earned}")
        
        # Build the message
        message = f"""Selamat datang di {store_name}, {customer_name}! 🎉

Anda sekarang adalah member *{tier}* {tier_emoji}.

Sebagai hadiah selamat datang, *+{points_earned} Poin Reward* telah ditambahkan ke dompet {store_name} Anda.

💎 Total Poin: *{points_earned}*

Kumpulkan poin di setiap transaksi dan tukarkan dengan hadiah menarik!

_GiftuPoint - Your Loyalty Rewards_"""

        if self.provider == "twilio" and self.twilio_service:
            try:
                template_sid = settings.TWILIO_TEMPLATE_WELCOME_CAROUSEL
                logger.info(f"📋 Template SID: {template_sid or 'NOT CONFIGURED'}")
                
                # Check if template is actually configured (not None or empty string)
                if template_sid and template_sid.strip():
                    logger.info(f"📤 Sending template message to {customer_whatsapp}")
                    result = await self.twilio_service.send_template(
                        to=customer_whatsapp,
                        content_sid=template_sid,
                        content_variables={
                            "1": store_name,
                            "2": customer_name,
                            "3": tier,
                            "4": tier_emoji,
                            "5": str(points_earned)
                        }
                    )
                    logger.info(f"📬 Template send result: {result}")
                    return result
                else:
                    logger.info(f"📤 No template configured, sending text message to {customer_whatsapp}")
                    result = await self.twilio_service.send_text(to=customer_whatsapp, message=message)
                    logger.info(f"📬 Text send result: {result}")
                    return result
            except Exception as e:
                logger.warning(f"Twilio welcome with points template failed, falling back to text: {str(e)}")
                return await self.send_message(customer_whatsapp, message)
                return await self.send_message(customer_whatsapp, message)
        elif self.meta_service:
            # Fallback to text for Meta
            return await self.send_message(customer_whatsapp, message)
        else:
            raise ValueError("No WhatsApp provider configured")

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
        """
        # Build fallback message
        message = f"""🎉 *{offer_title}*

{offer_description}

📅 Berlaku hingga: {expiry_date}

_Promo dari {merchant_name}_
_GiftuPoint - Your Loyalty Rewards_"""

        if self.provider == "twilio" and self.twilio_service:
            try:
                if settings.TWILIO_TEMPLATE_PROMOTIONAL_OFFER:
                    return await self.twilio_service.send_template(
                        to=customer_whatsapp,
                        content_sid=settings.TWILIO_TEMPLATE_PROMOTIONAL_OFFER,
                        content_variables={
                            "1": merchant_name,
                            "2": offer_title,
                            "3": offer_description,
                            "4": expiry_date
                        }
                    )
                return await self.twilio_service.send_text(to=customer_whatsapp, message=message)
            except Exception as e:
                logger.error(f"Twilio promotional message failed: {str(e)}")
                return {"success": False, "error": str(e)}
        elif self.meta_service:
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
                logger.error(f"Meta promotional message failed: {str(e)}")
                return {"success": False, "error": str(e)}
        else:
            raise ValueError("No WhatsApp provider configured")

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
        # Build fallback message
        message = f"""🏠 *Menu Utama*

Halo *{customer_name}*! 👋

Pilih salah satu opsi berikut:
1️⃣ Cek Poin
2️⃣ Lihat Reward
3️⃣ Riwayat Transaksi

_Balas dengan angka untuk memilih_
_{merchant_name} - GiftuPoint_"""

        if self.provider == "twilio" and self.twilio_service:
            try:
                return await self.twilio_service.send_text(to=customer_whatsapp, message=message)
            except Exception as e:
                logger.error(f"Twilio main menu failed: {str(e)}")
                return {"success": False, "error": str(e)}
        elif self.meta_service:
            try:
                return await self.meta_service.send_main_menu(
                    to=customer_whatsapp,
                    customer_name=customer_name,
                    merchant_name=merchant_name
                )
            except Exception as e:
                logger.warning(f"Meta main menu failed, falling back to text: {str(e)}")
                return await self.send_message(customer_whatsapp, message)
        else:
            raise ValueError("No WhatsApp provider configured")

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
        # Build rewards text message
        rewards_text = f"""🎁 *Katalog Reward - {merchant_name}*

💎 Poin Anda: *{customer_points}*

✅ *Reward Tersedia:*
"""
        for i, reward in enumerate(available_rewards[:5], 1):
            rewards_text += f"{i}. {reward.get('name', 'Reward')} - {reward.get('points_required', 0)} poin\n"
        
        if locked_rewards:
            rewards_text += "\n🔒 *Reward Terkunci:*\n"
            for reward in locked_rewards[:3]:
                rewards_text += f"• {reward.get('name', 'Reward')} - {reward.get('points_required', 0)} poin\n"
        
        rewards_text += "\n_Balas dengan nomor reward untuk tukar_"

        if self.provider == "twilio" and self.twilio_service:
            try:
                return await self.twilio_service.send_text(to=customer_whatsapp, message=rewards_text)
            except Exception as e:
                logger.error(f"Twilio rewards catalog failed: {str(e)}")
                return {"success": False, "error": str(e)}
        elif self.meta_service:
            try:
                return await self.meta_service.send_rewards_list(
                    to=customer_whatsapp,
                    customer_points=customer_points,
                    available_rewards=available_rewards,
                    locked_rewards=locked_rewards,
                    merchant_name=merchant_name
                )
            except Exception as e:
                logger.warning(f"Meta rewards list failed, falling back to text: {str(e)}")
                return await self.send_message(customer_whatsapp, rewards_text)
        else:
            raise ValueError("No WhatsApp provider configured")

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
        """
        # Build fallback text message
        message = f"""💳 *Kartu Loyalitas Anda*

Halo *{customer_name}*!

Anda memiliki {len(memberships)} kartu loyalitas:
"""
        for i, m in enumerate(memberships[:5], 1):
            message += f"\n{i}. *{m.get('merchant_name', 'Merchant')}*\n   💎 {m.get('points', 0)} poin\n"
        
        message += "\n_Balas dengan nomor untuk lihat detail_"

        if self.provider == "twilio" and self.twilio_service:
            try:
                return await self.twilio_service.send_text(to=customer_whatsapp, message=message)
            except Exception as e:
                logger.error(f"Twilio cards carousel failed: {str(e)}")
                return {"success": False, "error": str(e)}
        elif self.meta_service:
            try:
                return await self.meta_service.send_loyalty_cards_carousel(
                    to=customer_whatsapp,
                    customer_name=customer_name,
                    memberships=memberships
                )
            except Exception as e:
                logger.warning(f"Meta cards carousel failed, falling back to text: {str(e)}")
                return await self.send_message(customer_whatsapp, message)
        else:
            raise ValueError("No WhatsApp provider configured")

    async def send_single_card_detail(
        self,
        customer_whatsapp: str,
        customer_name: str,
        membership: Dict
    ) -> Dict[str, any]:
        """
        Multi-Card Feature: Show detailed view of specific loyalty card
        """
        # Build fallback text message
        merchant_name = membership.get('merchant_name', 'Merchant')
        points = membership.get('points', 0)
        tier = membership.get('tier', 'Bronze')
        
        message = f"""💳 *Detail Kartu - {merchant_name}*

👤 *{customer_name}*
💎 Poin: *{points}*
🏆 Tier: *{tier}*

Pilih opsi:
1️⃣ Lihat Reward
2️⃣ Riwayat Transaksi
3️⃣ Pesan & Penawaran

_Balas dengan angka untuk memilih_"""

        if self.provider == "twilio" and self.twilio_service:
            try:
                return await self.twilio_service.send_text(to=customer_whatsapp, message=message)
            except Exception as e:
                logger.error(f"Twilio card detail failed: {str(e)}")
                return {"success": False, "error": str(e)}
        elif self.meta_service:
            try:
                return await self.meta_service.send_single_card_detail(
                    to=customer_whatsapp,
                    customer_name=customer_name,
                    membership=membership
                )
            except Exception as e:
                logger.warning(f"Meta card detail failed, falling back to text: {str(e)}")
                return await self.send_message(customer_whatsapp, message)
        else:
            raise ValueError("No WhatsApp provider configured")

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
        """
        # Build fallback text message
        message = f"""🎁 *Reward - {merchant_name}*

💎 Poin Anda: *{customer_points}*

"""
        for i, r in enumerate(rewards[:5], 1):
            status = "✅" if customer_points >= r.get('points_required', 0) else "🔒"
            message += f"{status} {r.get('name', 'Reward')} - {r.get('points_required', 0)} poin\n"
        
        message += "\n_Balas dengan nama reward untuk tukar_"

        if self.provider == "twilio" and self.twilio_service:
            try:
                return await self.twilio_service.send_text(to=customer_whatsapp, message=message)
            except Exception as e:
                logger.error(f"Twilio merchant rewards failed: {str(e)}")
                return {"success": False, "error": str(e)}
        elif self.meta_service:
            try:
                return await self.meta_service.send_merchant_rewards(
                    to=customer_whatsapp,
                    customer_points=customer_points,
                    merchant_name=merchant_name,
                    merchant_id=merchant_id,
                    rewards=rewards
                )
            except Exception as e:
                logger.warning(f"Meta merchant rewards failed, falling back to text: {str(e)}")
                return await self.send_message(customer_whatsapp, message)
        else:
            raise ValueError("No WhatsApp provider configured")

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
        """
        # Build fallback text message
        message = f"""📊 *Riwayat Transaksi - {merchant_name}*

👤 *{customer_name}*

"""
        for t in transactions[:5]:
            date = t.get('date', 'N/A')
            amount = t.get('amount', 0)
            points = t.get('points_earned', 0)
            message += f"📅 {date}\n   Rp {amount:,} → +{points} poin\n\n"
        
        if not transactions:
            message += "_Belum ada transaksi_"

        if self.provider == "twilio" and self.twilio_service:
            try:
                return await self.twilio_service.send_text(to=customer_whatsapp, message=message)
            except Exception as e:
                logger.error(f"Twilio transaction history failed: {str(e)}")
                return {"success": False, "error": str(e)}
        elif self.meta_service:
            try:
                return await self.meta_service.send_transaction_history(
                    to=customer_whatsapp,
                    customer_name=customer_name,
                    merchant_name=merchant_name,
                    merchant_id=merchant_id,
                    transactions=transactions
                )
            except Exception as e:
                logger.warning(f"Meta transaction history failed, falling back to text: {str(e)}")
                return await self.send_message(customer_whatsapp, message)
        else:
            raise ValueError("No WhatsApp provider configured")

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
        """
        # Build fallback text message
        message = f"""📢 *Pesan & Penawaran - {merchant_name}*

"""
        for p in promotions[:5]:
            title = p.get('title', 'Promo')
            desc = p.get('description', '')
            message += f"🎉 *{title}*\n{desc}\n\n"
        
        if not promotions:
            message += "_Belum ada penawaran aktif_"

        if self.provider == "twilio" and self.twilio_service:
            try:
                return await self.twilio_service.send_text(to=customer_whatsapp, message=message)
            except Exception as e:
                logger.error(f"Twilio merchant promotions failed: {str(e)}")
                return {"success": False, "error": str(e)}
        elif self.meta_service:
            try:
                return await self.meta_service.send_merchant_promotions(
                    to=customer_whatsapp,
                    customer_name=customer_name,
                    merchant_name=merchant_name,
                    merchant_id=merchant_id,
                    promotions=promotions
                )
            except Exception as e:
                logger.warning(f"Meta merchant promotions failed, falling back to text: {str(e)}")
                return await self.send_message(customer_whatsapp, message)
        else:
            raise ValueError("No WhatsApp provider configured")


# Singleton instance
whatsapp_service = WhatsAppService()
