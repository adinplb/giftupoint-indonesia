"""
WhatsApp Service using Twilio API
Handles sending utility messages for GiftuPoint multi-tenant loyalty system

Template Messages (UTILITY Category):
1. Welcome Message - greeting customer baru
2. Multi-Merchant Info - WhatsApp List Message (interactive)
3. Rewards Catalog - per merchant rewards
4. Deactivation Notice - informasi penonaktifan keanggotaan
"""

import os
from typing import List, Dict, Optional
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

        # Content Template SIDs (from Twilio Console → Content Editor)
        self.template_welcome = os.getenv("TWILIO_TEMPLATE_WELCOME_CAROUSEL")
        self.template_transaction = os.getenv("TWILIO_TEMPLATE_TRANSACTION_CONFIRMATION")
        self.template_voucher = os.getenv("TWILIO_TEMPLATE_VOUCHER_DELIVERY")
        self.template_promo = os.getenv("TWILIO_TEMPLATE_PROMOTIONAL_OFFER")

        if not self.account_sid or not self.auth_token:
            logger.warning("Twilio credentials not configured. WhatsApp service disabled.")
            self.client = None
        else:
            self.client = Client(self.account_sid, self.auth_token)
            logger.info(f"WhatsApp service initialized with number: {self.whatsapp_number}")
            logger.info(f"Welcome template SID: {self.template_welcome}")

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

    def send_welcome_message(
        self,
        customer_phone: str,
        customer_name: str,
        business_name: str,
        initial_points: int
    ) -> bool:
        """
        Send welcome message to new customer using approved Twilio template (UTILITY)

        Args:
            customer_phone: Customer WhatsApp number
            customer_name: Customer name
            business_name: Merchant business name
            initial_points: Initial points awarded

        Returns:
            bool: True if sent successfully
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return False

        try:
            to_number = self._format_whatsapp_number(customer_phone)
            
            logger.info(f"Sending welcome message to {to_number} from {self.whatsapp_number}")

            # Check if we have a template configured
            if self.template_welcome and not self.template_welcome.startswith("HXxxxx"):
                # Use approved content template
                logger.info(f"Using template: {self.template_welcome}")
                
                # Content variables for welcome_customer_points template:
                # {{1}} = Business name
                # {{2}} = Customer name
                # {{3}} = Tier (BRONZE, SILVER, GOLD, PLATINUM)
                # {{4}} = Points
                content_variables = json.dumps({
                    "1": business_name,
                    "2": customer_name,
                    "3": "BRONZE",  # New customers start at BRONZE tier
                    "4": str(initial_points)
                })
                
                message = self.client.messages.create(
                    from_=self.whatsapp_number,
                    to=to_number,
                    content_sid=self.template_welcome,
                    content_variables=content_variables
                )
            else:
                # Fallback to freeform message (only works within 24-hour window)
                logger.warning("No template configured, using freeform message (may fail outside 24h window)")
                
                message_body = f"""🎉 *Selamat Datang di {business_name}!*

Halo {customer_name},

Anda telah terdaftar sebagai member loyalty kami.
✨ Poin Anda saat ini: *{initial_points} poin*

Belanja terus untuk kumpulkan poin dan tukar dengan reward menarik!

---
_Powered by GiftuPoint_"""

                message = self.client.messages.create(
                    from_=self.whatsapp_number,
                    to=to_number,
                    body=message_body
                )

            logger.info(f"Welcome message sent to {customer_name} ({customer_phone}): SID {message.sid}, Status: {message.status}")
            return True

        except TwilioRestException as e:
            logger.error(f"Failed to send welcome message: {e.msg} (Code: {e.code})")
            return False
        except Exception as e:
            logger.error(f"Unexpected error sending welcome message: {str(e)}")
            return False

    async def send_points_notification(
        self,
        customer_whatsapp: str,
        customer_name: str,
        points_earned: int,
        total_points: int,
        store_name: str
    ) -> bool:
        """
        Send points earned notification to customer (UTILITY)

        Args:
            customer_whatsapp: Customer WhatsApp number
            customer_name: Customer name
            points_earned: Points earned from transaction
            total_points: Customer's total points after transaction
            store_name: Store name

        Returns:
            bool: True if sent successfully
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return False

        try:
            to_number = self._format_whatsapp_number(customer_whatsapp)

            message_body = f"""✨ *Poin Berhasil Ditambahkan!*

Halo {customer_name},

Terima kasih telah berbelanja di *{store_name}*!

🎁 Poin yang Anda peroleh: *+{points_earned} poin*
💰 Total poin Anda: *{total_points} poin*

Kumpulkan terus poin Anda dan tukarkan dengan hadiah menarik!

---
_Powered by GiftuPoint_"""

            message = self.client.messages.create(
                from_=self.whatsapp_number,
                to=to_number,
                body=message_body
            )

            logger.info(f"Points notification sent to {customer_name} ({customer_whatsapp}): +{points_earned} points, SID {message.sid}")
            return True

        except TwilioRestException as e:
            logger.error(f"Failed to send points notification: {e.msg}")
            return False
        except Exception as e:
            logger.error(f"Unexpected error sending points notification: {str(e)}")
            return False

    def send_multi_merchant_info(
        self,
        customer_phone: str,
        customer_name: str,
        merchant_cards: List[Dict]
    ) -> bool:
        """
        Send multi-merchant information using WhatsApp Interactive List Message (UTILITY)

        Args:
            customer_phone: Customer WhatsApp number
            customer_name: Customer name
            merchant_cards: List of merchant cards with {
                'business_name': str,
                'points': int,
                'rewards_count': int,
                'tier': str
            }

        Returns:
            bool: True if sent successfully
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return False

        try:
            to_number = self._format_whatsapp_number(customer_phone)
            total_merchants = len(merchant_cards)

            # Build list sections (max 10 items per section)
            sections = []
            rows = []

            for idx, card in enumerate(merchant_cards[:10]):  # Max 10 merchants
                tier_emoji = {
                    'BRONZE': '🥉',
                    'SILVER': '🥈',
                    'GOLD': '🥇'
                }.get(card.get('tier', 'BRONZE').upper(), '💎')

                rows.append({
                    "id": f"merchant_{idx}",
                    "title": card['business_name'][:24],  # Max 24 chars
                    "description": f"{tier_emoji} {card['points']} poin · {card['rewards_count']} rewards"
                })

            sections.append({
                "title": f"Keanggotaan Anda ({total_merchants})",
                "rows": rows
            })

            # WhatsApp Interactive List Message
            message_payload = {
                "from": self.whatsapp_number,
                "to": to_number,
                "type": "interactive",
                "interactive": {
                    "type": "list",
                    "header": {
                        "type": "text",
                        "text": "💳 Kartu Loyalitas Anda"
                    },
                    "body": {
                        "text": f"Halo {customer_name}!\n\nAnda terdaftar di *{total_merchants} merchant*. Pilih merchant untuk melihat detail poin dan rewards."
                    },
                    "footer": {
                        "text": "NexaOps Rewards"
                    },
                    "action": {
                        "button": "Lihat Merchant",
                        "sections": sections
                    }
                }
            }

            # Send using Twilio Messaging API v3
            message = self.client.messages.create(
                from_=message_payload["from"],
                to=message_payload["to"],
                content_sid=None,  # Not using template
                body=None,  # Body is in interactive payload
                content_variables=json.dumps(message_payload["interactive"])
            )

            logger.info(f"Multi-merchant list sent to {customer_name}: {total_merchants} merchants, SID {message.sid}")
            return True

        except TwilioRestException as e:
            logger.error(f"Failed to send multi-merchant list: {e.msg}")
            # Fallback to simple text message
            return self._send_multi_merchant_text_fallback(customer_phone, customer_name, merchant_cards)
        except Exception as e:
            logger.error(f"Unexpected error sending multi-merchant list: {str(e)}")
            return False

    def _send_multi_merchant_text_fallback(
        self,
        customer_phone: str,
        customer_name: str,
        merchant_cards: List[Dict]
    ) -> bool:
        """Fallback to text-based list if interactive message fails"""
        try:
            to_number = self._format_whatsapp_number(customer_phone)
            total_merchants = len(merchant_cards)

            # Format merchant cards into text
            cards_text = "\n\n".join([
                f"{'─'*30}\n"
                f"🏪 *{card['business_name']}*\n"
                f"   💎 {card['points']} poin\n"
                f"   🎁 {card['rewards_count']} rewards\n"
                f"   {'🏆 ' + card.get('tier', 'BRONZE')}"
                for card in merchant_cards[:10]
            ])

            message_body = f"""💳 *Kartu Loyalitas Anda*

Halo {customer_name}!

Anda terdaftar di *{total_merchants} merchant*:

{cards_text}

{'─'*30}

Balas dengan nama merchant untuk info lebih lanjut.

---
_Powered by NexaOps Rewards_"""

            message = self.client.messages.create(
                from_=self.whatsapp_number,
                to=to_number,
                body=message_body
            )

            logger.info(f"Multi-merchant fallback text sent to {customer_name}: SID {message.sid}")
            return True

        except Exception as e:
            logger.error(f"Failed to send fallback text: {str(e)}")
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
        Send rewards catalog for a specific merchant (UTILITY)

        Args:
            customer_phone: Customer WhatsApp number
            customer_name: Customer name
            business_name: Merchant business name
            rewards: List of rewards with {name, points_required, description}
            customer_points: Customer's current points

        Returns:
            bool: True if sent successfully
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return False

        try:
            to_number = self._format_whatsapp_number(customer_phone)

            # Format rewards into a message
            rewards_text = "\n\n".join([
                f"{'─'*25}\n"
                f"🎁 *{r['name']}*\n"
                f"   💰 {r['points_required']} poin\n"
                f"   {r.get('description', '')}\n"
                f"   {'✅ Bisa ditukar!' if customer_points >= r['points_required'] else '❌ Poin kurang'}"
                for r in rewards[:5]  # Limit to 5 rewards
            ])

            message_body = f"""🎁 *Katalog Reward - {business_name}*

Halo {customer_name},

💎 Poin Anda: *{customer_points} poin*

Reward yang tersedia:

{rewards_text}

{'─'*25}

Tunjukkan pesan ini ke kasir untuk menukar reward!

---
_Powered by NexaOps Rewards_"""

            message = self.client.messages.create(
                from_=self.whatsapp_number,
                to=to_number,
                body=message_body
            )

            logger.info(f"Rewards catalog sent to {customer_name} for {business_name}: SID {message.sid}")
            return True

        except TwilioRestException as e:
            logger.error(f"Failed to send rewards catalog: {e.msg}")
            return False
        except Exception as e:
            logger.error(f"Unexpected error sending rewards catalog: {str(e)}")
            return False

    def send_deactivation_notice(
        self,
        customer_phone: str,
        customer_name: str,
        business_name: str
    ) -> bool:
        """
        Send membership deactivation notice (UTILITY)

        Args:
            customer_phone: Customer WhatsApp number
            customer_name: Customer name
            business_name: Merchant business name

        Returns:
            bool: True if sent successfully
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return False

        try:
            to_number = self._format_whatsapp_number(customer_phone)

            message_body = f"""ℹ️ *Informasi Penonaktifan Keanggotaan*

Halo {customer_name},

Berikut adalah prosedur dan konsekuensi untuk menonaktifkan keanggotaan loyalitas Anda di *{business_name}*:

*Cara Menonaktifkan:*
Proses penonaktifan tidak dapat dilakukan melalui WhatsApp. Anda harus:

1. Datang langsung ke outlet coffee shop
2. Melakukan satu kali transaksi (tanpa nilai minimum)
3. Menyampaikan kepada kasir bahwa Anda ingin "menonaktifkan keanggotaan" loyalitas

*Konsekuensi Penting:*
❌ Coffee shop tersebut akan hilang dari daftar Anda di NexaOps Rewards
❌ Seluruh poin yang telah Anda kumpulkan akan hangus secara permanen
❌ Jika Anda ingin bergabung kembali, pendaftaran akan diulang dari awal dan poin dihitung dari nol (0)

⚠️ Harap pertimbangkan hal ini sebelum melanjutkan.

---
_Powered by NexaOps Rewards_"""

            message = self.client.messages.create(
                from_=self.whatsapp_number,
                to=to_number,
                body=message_body
            )

            logger.info(f"Deactivation notice sent to {customer_name} for {business_name}: SID {message.sid}")
            return True

        except TwilioRestException as e:
            logger.error(f"Failed to send deactivation notice: {e.msg}")
            return False
        except Exception as e:
            logger.error(f"Unexpected error sending deactivation notice: {str(e)}")
            return False


# Singleton instance
whatsapp_service = WhatsAppService()
