"""
WhatsApp Service using Twilio API
Handles sending utility messages for GiftuPoint multi-tenant loyalty system

Template Messages:
1. Transaction Carousel - multi-card carousel after transaction (giftupoint_carousel_v4)
   - Buttons: "Cek Poin & Reward" and "Riwayat Transaksi"
2. Reward List Picker - list picker for rewards (giftupoint_reward_list)
   - Button: "Lihat Semua Reward"
"""

import os
from typing import List, Dict, Optional
from twilio.rest import Client
from twilio.base.exceptions import TwilioRestException
import logging
import json
from datetime import datetime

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
        # Only 2 templates needed:
        self.template_carousel = os.getenv("TWILIO_TEMPLATE_CAROUSEL", "HXd47f12dca45d4db83dc94818cbcd25d1")  # giftupoint_carousel_v4
        self.template_reward_list = os.getenv("TWILIO_TEMPLATE_REWARD_LIST", "HX5dbd3a91caff32c0d005a4824c48fa5d")  # giftupoint_reward_list

        if not self.account_sid or not self.auth_token:
            logger.warning("Twilio credentials not configured. WhatsApp service disabled.")
            self.client = None
        else:
            self.client = Client(self.account_sid, self.auth_token)
            logger.info(f"WhatsApp service initialized with number: {self.whatsapp_number}")
            logger.info(f"Carousel template: {self.template_carousel}")
            logger.info(f"Reward list template: {self.template_reward_list}")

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

    async def send_transaction_carousel(
        self,
        customer_phone: str,
        customer_name: str,
        store_name: str,
        transaction_amount: int,
        points_earned: int,
        total_points: int,
        memberships: List[Dict]
    ) -> bool:
        """
        Send transaction confirmation with multi-card carousel (MARKETING)
        Uses giftupoint_carousel_v4 template
        
        Template variables:
        - {{1}} = Customer name
        - {{2}} = Store name (current transaction)
        - {{3}} = Transaction amount (formatted)
        - {{4}} = Points earned
        - {{5}} = Total points at current store
        
        For each card (up to 7 cards):
        - {{6}}, {{11}}, {{16}}, {{21}}, {{26}}, {{31}}, {{36}} = Store name (card title)
        - {{8}}, {{13}}, {{18}}, {{23}}, {{28}}, {{33}}, {{38}} = Points at this store
        - {{9}}, {{14}}, {{19}}, {{24}}, {{29}}, {{34}}, {{39}} = Last update date
        - {{10}}, {{15}}, {{20}}, {{25}}, {{30}}, {{35}}, {{40}} = Store ID (for button callbacks)
        
        Args:
            customer_phone: Customer WhatsApp number
            customer_name: Customer name
            store_name: Current transaction store name
            transaction_amount: Transaction amount in IDR
            points_earned: Points earned from this transaction
            total_points: Total points at current store
            memberships: List of all customer memberships with store info
            
        Returns:
            bool: True if sent successfully
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return False

        try:
            to_number = self._format_whatsapp_number(customer_phone)
            
            # Card image URLs (carousel background images)
            card_images = [
                "https://gitlab.com/giftu/artwork/-/raw/main/twilio/giftu-images-1.png",
                "https://gitlab.com/giftu/artwork/-/raw/main/twilio/giftu-images-2.png",
                "https://gitlab.com/giftu/artwork/-/raw/main/twilio/giftu-images-3.png",
                "https://gitlab.com/giftu/artwork/-/raw/main/twilio/giftu-images-4.png",
                "https://gitlab.com/giftu/artwork/-/raw/main/twilio/giftu-images-5.png",
                "https://gitlab.com/giftu/artwork/-/raw/main/twilio/giftu-images-6.png",
                "https://gitlab.com/giftu/artwork/-/raw/main/twilio/giftu-images-7.png",
            ]
            
            # Format transaction amount with thousands separator
            formatted_amount = f"{transaction_amount:,}".replace(",", ".")
            
            # Build content variables for the template
            content_vars = {
                "1": customer_name,
                "2": store_name,
                "3": formatted_amount,
                "4": str(points_earned),
                "5": str(total_points)
            }
            
            # Card variable mappings (up to 7 cards)
            # Card 1: 6 (title), 8 (points), 9 (date), 10 (store_id)
            # Card 2: 11 (title), 13 (points), 14 (date), 15 (store_id)
            # Card 3: 16 (title), 18 (points), 19 (date), 20 (store_id)
            # Card 4: 21 (title), 23 (points), 24 (date), 25 (store_id)
            # Card 5: 26 (title), 28 (points), 29 (date), 30 (store_id)
            # Card 6: 31 (title), 33 (points), 34 (date), 35 (store_id)
            # Card 7: 36 (title), 38 (points), 39 (date), 40 (store_id)
            card_mappings = [
                {"title": "6", "points": "8", "date": "9", "store_id": "10"},
                {"title": "11", "points": "13", "date": "14", "store_id": "15"},
                {"title": "16", "points": "18", "date": "19", "store_id": "20"},
                {"title": "21", "points": "23", "date": "24", "store_id": "25"},
                {"title": "26", "points": "28", "date": "29", "store_id": "30"},
                {"title": "31", "points": "33", "date": "34", "store_id": "35"},
                {"title": "36", "points": "38", "date": "39", "store_id": "40"},
            ]
            
            # Limit to 7 cards
            cards_to_show = memberships[:7]
            
            for idx, membership in enumerate(cards_to_show):
                mapping = card_mappings[idx]
                
                # Get store name and format date
                store_name_card = membership.get("store_name", membership.get("merchant_name", "Unknown Store"))
                store_id = membership.get("store_id", "")
                member_points = membership.get("total_points", membership.get("points", 0))
                
                # Format last visit date
                last_visit = membership.get("last_visit") or membership.get("joined_at")
                if isinstance(last_visit, datetime):
                    date_str = last_visit.strftime("%d %b %Y")
                elif last_visit:
                    date_str = str(last_visit)[:10]
                else:
                    date_str = datetime.now().strftime("%d %b %Y")
                
                content_vars[mapping["title"]] = store_name_card[:24]  # Max 24 chars for title
                content_vars[mapping["points"]] = str(member_points)
                content_vars[mapping["date"]] = date_str
                content_vars[mapping["store_id"]] = store_id
            
            # Fill remaining card slots with empty/placeholder values
            for idx in range(len(cards_to_show), 7):
                mapping = card_mappings[idx]
                content_vars[mapping["title"]] = "-"
                content_vars[mapping["points"]] = "0"
                content_vars[mapping["date"]] = "-"
                content_vars[mapping["store_id"]] = ""
            
            logger.info(f"Sending carousel to {to_number} with {len(cards_to_show)} cards")
            
            message = self.client.messages.create(
                from_=self.whatsapp_number,
                to=to_number,
                content_sid=self.template_carousel,
                content_variables=json.dumps(content_vars)
            )
            
            logger.info(f"Transaction carousel sent to {customer_name}: SID {message.sid}, Status: {message.status}")
            return True

        except TwilioRestException as e:
            logger.error(f"Failed to send transaction carousel: {e.msg} (Code: {e.code})")
            # Fallback to simple notification
            return await self.send_points_notification(
                customer_phone, customer_name, points_earned, total_points, store_name
            )
        except Exception as e:
            logger.error(f"Unexpected error sending transaction carousel: {str(e)}")
            return False

    async def send_reward_list_picker(
        self,
        customer_phone: str,
        store_name: str,
        customer_points: int,
        rewards: List[Dict]
    ) -> bool:
        """
        Send reward list picker using giftupoint_reward_list template
        
        Template variables:
        - {{1}} = Store name
        - {{2}} = Customer points
        
        For each reward item (up to 5 items):
        - {{3}}, {{7}}, {{11}}, {{15}}, {{19}} = Reward name
        - {{4}}, {{8}}, {{12}}, {{16}}, {{20}} = Points required
        - {{5}}, {{9}}, {{13}}, {{17}}, {{21}} = Description/status
        - {{6}}, {{10}}, {{14}}, {{18}}, {{22}} = Reward ID
        
        Args:
            customer_phone: Customer WhatsApp number
            store_name: Store name
            customer_points: Customer's points at this store
            rewards: List of available rewards
            
        Returns:
            bool: True if sent successfully
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return False

        try:
            to_number = self._format_whatsapp_number(customer_phone)
            
            content_vars = {
                "1": store_name[:50],
                "2": str(customer_points)
            }
            
            # Reward item mappings (up to 5 items)
            reward_mappings = [
                {"name": "3", "points": "4", "desc": "5", "id": "6"},
                {"name": "7", "points": "8", "desc": "9", "id": "10"},
                {"name": "11", "points": "12", "desc": "13", "id": "14"},
                {"name": "15", "points": "16", "desc": "17", "id": "18"},
                {"name": "19", "points": "20", "desc": "21", "id": "22"},
            ]
            
            # Limit to 5 rewards
            rewards_to_show = rewards[:5]
            
            for idx, reward in enumerate(rewards_to_show):
                mapping = reward_mappings[idx]
                
                reward_name = reward.get("name", "Reward")
                points_required = reward.get("points_required", 0)
                description = reward.get("description", "")
                reward_id = reward.get("id", reward.get("reward_id", ""))
                
                # Status indicator
                if customer_points >= points_required:
                    status = "✅ Bisa ditukar"
                else:
                    status = description[:30] if description else "Kumpulkan lebih banyak poin"
                
                content_vars[mapping["name"]] = reward_name[:24]  # Max 24 chars
                content_vars[mapping["points"]] = str(points_required)
                content_vars[mapping["desc"]] = status[:50]
                content_vars[mapping["id"]] = reward_id
            
            # Fill remaining slots with placeholder values
            for idx in range(len(rewards_to_show), 5):
                mapping = reward_mappings[idx]
                content_vars[mapping["name"]] = "-"
                content_vars[mapping["points"]] = "0"
                content_vars[mapping["desc"]] = "-"
                content_vars[mapping["id"]] = ""
            
            logger.info(f"Sending reward list picker to {to_number} with {len(rewards_to_show)} rewards")
            
            message = self.client.messages.create(
                from_=self.whatsapp_number,
                to=to_number,
                content_sid=self.template_reward_list,
                content_variables=json.dumps(content_vars)
            )
            
            logger.info(f"Reward list picker sent: SID {message.sid}, Status: {message.status}")
            return True

        except TwilioRestException as e:
            logger.error(f"Failed to send reward list picker: {e.msg} (Code: {e.code})")
            return False
        except Exception as e:
            logger.error(f"Unexpected error sending reward list picker: {str(e)}")
            return False

    async def send_transaction_history(
        self,
        customer_phone: str,
        store_name: str,
        transactions: List[Dict]
    ) -> bool:
        """
        Send transaction history as text message
        
        Args:
            customer_phone: Customer WhatsApp number
            store_name: Store name
            transactions: List of recent transactions
            
        Returns:
            bool: True if sent successfully
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return False

        try:
            to_number = self._format_whatsapp_number(customer_phone)
            
            # Format transactions list
            if not transactions:
                transactions_text = "Belum ada riwayat transaksi."
            else:
                transactions_list = []
                for idx, txn in enumerate(transactions[:10], 1):  # Max 10 transactions
                    txn_date = txn.get("created_at")
                    if isinstance(txn_date, datetime):
                        date_str = txn_date.strftime("%d/%m/%Y %H:%M")
                    elif txn_date:
                        date_str = str(txn_date)[:16]
                    else:
                        date_str = "-"
                    
                    amount = txn.get("transaction_amount", 0)
                    points = txn.get("points_earned", 0)
                    txn_type = txn.get("transaction_type", "earn")
                    
                    if txn_type == "earn":
                        emoji = "💰"
                        points_str = f"+{points}"
                    elif txn_type == "redeem":
                        emoji = "🎁"
                        points_str = f"-{points}"
                    else:
                        emoji = "📝"
                        points_str = str(points)
                    
                    formatted_amount = f"Rp {amount:,}".replace(",", ".")
                    transactions_list.append(
                        f"{idx}. {emoji} {date_str}\n   {formatted_amount} | {points_str} poin"
                    )
                
                transactions_text = "\n\n".join(transactions_list)
            
            message_body = f"""📋 *Riwayat Transaksi di {store_name}*

{transactions_text}

---
_Powered by GiftuPoint_"""

            message = self.client.messages.create(
                from_=self.whatsapp_number,
                to=to_number,
                body=message_body
            )

            logger.info(f"Transaction history sent: SID {message.sid}")
            return True

        except TwilioRestException as e:
            logger.error(f"Failed to send transaction history: {e.msg}")
            return False
        except Exception as e:
            logger.error(f"Unexpected error sending transaction history: {str(e)}")
            return False

    async def send_text_message(
        self,
        to: str,
        message: str
    ) -> bool:
        """
        Send a simple text message
        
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


# Singleton instance
whatsapp_service = WhatsAppService()
