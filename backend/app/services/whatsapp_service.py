"""
WhatsApp Service using Twilio API
Handles sending utility messages for GiftuPoint multi-tenant loyalty system

Templates (all UTILITY category):
1. giftupoint_notification - Transaction/Welcome with Quick Reply buttons
2. giftupoint_redemption - Redemption confirmation with Quick Reply buttons
3. giftupoint_promo - Point rules/promo broadcast (text only)
"""

import os
from typing import List, Dict
from twilio.rest import Client
from twilio.base.exceptions import TwilioRestException
import logging
import json

logger = logging.getLogger(__name__)


class WhatsAppService:
    """Service for sending WhatsApp messages via Twilio"""

    def __init__(self):
        self.account_sid = os.getenv("TWILIO_ACCOUNT_SID")
        self.auth_token = os.getenv("TWILIO_AUTH_TOKEN")
        
        # Get WhatsApp number and ensure it has whatsapp: prefix
        raw_number = os.getenv("TWILIO_WHATSAPP_NUMBER", "+6285123342224")
        if not raw_number.startswith("whatsapp:"):
            self.whatsapp_number = f"whatsapp:{raw_number}"
        else:
            self.whatsapp_number = raw_number

        # Template SIDs (from Twilio Content Template Builder)
        self.template_notification = os.getenv("TWILIO_TEMPLATE_NOTIFICATION")  # giftupoint_notification
        self.template_redemption = os.getenv("TWILIO_TEMPLATE_REDEMPTION")      # giftupoint_redemption
        self.template_promo = os.getenv("TWILIO_TEMPLATE_PROMO")                # giftupoint_promo

        if not self.account_sid or not self.auth_token:
            logger.warning("Twilio credentials not configured. WhatsApp service disabled.")
            self.client = None
        else:
            self.client = Client(self.account_sid, self.auth_token)
            logger.info(f"WhatsApp service initialized with number: {self.whatsapp_number}")
            logger.info(f"Templates: notification={self.template_notification}, redemption={self.template_redemption}, promo={self.template_promo}")

    def _format_whatsapp_number(self, phone: str) -> str:
        """Format phone number for WhatsApp"""
        # Remove any non-digit characters
        phone = ''.join(filter(str.isdigit, phone))

        # Add country code if not present (assume Indonesia +62)
        if not phone.startswith('62'):
            if phone.startswith('0'):
                phone = '62' + phone[1:]
            else:
                phone = '62' + phone

        return f"whatsapp:+{phone}"

    def _format_currency(self, amount: int) -> str:
        """Format number as Indonesian currency string"""
        return f"{amount:,}".replace(",", ".")

    # =========================================================================
    # MAIN TEMPLATES
    # =========================================================================

    async def send_notification(
        self,
        customer_phone: str,
        customer_name: str,
        store_name: str,
        transaction_amount: int,
        points_earned: int,
        total_points: int
    ) -> bool:
        """
        Send transaction/welcome notification using giftupoint_notification template.
        
        Template: twilio/quick-reply with buttons [Cek Poin] [Lihat Reward]
        
        Variables:
        {{1}} = customer_name
        {{2}} = store_name
        {{3}} = transaction_amount
        {{4}} = points_earned
        {{5}} = total_points
        
        Args:
            customer_phone: Customer WhatsApp number
            customer_name: Customer name
            store_name: Store name
            transaction_amount: Transaction amount in IDR (0 for new member)
            points_earned: Points earned from this transaction
            total_points: Customer's total points
            
        Returns:
            bool: True if sent successfully
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return False

        if not self.template_notification:
            logger.warning("Template notification not configured, using fallback text")
            return await self._send_notification_fallback(
                customer_phone, customer_name, store_name, 
                transaction_amount, points_earned, total_points
            )

        try:
            to_number = self._format_whatsapp_number(customer_phone)
            formatted_amount = self._format_currency(transaction_amount)
            
            content_vars = {
                "1": customer_name,
                "2": store_name,
                "3": formatted_amount,
                "4": str(points_earned),
                "5": str(total_points)
            }
            
            logger.info(f"Sending notification to {customer_name} ({customer_phone})")
            
            message = self.client.messages.create(
                from_=self.whatsapp_number,
                to=to_number,
                content_sid=self.template_notification,
                content_variables=json.dumps(content_vars)
            )
            
            logger.info(f"Notification sent: SID {message.sid}")
            return True

        except TwilioRestException as e:
            logger.error(f"Failed to send notification: {e.msg} (Code: {e.code})")
            # Fallback to text message
            return await self._send_notification_fallback(
                customer_phone, customer_name, store_name,
                transaction_amount, points_earned, total_points
            )
        except Exception as e:
            logger.error(f"Unexpected error sending notification: {str(e)}")
            return False

    async def send_redemption_notification(
        self,
        customer_whatsapp: str,
        customer_name: str,
        reward_name: str,
        points_used: int,
        remaining_points: int,
        store_name: str,
        redemption_code: str
    ) -> bool:
        """
        Send redemption confirmation using giftupoint_redemption template.
        
        Template: twilio/quick-reply with buttons [Cek Poin] [Lihat Reward]
        
        Variables:
        {{1}} = customer_name
        {{2}} = reward_name
        {{3}} = points_used
        {{4}} = remaining_points
        {{5}} = store_name
        {{6}} = redemption_code
        
        Args:
            customer_whatsapp: Customer WhatsApp number
            customer_name: Customer name
            reward_name: Name of the redeemed reward
            points_used: Points deducted
            remaining_points: Customer's remaining points
            store_name: Store name
            redemption_code: Unique redemption code
            
        Returns:
            bool: True if sent successfully
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return False

        if not self.template_redemption:
            logger.warning("Template redemption not configured, using fallback text")
            return await self._send_redemption_fallback(
                customer_whatsapp, customer_name, reward_name,
                points_used, remaining_points, store_name, redemption_code
            )

        try:
            to_number = self._format_whatsapp_number(customer_whatsapp)
            
            content_vars = {
                "1": customer_name,
                "2": reward_name,
                "3": str(points_used),
                "4": str(remaining_points),
                "5": store_name,
                "6": redemption_code
            }
            
            logger.info(f"Sending redemption notification to {customer_name}")
            
            message = self.client.messages.create(
                from_=self.whatsapp_number,
                to=to_number,
                content_sid=self.template_redemption,
                content_variables=json.dumps(content_vars)
            )
            
            logger.info(f"Redemption notification sent: SID {message.sid}")
            return True

        except TwilioRestException as e:
            logger.error(f"Failed to send redemption: {e.msg} (Code: {e.code})")
            return await self._send_redemption_fallback(
                customer_whatsapp, customer_name, reward_name,
                points_used, remaining_points, store_name, redemption_code
            )
        except Exception as e:
            logger.error(f"Unexpected error sending redemption: {str(e)}")
            return False

    async def send_promo_notification(
        self,
        customer_phone: str,
        customer_name: str,
        store_name: str,
        promo_description: str,
        start_date: str,
        end_date: str,
        multiplier: int
    ) -> bool:
        """
        Send promo/point rules notification using giftupoint_promo template.
        
        Template: twilio/text (no buttons)
        
        Variables:
        {{1}} = customer_name
        {{2}} = store_name
        {{3}} = promo_description
        {{4}} = start_date
        {{5}} = end_date
        {{6}} = multiplier
        
        Args:
            customer_phone: Customer WhatsApp number
            customer_name: Customer name
            store_name: Store name
            promo_description: Promo description
            start_date: Start date string
            end_date: End date string
            multiplier: Point multiplier (e.g., 2 for 2x points)
            
        Returns:
            bool: True if sent successfully
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return False

        if not self.template_promo:
            logger.warning("Template promo not configured, using fallback text")
            return await self._send_promo_fallback(
                customer_phone, customer_name, store_name,
                promo_description, start_date, end_date, multiplier
            )

        try:
            to_number = self._format_whatsapp_number(customer_phone)
            
            content_vars = {
                "1": customer_name,
                "2": store_name,
                "3": promo_description,
                "4": start_date,
                "5": end_date,
                "6": str(multiplier)
            }
            
            logger.info(f"Sending promo notification to {customer_name}")
            
            message = self.client.messages.create(
                from_=self.whatsapp_number,
                to=to_number,
                content_sid=self.template_promo,
                content_variables=json.dumps(content_vars)
            )
            
            logger.info(f"Promo notification sent: SID {message.sid}")
            return True

        except TwilioRestException as e:
            logger.error(f"Failed to send promo: {e.msg} (Code: {e.code})")
            return await self._send_promo_fallback(
                customer_phone, customer_name, store_name,
                promo_description, start_date, end_date, multiplier
            )
        except Exception as e:
            logger.error(f"Unexpected error sending promo: {str(e)}")
            return False

    # =========================================================================
    # FALLBACK TEXT MESSAGES (when templates not configured)
    # =========================================================================

    async def _send_notification_fallback(
        self,
        customer_phone: str,
        customer_name: str,
        store_name: str,
        transaction_amount: int,
        points_earned: int,
        total_points: int
    ) -> bool:
        """Fallback text message for notification"""
        try:
            to_number = self._format_whatsapp_number(customer_phone)
            formatted_amount = self._format_currency(transaction_amount)
            
            message_body = f"""🎉 *TRANSAKSI BERHASIL!*
━━━━━━━━━━━━━━━━━━

Halo *{customer_name}* 👋

Terima kasih sudah berbelanja di *{store_name}*!

┌─────────────────┐
│ 🧾 *DETAIL TRANSAKSI*
│
│ 💵 Belanja: Rp {formatted_amount}
│ ⭐ Poin Dapat: *+{points_earned}*
└─────────────────┘

━━━━━━━━━━━━━━━━━━
💰 *TOTAL POIN: {total_points}*
━━━━━━━━━━━━━━━━━━

🎁 _Tukarkan poin dengan reward_
_menarik di toko kami!_

_Powered by GiftuPoint_ ✨"""

            message = self.client.messages.create(
                from_=self.whatsapp_number,
                to=to_number,
                body=message_body
            )

            logger.info(f"Fallback notification sent: SID {message.sid}")
            return True

        except Exception as e:
            logger.error(f"Failed to send fallback notification: {str(e)}")
            return False

    async def _send_redemption_fallback(
        self,
        customer_phone: str,
        customer_name: str,
        reward_name: str,
        points_used: int,
        remaining_points: int,
        store_name: str,
        redemption_code: str
    ) -> bool:
        """Fallback text message for redemption"""
        try:
            to_number = self._format_whatsapp_number(customer_phone)
            
            message_body = f"""*Penukaran Reward Berhasil!*

Halo {customer_name},

Selamat! Anda telah menukarkan poin:

Reward: {reward_name}
Poin terpakai: -{points_used} poin
Sisa poin: {remaining_points} poin
Di: {store_name}

---
KODE PENUKARAN:
*{redemption_code}*
---

Tunjukkan kode ini ke kasir.
Berlaku 24 jam.

_Powered by GiftuPoint_"""

            message = self.client.messages.create(
                from_=self.whatsapp_number,
                to=to_number,
                body=message_body
            )

            logger.info(f"Fallback redemption sent: SID {message.sid}")
            return True

        except Exception as e:
            logger.error(f"Failed to send fallback redemption: {str(e)}")
            return False

    async def _send_promo_fallback(
        self,
        customer_phone: str,
        customer_name: str,
        store_name: str,
        promo_description: str,
        start_date: str,
        end_date: str,
        multiplier: int
    ) -> bool:
        """Fallback text message for promo"""
        try:
            to_number = self._format_whatsapp_number(customer_phone)
            
            message_body = f"""*Promo Poin Spesial!*

Halo {customer_name},

Ada promo dari *{store_name}*!

{promo_description}

Periode: {start_date} - {end_date}
Poin: {multiplier}x lipat

Ayo bertransaksi sekarang!

_Powered by GiftuPoint_"""

            message = self.client.messages.create(
                from_=self.whatsapp_number,
                to=to_number,
                body=message_body
            )

            logger.info(f"Fallback promo sent: SID {message.sid}")
            return True

        except Exception as e:
            logger.error(f"Failed to send fallback promo: {str(e)}")
            return False

    # =========================================================================
    # UTILITY METHODS (for special use cases)
    # =========================================================================

    async def send_loyalty_cards_carousel(
        self,
        customer_whatsapp: str,
        customer_name: str,
        memberships: List[Dict]
    ) -> Dict:
        """
        Send customer's loyalty cards info as text message.
        Previously was carousel, now simplified to text.
        
        Args:
            customer_whatsapp: Customer WhatsApp number
            customer_name: Customer name
            memberships: List of membership dictionaries
            
        Returns:
            dict: Result with success status
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return {"success": False, "error": "Service not initialized"}

        try:
            to_number = self._format_whatsapp_number(customer_whatsapp)
            
            # Build cards list text
            cards_text = ""
            for i, m in enumerate(memberships, 1):
                store_name = m.get("store_name", "Toko")
                points = m.get("total_points", 0)
                tier = m.get("tier", "BRONZE")
                cards_text += f"\n{i}. {store_name}\n   Poin: {points:,} | Tier: {tier}\n"
            
            message_body = f"""*Kartu Loyalty Anda*

Halo {customer_name},

Berikut daftar kartu loyalty Anda:
{cards_text}
Gunakan poin untuk tukar reward!

_Powered by GiftuPoint_"""

            message = self.client.messages.create(
                from_=self.whatsapp_number,
                to=to_number,
                body=message_body
            )

            logger.info(f"Loyalty cards sent: SID {message.sid}")
            return {"success": True, "message_sid": message.sid}

        except Exception as e:
            logger.error(f"Failed to send loyalty cards: {str(e)}")
            return {"success": False, "error": str(e)}

    def send_multi_merchant_info(
        self,
        customer_phone: str,
        customer_name: str,
        merchant_cards: List[Dict]
    ) -> bool:
        """
        Send multi-merchant info as text message.
        
        Args:
            customer_phone: Customer WhatsApp number
            customer_name: Customer name
            merchant_cards: List of merchant card dictionaries
            
        Returns:
            bool: True if sent successfully
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return False

        try:
            to_number = self._format_whatsapp_number(customer_phone)
            
            # Build merchant list text
            merchants_text = ""
            for i, m in enumerate(merchant_cards, 1):
                store_name = m.get("store_name", "Toko")
                points = m.get("total_points", 0)
                tier = m.get("tier", "BRONZE")
                merchants_text += f"\n{i}. {store_name}\n   Poin: {points:,} | Tier: {tier}\n"
            
            message_body = f"""*Info Kartu Multi-Merchant*

Halo {customer_name},

Anda terdaftar di {len(merchant_cards)} merchant:
{merchants_text}
Tap Cek Poin untuk detail lengkap.

_Powered by GiftuPoint_"""

            message = self.client.messages.create(
                from_=self.whatsapp_number,
                to=to_number,
                body=message_body
            )

            logger.info(f"Multi-merchant info sent: SID {message.sid}")
            return True

        except Exception as e:
            logger.error(f"Failed to send multi-merchant info: {str(e)}")
            return False

    def send_deactivation_notice(
        self,
        customer_phone: str,
        customer_name: str,
        business_name: str
    ) -> bool:
        """
        Send deactivation notice to customer.
        
        Args:
            customer_phone: Customer WhatsApp number
            customer_name: Customer name
            business_name: Business name
            
        Returns:
            bool: True if sent successfully
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return False

        try:
            to_number = self._format_whatsapp_number(customer_phone)
            
            message_body = f"""*Pemberitahuan Deaktivasi*

Halo {customer_name},

Akun keanggotaan Anda di *{business_name}* akan dinonaktifkan.

Jika ada pertanyaan, silakan hubungi toko.

Terima kasih atas kesetiaan Anda.

_Powered by GiftuPoint_"""

            message = self.client.messages.create(
                from_=self.whatsapp_number,
                to=to_number,
                body=message_body
            )

            logger.info(f"Deactivation notice sent: SID {message.sid}")
            return True

        except Exception as e:
            logger.error(f"Failed to send deactivation notice: {str(e)}")
            return False

    def send_rewards_catalog(
        self,
        customer_phone: str,
        customer_name: str,
        business_name: str,
        rewards: List[Dict],
        customer_points: int
    ) -> bool:
        """
        Send rewards catalog to customer.
        
        Args:
            customer_phone: Customer WhatsApp number
            customer_name: Customer name
            business_name: Store/business name
            rewards: List of reward dictionaries
            customer_points: Customer's current points
            
        Returns:
            bool: True if sent successfully
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return False

        try:
            to_number = self._format_whatsapp_number(customer_phone)
            
            # Build rewards list text
            rewards_text = ""
            for i, r in enumerate(rewards[:10], 1):  # Max 10 rewards
                name = r.get("name", "Reward")
                points = r.get("points_required", 0)
                can_redeem = "✓" if customer_points >= points else "✗"
                rewards_text += f"\n{i}. {name}\n   {points:,} poin {can_redeem}\n"
            
            if not rewards:
                rewards_text = "\n_Belum ada reward aktif saat ini_\n"
            
            message_body = f"""🎁 *Katalog Reward - {business_name}*

Halo {customer_name}!

💰 Poin Anda saat ini: *{customer_points:,}*

📋 *Reward yang tersedia:*
{rewards_text}
✨ Kunjungi {business_name} untuk menukar reward Anda!

_Powered by GiftuPoint_"""

            message = self.client.messages.create(
                from_=self.whatsapp_number,
                to=to_number,
                body=message_body
            )

            logger.info(f"Rewards catalog sent to {customer_name}: SID {message.sid}")
            return True

        except Exception as e:
            logger.error(f"Failed to send rewards catalog: {str(e)}")
            return False

    # =========================================================================
    # SESSION MESSAGES (FREE - within 24h window, used for button responses)
    # =========================================================================

    async def send_text_message(
        self,
        to: str,
        message: str
    ) -> bool:
        """
        Send a simple text message (for button responses within 24h session)
        
        Args:
            to: Recipient phone number
            message: Message text
            
        Returns:
            bool: True if sent successfully
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return False

        try:
            to_number = self._format_whatsapp_number(to)
            
            msg = self.client.messages.create(
                from_=self.whatsapp_number,
                to=to_number,
                body=message
            )
            
            logger.info(f"Text message sent: SID {msg.sid}")
            return True

        except TwilioRestException as e:
            logger.error(f"Failed to send text message: {e.msg}")
            return False
        except Exception as e:
            logger.error(f"Unexpected error sending text message: {str(e)}")
            return False

    # =========================================================================
    # BROADCAST MESSAGES (for marketing campaigns)
    # =========================================================================

    async def send_message(
        self,
        to: str,
        message: str,
        image_url: str = None
    ) -> Dict:
        """
        Send a single message for broadcast.
        
        Args:
            to: Recipient phone number
            message: Message text
            image_url: Optional image URL
            
        Returns:
            dict: Result with success status
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return {"success": False, "error": "Service not initialized"}

        try:
            to_number = self._format_whatsapp_number(to)
            
            if image_url:
                msg = self.client.messages.create(
                    from_=self.whatsapp_number,
                    to=to_number,
                    body=message,
                    media_url=[image_url]
                )
            else:
                msg = self.client.messages.create(
                    from_=self.whatsapp_number,
                    to=to_number,
                    body=message
                )
            
            logger.info(f"Broadcast message sent: SID {msg.sid}")
            return {"success": True, "message_sid": msg.sid}

        except TwilioRestException as e:
            logger.error(f"Failed to send broadcast message: {e.msg}")
            return {"success": False, "error": e.msg}
        except Exception as e:
            logger.error(f"Unexpected error sending broadcast: {str(e)}")
            return {"success": False, "error": str(e)}

    async def send_bulk_message(
        self,
        recipients: List[Dict],
        message: str,
        image_url: str = None
    ) -> Dict:
        """
        Send bulk messages to multiple recipients.
        
        Args:
            recipients: List of dicts with customer_id, whatsapp_number, full_name
            message: Message template (can include {name} placeholder)
            image_url: Optional image URL
            
        Returns:
            dict: Result with success and failed counts
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return {"success": 0, "failed": len(recipients), "error": "Service not initialized"}

        success_count = 0
        failed_count = 0

        for recipient in recipients:
            try:
                phone = recipient.get("whatsapp_number")
                name = recipient.get("full_name", "Pelanggan")
                
                # Replace {name} placeholder in message
                personalized_message = message.replace("{name}", name)
                
                to_number = self._format_whatsapp_number(phone)
                
                if image_url:
                    self.client.messages.create(
                        from_=self.whatsapp_number,
                        to=to_number,
                        body=personalized_message,
                        media_url=[image_url]
                    )
                else:
                    self.client.messages.create(
                        from_=self.whatsapp_number,
                        to=to_number,
                        body=personalized_message
                    )
                
                success_count += 1
                logger.info(f"Bulk message sent to {phone}")

            except Exception as e:
                failed_count += 1
                logger.error(f"Failed to send to {recipient.get('whatsapp_number')}: {str(e)}")

        logger.info(f"Bulk send completed: {success_count} success, {failed_count} failed")
        return {"success": success_count, "failed": failed_count}


# Singleton instance
whatsapp_service = WhatsAppService()
