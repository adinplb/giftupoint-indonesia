"""
WhatsApp Service using Twilio API
Handles sending messages for GiftuPoint multi-tenant loyalty system

Templates Used (MARKETING category):
- giftupoint_notification_25012026 - Transaction notification with Quick Reply buttons
  - Content SID: Set via TWILIO_TEMPLATE_NOTIFICATION env var
  - Buttons: [Cek Poin] [Lihat Reward]
  - Variables: {{1}}=name, {{2}}=store, {{3}}=amount, {{4}}=points, {{5}}=total

- giftupoint_welcoming_10022026 - Welcome carousel for new members (8 category cards)
  - Content SID: HXb7bb3fd15a9a8c49c1ed742459d2c9d1 (set via TWILIO_TEMPLATE_WELCOME_CAROUSEL)
  - Variables: {{1}}=name, {{2}}=store, {{3}}=amount, {{4}}=points, {{5}}=total
  - Cards: Coffee & Bakery, General Retail, Salon & Barbershop, Bookstore, Meat & Grocery, Restaurant, Laundry & Garment Care, Beauty & Personal Care
  - Buttons: LIHAT_MERCHANT_COFFEE, LIHAT_MERCHANT_RETAIL, LIHAT_MERCHANT_BARBERSHOP,
             LIHAT_MERCHANT_BOOKSTORE, LIHAT_MERCHANT_GROCERY, LIHAT_MERCHANT_RESTAURANT,
             LIHAT_MERCHANT_LAUNDRY, LIHAT_MERCHANT_BEAUTYCARE

Text Messages (No Template):
- Redemption notification  
- Promo/Point rules broadcast
- All fallback messages
"""

import os
import asyncio
from typing import List, Dict, Optional
from datetime import datetime
from twilio.rest import Client
from twilio.base.exceptions import TwilioRestException
from twilio.request_validator import RequestValidator
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type
import logging
import json

logger = logging.getLogger(__name__)


class PhoneNumberValidationError(ValueError):
    """Raised when phone number validation fails"""
    pass


class MessageLogEntry:
    """Represents a WhatsApp message log entry"""
    def __init__(self, message_sid: str, to: str, message_type: str, status: str = "sent"):
        self.message_sid = message_sid
        self.to = to
        self.message_type = message_type
        self.status = status
        self.created_at = datetime.utcnow()
    
    def to_dict(self) -> Dict:
        return {
            "message_sid": self.message_sid,
            "to": self.to,
            "message_type": self.message_type,
            "status": self.status,
            "created_at": self.created_at
        }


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

        # Template SID - Only one template used: giftupoint_notification_25012026
        # This is the primary notification template with Quick Reply buttons (Cek Poin, Lihat Reward)
        # Set via TWILIO_TEMPLATE_NOTIFICATION env var
        self.template_notification = os.getenv("TWILIO_TEMPLATE_NOTIFICATION")
        
        # Welcome Carousel template SID - giftupoint_welcoming_10022026
        # 8-card category carousel with Quick Reply buttons (MARKETING category)
        # Variables: {{1}}=name, {{2}}=store, {{3}}=amount, {{4}}=points, {{5}}=total
        # Content SID: HXb7bb3fd15a9a8c49c1ed742459d2c9d1
        self.template_welcome_carousel = os.getenv("TWILIO_TEMPLATE_WELCOME_CAROUSEL")
        
        # Membership template SID - giftupoint_membership_12022026
        # Quick Reply template showing membership details at specific store
        # Variables: {{1}}=name, {{2}}=merchant, {{3}}=points, {{4}}=tier, {{5}}=last_transaction, {{6}}=last_points
        # Content SID: HXe9f61550485ed762a916cdbe92a3ed2e
        self.template_membership = os.getenv("TWILIO_TEMPLATE_MEMBERSHIP")
        
        # No Merchant template SID - giftupoint_no_merchant_12022026
        # Quick Reply template when no merchants in category
        # Variables: {{1}}=name, {{2}}=category
        # Button: [Kategori Merchant] -> MERCHANT_CATEGORY
        # Content SID: HX3121f1c6ac8a960aa77972c87e19c54d
        self.template_no_merchant = os.getenv("TWILIO_TEMPLATE_NO_MERCHANT")
        
        # Category Cards template SID - giftupoint_cards_10022026
        # 8-card category carousel (standalone, no transaction info)
        # Variables: {{1}}=name
        # Buttons: LIHAT_MERCHANT_COFFEE, LIHAT_MERCHANT_RETAIL, etc.
        # Content SID: HXb5eb368f68c3dd7ca96ea17bf9130071
        self.template_category_cards = os.getenv("TWILIO_TEMPLATE_CATEGORY_CARDS")
        
        # Notification Carousel template SID - giftupoint_notification_12022026
        # 8-card category carousel for existing member transactions
        # Variables: {{1}}=name, {{2}}=store, {{3}}=amount, {{4}}=points, {{5}}=total
        # Content SID: HXb1d7ccd8cdf63e9377d7690b8faeea14
        self.template_notification_carousel = os.getenv("TWILIO_TEMPLATE_NOTIFICATION_CAROUSEL")

        if not self.account_sid or not self.auth_token:
            logger.warning("Twilio credentials not configured. WhatsApp service disabled.")
            self.client = None
            self.request_validator = None
        else:
            self.client = Client(self.account_sid, self.auth_token)
            self.request_validator = RequestValidator(self.auth_token)
            logger.info(f"WhatsApp service initialized with number: {self.whatsapp_number}")
            logger.info(f"Templates: notification={self.template_notification}, welcome_carousel={self.template_welcome_carousel}, notification_carousel={self.template_notification_carousel}")
        
        # Message log storage (in-memory, will be persisted to DB via log_message method)
        self._message_logs: List[MessageLogEntry] = []

    def validate_webhook_signature(self, url: str, params: Dict, signature: str) -> bool:
        """
        Validate Twilio webhook request signature
        
        Args:
            url: The full URL of the webhook endpoint
            params: The form parameters from the request
            signature: The X-Twilio-Signature header value
            
        Returns:
            bool: True if signature is valid
        """
        if not self.request_validator:
            logger.warning("Request validator not initialized, skipping signature validation")
            return True  # Allow in development when credentials not set
        
        return self.request_validator.validate(url, params, signature)

    def _format_whatsapp_number(self, phone: str) -> str:
        """
        Format and validate phone number for WhatsApp
        
        Args:
            phone: Phone number in various formats
            
        Returns:
            str: Formatted WhatsApp number (whatsapp:+62xxx)
            
        Raises:
            PhoneNumberValidationError: If phone number is invalid
        """
        if not phone:
            raise PhoneNumberValidationError("Phone number cannot be empty")
        
        # Remove any non-digit characters
        phone = ''.join(filter(str.isdigit, phone))
        
        if not phone:
            raise PhoneNumberValidationError("Phone number contains no digits")

        # Add country code if not present (assume Indonesia +62)
        if not phone.startswith('62'):
            if phone.startswith('0'):
                phone = '62' + phone[1:]
            else:
                phone = '62' + phone
        
        # Validate length: 62 + 9-12 digits (Indonesian mobile numbers)
        if len(phone) < 11 or len(phone) > 15:
            raise PhoneNumberValidationError(f"Invalid phone number length: {phone} (expected 11-15 digits including country code)")

        return f"whatsapp:+{phone}"
    
    async def log_message(self, message_sid: str, to: str, message_type: str, status: str = "sent") -> None:
        """
        Log a WhatsApp message for tracking
        
        Args:
            message_sid: Twilio message SID
            to: Recipient phone number
            message_type: Type of message (notification, redemption, promo, etc.)
            status: Message status (sent, failed, etc.)
        """
        log_entry = MessageLogEntry(message_sid, to, message_type, status)
        self._message_logs.append(log_entry)
        
        # Keep only last 1000 logs in memory
        if len(self._message_logs) > 1000:
            self._message_logs = self._message_logs[-1000:]
        
        logger.info(f"Message logged: SID={message_sid}, to={to}, type={message_type}, status={status}")
        
        # Also persist to database if available
        try:
            from .mongodb import db
            await db.log_whatsapp_message(log_entry.to_dict())
        except Exception as e:
            logger.warning(f"Failed to persist message log to database: {e}")

    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=1, min=2, max=10),
        retry=retry_if_exception_type(TwilioRestException),
        before_sleep=lambda retry_state: logger.warning(f"Retrying WhatsApp message send, attempt {retry_state.attempt_number}")
    )
    def _send_message_with_retry(self, **kwargs) -> object:
        """
        Send a Twilio message with retry logic for transient failures
        
        This method wraps the Twilio client.messages.create() call with
        exponential backoff retry logic.
        """
        return self.client.messages.create(**kwargs)

    async def _send_message_async(self, **kwargs) -> object:
        """
        Send a Twilio message asynchronously without blocking the event loop.
        
        This wraps the synchronous Twilio client in asyncio.to_thread() to prevent
        blocking the FastAPI event loop during API calls.
        """
        return await asyncio.to_thread(self.client.messages.create, **kwargs)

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
        Send transaction notification using giftupoint_notification_25012026 template.
        Falls back to text message if template fails.
        
        Template: twilio/quick-reply with buttons [Cek Poin] [Lihat Reward]
        Button IDs: CEK_POIN, LIHAT_REWARD (case-insensitive matching in webhook)
        
        Variables:
        {{1}} = customer_name
        {{2}} = store_name
        {{3}} = transaction_amount (formatted, e.g., "123.000")
        {{4}} = points_earned
        {{5}} = total_points
        
        Args:
            customer_phone: Customer WhatsApp number
            customer_name: Customer name
            store_name: Store name
            transaction_amount: Transaction amount in IDR
            points_earned: Points earned from this transaction
            total_points: Customer's total points
            
        Returns:
            bool: True if sent successfully
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return False

        # Try notification carousel template first (for existing members)
        # Falls back to quick reply template, then to text message
        template_sid = self.template_notification_carousel or self.template_notification
        
        if template_sid:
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
                
                template_type = "carousel" if self.template_notification_carousel else "quick_reply"
                logger.info(f"Sending notification ({template_type}) to {customer_name} at {store_name}")
                
                message = await self._send_message_async(
                    from_=self.whatsapp_number,
                    to=to_number,
                    content_sid=template_sid,
                    content_variables=json.dumps(content_vars)
                )
                
                logger.info(f"Notification sent ({template_type}): SID {message.sid}")
                
                # Log the message
                await self.log_message(message.sid, to_number, "notification", "sent")
                
                return True

            except TwilioRestException as e:
                logger.warning(f"Template failed: {e.msg} (Code: {e.code}), trying text fallback. Template SID used: {template_sid}")
            except PhoneNumberValidationError as e:
                logger.error(f"Invalid phone number: {e}")
                return False
            except Exception as e:
                logger.warning(f"Template error: {str(e)}, trying text fallback. Template SID used: {template_sid}")

        # Fallback to text message
        return await self._send_notification_fallback(
            customer_phone, customer_name, store_name,
            transaction_amount, points_earned, total_points
        )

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
        Send redemption confirmation with beautified text message.
        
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

        # Always use beautified text message
        return await self._send_redemption_fallback(
            customer_whatsapp, customer_name, reward_name,
            points_used, remaining_points, store_name, redemption_code
        )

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
        Send promo/point rules notification using text message.
        
        We don't use a Twilio template for promo - only text message.
        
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

        # Always use text message for promo (no template)
        return await self._send_promo_fallback(
            customer_phone, customer_name, store_name,
            promo_description, start_date, end_date, multiplier
        )

    async def send_membership_details(
        self,
        customer_phone: str,
        customer_name: str,
        store_name: str,
        total_points: int,
        tier: str,
        last_transaction_name: str,
        last_transaction_points: int
    ) -> bool:
        """
        Send membership details using giftupoint_membership_12022026 template.
        Falls back to text message if template fails.
        
        Template: twilio/quick-reply with buttons [Lihat Reward] [Kembali]
        Button IDs: LIHAT_REWARD, KEMBALI
        
        Variables:
        {{1}} = customer_name
        {{2}} = store_name (merchant)
        {{3}} = total_points
        {{4}} = tier (BRONZE, SILVER, GOLD, PLATINUM)
        {{5}} = last_transaction_name (e.g., "Kopi")
        {{6}} = last_transaction_points
        
        Args:
            customer_phone: Customer WhatsApp number
            customer_name: Customer name
            store_name: Store/merchant name
            total_points: Total points at this store
            tier: Customer tier (BRONZE, SILVER, GOLD, PLATINUM)
            last_transaction_name: Name/description of last transaction
            last_transaction_points: Points earned from last transaction
            
        Returns:
            bool: True if sent successfully
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return False

        # Try template first
        if self.template_membership:
            try:
                to_number = self._format_whatsapp_number(customer_phone)
                
                content_vars = {
                    "1": customer_name,
                    "2": store_name,
                    "3": str(total_points),
                    "4": tier,
                    "5": last_transaction_name,
                    "6": str(last_transaction_points)
                }
                
                logger.info(f"Sending membership details (template) to {customer_name} for {store_name}")
                
                message = await self._send_message_async(
                    from_=self.whatsapp_number,
                    to=to_number,
                    content_sid=self.template_membership,
                    content_variables=json.dumps(content_vars)
                )
                
                logger.info(f"Membership details sent (template): SID {message.sid}")
                
                # Log the message
                await self.log_message(message.sid, to_number, "membership_details", "sent")
                
                return True

            except TwilioRestException as e:
                logger.warning(f"Membership template failed: {e.msg} (Code: {e.code}), trying text fallback")
            except PhoneNumberValidationError as e:
                logger.error(f"Invalid phone number: {e}")
                return False
            except Exception as e:
                logger.warning(f"Membership template error: {str(e)}, trying text fallback")

        # Fallback to text message
        return await self._send_membership_fallback(
            customer_phone, customer_name, store_name,
            total_points, tier, last_transaction_name, last_transaction_points
        )

    async def send_no_merchant_message(
        self,
        customer_phone: str,
        customer_name: str,
        category_label: str
    ) -> bool:
        """
        Send "no merchant in category" message using giftupoint_no_merchant_12022026 template.
        Falls back to text message if template fails.
        
        Template: twilio/quick-reply with button [Kategori Merchant]
        Button ID: MERCHANT_CATEGORY
        
        Variables:
        {{1}} = customer_name
        {{2}} = category_label (e.g., "General Retail")
        
        Args:
            customer_phone: Customer WhatsApp number
            customer_name: Customer name
            category_label: Category label for display
            
        Returns:
            bool: True if sent successfully
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return False

        # Try template first
        if self.template_no_merchant:
            try:
                to_number = self._format_whatsapp_number(customer_phone)
                
                content_vars = {
                    "1": customer_name,
                    "2": category_label
                }
                
                logger.info(f"Sending no merchant message (template) to {customer_name} for {category_label}")
                
                message = await self._send_message_async(
                    from_=self.whatsapp_number,
                    to=to_number,
                    content_sid=self.template_no_merchant,
                    content_variables=json.dumps(content_vars)
                )
                
                logger.info(f"No merchant message sent (template): SID {message.sid}")
                
                # Log the message
                await self.log_message(message.sid, to_number, "no_merchant", "sent")
                
                return True

            except TwilioRestException as e:
                logger.warning(f"No merchant template failed: {e.msg} (Code: {e.code}), trying text fallback")
            except PhoneNumberValidationError as e:
                logger.error(f"Invalid phone number: {e}")
                return False
            except Exception as e:
                logger.warning(f"No merchant template error: {str(e)}, trying text fallback")

        # Fallback to text message
        return await self._send_no_merchant_fallback(customer_phone, customer_name, category_label)

    async def send_category_carousel(self, customer_phone: str, customer_name: str) -> bool:
        """
        Send the category carousel using giftupoint_cards_10022026 template.
        
        Template: 8-card category carousel with only 1 variable
        Content SID: HXb5eb368f68c3dd7ca96ea17bf9130071
        
        Variables:
            {{1}} = customer_name
        
        Buttons: LIHAT_MERCHANT_COFFEE, LIHAT_MERCHANT_RETAIL, LIHAT_MERCHANT_BARBERSHOP,
                 LIHAT_MERCHANT_BOOKSTORE, LIHAT_MERCHANT_GROCERY, LIHAT_MERCHANT_RESTAURANT,
                 LIHAT_MERCHANT_LAUNDRY, LIHAT_MERCHANT_BEAUTYCARE
        
        Args:
            customer_phone: Customer WhatsApp number
            customer_name: Customer name
            
        Returns:
            bool: True if sent successfully
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return False
        
        # Use dedicated category cards template if available, fallback to welcome carousel
        template_sid = self.template_category_cards or self.template_welcome_carousel
        
        if not template_sid:
            logger.warning("No category carousel template configured")
            return False

        try:
            to_number = self._format_whatsapp_number(customer_phone)
            
            # Determine variables based on which template is used
            if self.template_category_cards:
                # New template - only 1 variable
                content_vars = {"1": customer_name}
            else:
                # Fallback to welcome carousel - needs 5 variables
                content_vars = {
                    "1": customer_name,
                    "2": "GiftuPoint",
                    "3": "0",
                    "4": "0",
                    "5": "0"
                }
            
            message = await self._send_message_async(
                from_=self.whatsapp_number,
                to=to_number,
                content_sid=template_sid,
                content_variables=json.dumps(content_vars)
            )
            
            logger.info(f"Category carousel sent to {customer_phone}: SID {message.sid}")
            await self.log_message(message.sid, to_number, "category_carousel")
            return True

        except PhoneNumberValidationError as e:
            logger.error(f"Invalid phone number: {str(e)}")
            return False
        except TwilioRestException as e:
            logger.error(f"Failed to send category carousel: {e.msg}")
            return False
        except Exception as e:
            logger.error(f"Unexpected error sending category carousel: {str(e)}")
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
            
            message_body = f"""*TRANSAKSI BERHASIL*

Halo {customer_name},

Terima kasih sudah berbelanja di *{store_name}*.

*Detail Transaksi*
Belanja: Rp {formatted_amount}
Poin: +{points_earned:,}

━━━━━━━━━━━━━━━━━━
*Total Poin Anda: {total_points:,}*
━━━━━━━━━━━━━━━━━━

Tukarkan poin dengan reward menarik di toko kami.

_GiftuPoint_"""

            message = await self._send_message_async(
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
        """Beautified text message for pending redemption (code sent to customer)"""
        try:
            to_number = self._format_whatsapp_number(customer_phone)
            
            message_body = f"""*KODE PENUKARAN REWARD*

Halo {customer_name},

Anda akan menukarkan reward di *{store_name}*.

*Detail Penukaran*
Reward: {reward_name}
Poin: {points_used:,}

━━━━━━━━━━━━━━━━━━
*KODE: {redemption_code}*
━━━━━━━━━━━━━━━━━━

Tunjukkan kode ini ke kasir.
Berlaku 24 jam.

_GiftuPoint_"""

            message = await self._send_message_async(
                from_=self.whatsapp_number,
                to=to_number,
                body=message_body
            )

            logger.info(f"Redemption code sent: SID {message.sid}")
            return True

        except Exception as e:
            logger.error(f"Failed to send redemption code: {str(e)}")
            return False

    async def send_redemption_completed_notification(
        self,
        customer_phone: str,
        customer_name: str,
        reward_name: str,
        points_used: int,
        remaining_points: int,
        store_name: str
    ) -> bool:
        """Send notification when redemption is completed by cashier"""
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return False

        try:
            to_number = self._format_whatsapp_number(customer_phone)
            
            message_body = f"""*PENUKARAN BERHASIL*

Halo {customer_name},

Reward Anda berhasil ditukarkan di *{store_name}*.

*Detail Penukaran*
Reward: {reward_name}
Poin Terpakai: -{points_used:,}

━━━━━━━━━━━━━━━━━━
*Sisa Poin: {remaining_points:,}*
━━━━━━━━━━━━━━━━━━

Terus kumpulkan poin untuk reward menarik berikutnya.

_GiftuPoint_"""

            message = await self._send_message_async(
                from_=self.whatsapp_number,
                to=to_number,
                body=message_body
            )

            logger.info(f"Redemption completed notification sent: SID {message.sid}")
            return True

        except Exception as e:
            logger.error(f"Failed to send redemption completed notification: {str(e)}")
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
            
            message_body = f"""*Promo Poin Spesial*

Halo {customer_name},

Ada promo dari *{store_name}*.

{promo_description}

Periode: {start_date} - {end_date}
Poin: {multiplier}x lipat

Ayo bertransaksi sekarang.

_GiftuPoint_"""

            message = await self._send_message_async(
                from_=self.whatsapp_number,
                to=to_number,
                body=message_body
            )

            logger.info(f"Fallback promo sent: SID {message.sid}")
            return True

        except Exception as e:
            logger.error(f"Failed to send fallback promo: {str(e)}")
            return False

    async def _send_membership_fallback(
        self,
        customer_phone: str,
        customer_name: str,
        store_name: str,
        total_points: int,
        tier: str,
        last_transaction_name: str,
        last_transaction_points: int
    ) -> bool:
        """Fallback text message for membership details"""
        try:
            to_number = self._format_whatsapp_number(customer_phone)
            
            # Tier emoji
            tier_emoji = {
                'BRONZE': '🥉',
                'SILVER': '🥈',
                'GOLD': '🥇',
                'PLATINUM': '💎'
            }.get(tier, '🥉')
            
            message_body = f"""Halo {customer_name}!

Berikut detail membership kamu di {store_name}:

Total poin kamu: {total_points:,} poin
Tier: {tier_emoji} {tier}
Transaksi terakhir: {last_transaction_name} (+{last_transaction_points} poin)

Info penting:
Poin yang kamu kumpulkan di {store_name} bisa ditukarkan dengan berbagai reward menarik yang tersedia khusus untuk merchant ini lho!

Dari Giftu, Untuk U yang Setia!

_Ketik "Lihat Reward" untuk tukar poin_

_GiftuPoint_"""

            message = await self._send_message_async(
                from_=self.whatsapp_number,
                to=to_number,
                body=message_body
            )

            logger.info(f"Fallback membership details sent: SID {message.sid}")
            return True

        except Exception as e:
            logger.error(f"Failed to send fallback membership details: {str(e)}")
            return False

    async def _send_no_merchant_fallback(
        self,
        customer_phone: str,
        customer_name: str,
        category_label: str
    ) -> bool:
        """Fallback text message for no merchant in category"""
        try:
            to_number = self._format_whatsapp_number(customer_phone)
            
            message_body = f"""Halo {customer_name}!

Mohon maaf — saat ini belum ada merchant di kategori {category_label} yang menggunakan GiftuPoint. 😔

Yuk, ajak merchant langganan kamu untuk bergabung supaya kamu bisa mulai mengumpulkan poin dan menikmati reward menarik!

Atau mau coba eksplor kategori lainnya?

━━━━━━━━━━━━━━━━━━
*Ketik:*
• *Cek Poin* - lihat semua poin kamu
• *Lihat Reward* - tukar poin
━━━━━━━━━━━━━━━━━━

_GiftuPoint_"""

            message = await self._send_message_async(
                from_=self.whatsapp_number,
                to=to_number,
                body=message_body
            )

            logger.info(f"Fallback no merchant sent: SID {message.sid}")
            return True

        except Exception as e:
            logger.error(f"Failed to send fallback no merchant: {str(e)}")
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
Gunakan poin untuk tukar reward.

_GiftuPoint_"""

            message = await self._send_message_async(
                from_=self.whatsapp_number,
                to=to_number,
                body=message_body
            )

            logger.info(f"Loyalty cards sent: SID {message.sid}")
            return {"success": True, "message_sid": message.sid}

        except Exception as e:
            logger.error(f"Failed to send loyalty cards: {str(e)}")
            return {"success": False, "error": str(e)}

    async def send_multi_merchant_info(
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

_GiftuPoint_"""

            message = self._send_message_with_retry(
                from_=self.whatsapp_number,
                to=to_number,
                body=message_body
            )

            logger.info(f"Multi-merchant info sent: SID {message.sid}")
            await self.log_message(message.sid, to_number, "multi_merchant")
            return True

        except PhoneNumberValidationError as e:
            logger.error(f"Invalid phone number: {str(e)}")
            return False
        except Exception as e:
            logger.error(f"Failed to send multi-merchant info: {str(e)}")
            return False

    async def send_deactivation_notice(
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

_GiftuPoint_"""

            message = self._send_message_with_retry(
                from_=self.whatsapp_number,
                to=to_number,
                body=message_body
            )

            logger.info(f"Deactivation notice sent: SID {message.sid}")
            await self.log_message(message.sid, to_number, "deactivation")
            return True

        except PhoneNumberValidationError as e:
            logger.error(f"Invalid phone number: {str(e)}")
            return False
        except Exception as e:
            logger.error(f"Failed to send deactivation notice: {str(e)}")
            return False

    async def send_rewards_catalog(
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
            
            # Build rewards list text with beautiful formatting
            rewards_text = ""
            redeemable_count = 0
            for i, r in enumerate(rewards[:10], 1):  # Max 10 rewards
                name = r.get("name", "Reward")
                points = r.get("points_required", 0)
                if customer_points >= points:
                    rewards_text += f"\n[v] *{name}*\n    {points:,} poin (Bisa ditukar)\n"
                    redeemable_count += 1
                else:
                    needed = points - customer_points
                    rewards_text += f"\n[ ] {name}\n    {points:,} poin (kurang {needed:,})\n"
            
            if not rewards:
                rewards_text = "\n_Belum ada reward aktif saat ini_\n"
            
            message_body = f"""*PROMO REWARD*

Halo {customer_name},

Ada promo dari *{business_name}*.

*Poin Anda: {customer_points:,}*

*Reward Tersedia:*
{rewards_text}
━━━━━━━━━━━━━━━━━━
*{redeemable_count} reward bisa ditukar*

Kunjungi *{business_name}* untuk menukarkan reward Anda.

_GiftuPoint_"""

            message = self._send_message_with_retry(
                from_=self.whatsapp_number,
                to=to_number,
                body=message_body
            )

            logger.info(f"Rewards catalog sent to {customer_name}: SID {message.sid}")
            await self.log_message(message.sid, to_number, "rewards_catalog")
            return True

        except PhoneNumberValidationError as e:
            logger.error(f"Invalid phone number: {str(e)}")
            return False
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
            
            msg = await self._send_message_async(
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

    async def send_points_list_picker(
        self,
        customer_phone: str,
        customer_name: str,
        memberships_data: List[Dict]
    ) -> bool:
        """
        Send an interactive list-picker showing points across all merchants.
        
        This creates a dynamic list-picker content template via the Content API
        and sends it to the customer. Each merchant appears as a selectable item.
        
        Args:
            customer_phone: Customer WhatsApp number
            customer_name: Customer name
            memberships_data: List of dicts with store_id, store_name, points, tier info
            
        Returns:
            bool: True if sent successfully
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return False

        try:
            import requests
            from datetime import datetime
            import uuid
            
            to_number = self._format_whatsapp_number(customer_phone)
            
            # Calculate total points
            total_points = sum(m.get("points", 0) for m in memberships_data)
            
            # Build list items (max 10 items for list-picker)
            items = []
            for m in memberships_data[:10]:
                store_name = m.get("store_name", "Unknown Store")
                store_id = m.get("store_id", "")
                
                # Item display text (max 24 chars) - merchant name only
                item_text = store_name[:24] if len(store_name) > 24 else store_name
                
                items.append({
                    "item": item_text,
                    "id": f"POINTS:{store_id}"  # ID for callback handling
                })
            
            # Create dynamic content template via Content API
            unique_name = f"points_list_{uuid.uuid4().hex[:8]}"
            
            content_payload = {
                "friendly_name": unique_name,
                "language": "id",
                "types": {
                    "twilio/list-picker": {
                        "body": f"*CEK POIN MEMBER*\n\nHalo {customer_name},\n\nTotal: *{total_points:,}* poin\n\nPilih toko:",
                        "button": "Pilih Toko",
                        "items": items
                    },
                    "twilio/text": {
                        "body": f"CEK POIN MEMBER\n\nHalo {customer_name},\n\nTotal: {total_points:,} poin"
                    }
                }
            }
            
            # Create the content template
            content_url = "https://content.twilio.com/v1/Content"
            auth = (self.account_sid, self.auth_token)
            
            create_response = requests.post(
                content_url,
                json=content_payload,
                auth=auth
            )
            
            if create_response.status_code not in [200, 201]:
                logger.error(f"Failed to create content template: {create_response.status_code} - {create_response.text}")
                return False
            
            content_data = create_response.json()
            content_sid = content_data.get("sid")
            
            if not content_sid:
                logger.error("No content SID returned from Content API")
                return False
            
            logger.info(f"Created dynamic list-picker template: {content_sid}")
            
            # Send the message using the content template
            message = await self._send_message_async(
                from_=self.whatsapp_number,
                to=to_number,
                content_sid=content_sid
            )
            
            logger.info(f"Points list-picker sent: SID {message.sid}")
            await self.log_message(message.sid, to_number, "points_list_picker")
            
            # Clean up: Delete the temporary template after sending
            # (We do this asynchronously to not block the response)
            try:
                delete_url = f"{content_url}/{content_sid}"
                requests.delete(delete_url, auth=auth)
                logger.info(f"Cleaned up temporary template: {content_sid}")
            except Exception as cleanup_error:
                logger.warning(f"Failed to cleanup template {content_sid}: {cleanup_error}")
            
            return True

        except PhoneNumberValidationError as e:
            logger.error(f"Invalid phone number: {str(e)}")
            return False
        except TwilioRestException as e:
            logger.error(f"Failed to send points list-picker: {e.msg}")
            return False
        except Exception as e:
            logger.error(f"Unexpected error sending points list-picker: {str(e)}")
            return False

    async def send_rewards_merchant_list_picker(
        self,
        customer_phone: str,
        customer_name: str,
        memberships_data: List[Dict]
    ) -> bool:
        """
        Send an interactive list-picker for selecting a merchant to view rewards.
        
        This creates a dynamic list-picker content template via the Content API
        and sends it to the customer. Each merchant appears as a selectable item.
        When selected, the callback ID (REWARDS:{store_id}) triggers reward display.
        
        Args:
            customer_phone: Customer WhatsApp number
            customer_name: Customer name
            memberships_data: List of dicts with store_id, store_name, points, tier info, has_rewards
            
        Returns:
            bool: True if sent successfully
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return False

        try:
            import requests
            from datetime import datetime
            import uuid
            
            to_number = self._format_whatsapp_number(customer_phone)
            
            # Count stores with rewards
            stores_with_rewards = sum(1 for m in memberships_data if m.get("has_rewards", False))
            
            # Build list items (max 10 items for list-picker)
            items = []
            for m in memberships_data[:9]:  # Leave room for "Kategori Lainnya"
                store_name = m.get("store_name", "Unknown Store")
                store_id = m.get("store_id", "")
                
                # Item display text (max 24 chars) - merchant name only
                item_text = store_name[:24] if len(store_name) > 24 else store_name
                
                items.append({
                    "item": item_text,
                    "id": f"REWARDS:{store_id}"  # ID for callback handling
                })
            
            # Add "Kategori Lainnya" option to browse other merchant categories
            items.append({
                "item": "Kategori Lainnya",
                "id": "KATEGORI_LAINNYA"
            })
            
            # Create dynamic content template via Content API
            unique_name = f"rewards_list_{uuid.uuid4().hex[:8]}"
            
            content_payload = {
                "friendly_name": unique_name,
                "language": "id",
                "types": {
                    "twilio/list-picker": {
                        "body": f"*LIHAT REWARD*\n\nHalo {customer_name},\n\n{stores_with_rewards} toko punya reward untukmu.\n\nPilih toko:",
                        "button": "Pilih Toko",
                        "items": items
                    },
                    "twilio/text": {
                        "body": f"LIHAT REWARD\n\nHalo {customer_name},\n\n{stores_with_rewards} toko punya reward untukmu."
                    }
                }
            }
            
            # Create the content template
            content_url = "https://content.twilio.com/v1/Content"
            auth = (self.account_sid, self.auth_token)
            
            create_response = requests.post(
                content_url,
                json=content_payload,
                auth=auth
            )
            
            if create_response.status_code not in [200, 201]:
                logger.error(f"Failed to create content template: {create_response.status_code} - {create_response.text}")
                return False
            
            content_data = create_response.json()
            content_sid = content_data.get("sid")
            
            if not content_sid:
                logger.error("No content SID returned from Content API")
                return False
            
            logger.info(f"Created dynamic rewards list-picker template: {content_sid}")
            
            # Send the message using the content template
            message = await self._send_message_async(
                from_=self.whatsapp_number,
                to=to_number,
                content_sid=content_sid
            )
            
            logger.info(f"Rewards merchant list-picker sent: SID {message.sid}")
            await self.log_message(message.sid, to_number, "rewards_merchant_list_picker")
            
            # Clean up: Delete the temporary template after sending
            try:
                delete_url = f"{content_url}/{content_sid}"
                requests.delete(delete_url, auth=auth)
                logger.info(f"Cleaned up temporary template: {content_sid}")
            except Exception as cleanup_error:
                logger.warning(f"Failed to cleanup template {content_sid}: {cleanup_error}")
            
            return True

        except PhoneNumberValidationError as e:
            logger.error(f"Invalid phone number: {str(e)}")
            return False
        except TwilioRestException as e:
            logger.error(f"Failed to send rewards merchant list-picker: {e.msg}")
            return False
        except Exception as e:
            logger.error(f"Unexpected error sending rewards merchant list-picker: {str(e)}")
            return False

    async def send_reward_list_picker(
        self,
        customer_phone: str,
        store_name: str,
        customer_points: int,
        rewards: List[Dict],
        store_id: str = None
    ) -> bool:
        """
        Send an interactive list-picker showing rewards from a specific store.
        
        This creates a dynamic list-picker content template via the Content API
        and sends it to the customer. Each reward appears as a selectable item.
        When selected, the callback ID (REWARD:{reward_id}:{store_id}) triggers reward detail display.
        
        Args:
            customer_phone: Customer WhatsApp number
            store_name: Store name
            customer_points: Customer's current points at this store
            rewards: List of reward dictionaries with id, name, points_required, description
            store_id: Store ID to include in callback for proper membership lookup
            
        Returns:
            bool: True if sent successfully
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return False

        try:
            import requests
            import uuid
            
            to_number = self._format_whatsapp_number(customer_phone)
            
            # Count redeemable rewards
            redeemable_count = sum(1 for r in rewards if customer_points >= r.get("points_required", 0))
            
            # Build list items (max 10 items for list-picker)
            items = []
            for r in rewards[:10]:
                reward_id = r.get("id") or r.get("reward_id") or r.get("_id", "")
                reward_name = r.get("name", "Reward")
                
                # Item display text (max 24 chars) - reward name only
                item_text = reward_name[:24] if len(reward_name) > 24 else reward_name
                
                # Include store_id in callback for proper membership lookup (handles owner-level rewards)
                callback_id = f"REWARD:{reward_id}:{store_id}" if store_id else f"REWARD:{reward_id}"
                items.append({
                    "item": item_text,
                    "id": callback_id  # ID for callback handling
                })
            
            # Create dynamic content template via Content API
            unique_name = f"reward_list_{uuid.uuid4().hex[:8]}"
            
            content_payload = {
                "friendly_name": unique_name,
                "language": "id",
                "types": {
                    "twilio/list-picker": {
                        "body": f"*REWARD {store_name.upper()}*\n\nPoin kamu: *{customer_points:,}*\n*{redeemable_count}* reward bisa ditukar.\n\nPilih reward:",
                        "button": "Pilih Reward",
                        "items": items
                    },
                    "twilio/text": {
                        "body": f"REWARD {store_name}\n\nPoin kamu: {customer_points:,}\n{redeemable_count} reward bisa ditukar."
                    }
                }
            }
            
            # Create the content template
            content_url = "https://content.twilio.com/v1/Content"
            auth = (self.account_sid, self.auth_token)
            
            create_response = requests.post(
                content_url,
                json=content_payload,
                auth=auth
            )
            
            if create_response.status_code not in [200, 201]:
                logger.error(f"Failed to create reward list template: {create_response.status_code} - {create_response.text}")
                # Fallback to text message
                return await self._send_reward_list_fallback(
                    customer_phone, store_name, customer_points, rewards
                )
            
            content_data = create_response.json()
            content_sid = content_data.get("sid")
            
            if not content_sid:
                logger.error("No content SID returned from Content API")
                return await self._send_reward_list_fallback(
                    customer_phone, store_name, customer_points, rewards
                )
            
            logger.info(f"Created dynamic reward list-picker template: {content_sid}")
            
            # Send the message using the content template
            message = await self._send_message_async(
                from_=self.whatsapp_number,
                to=to_number,
                content_sid=content_sid
            )
            
            logger.info(f"Reward list-picker sent: SID {message.sid}")
            await self.log_message(message.sid, to_number, "reward_list_picker")
            
            # Clean up: Delete the temporary template after sending
            try:
                delete_url = f"{content_url}/{content_sid}"
                requests.delete(delete_url, auth=auth)
                logger.info(f"Cleaned up temporary template: {content_sid}")
            except Exception as cleanup_error:
                logger.warning(f"Failed to cleanup template {content_sid}: {cleanup_error}")
            
            return True

        except PhoneNumberValidationError as e:
            logger.error(f"Invalid phone number: {str(e)}")
            return False
        except TwilioRestException as e:
            logger.error(f"Failed to send reward list-picker: {e.msg}")
            return await self._send_reward_list_fallback(
                customer_phone, store_name, customer_points, rewards
            )
        except Exception as e:
            logger.error(f"Unexpected error sending reward list-picker: {str(e)}")
            return await self._send_reward_list_fallback(
                customer_phone, store_name, customer_points, rewards
            )

    async def send_category_stores_list_picker(
        self,
        customer_phone: str,
        customer_name: str,
        category_label: str,
        stores_data: List[Dict],
        is_member: bool = False,
        emoji: str = "🎁",
        total_points: int = 0
    ) -> bool:
        """
        Send an interactive list-picker showing merchants in a category.
        
        When user selects a merchant, the callback ID (POINTS:{store_id}) triggers
        showing their points at that specific merchant.
        
        Args:
            customer_phone: Customer WhatsApp number
            customer_name: Customer name
            category_label: Category display label (e.g., "Restaurant", "Coffee Shop")
            stores_data: List of dicts with store_id, store_name, points (0 if not member)
            is_member: True if showing stores where customer is a member
            emoji: Category emoji
            total_points: Total points in this category (for members)
            
        Returns:
            bool: True if sent successfully
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return False

        try:
            import requests
            import uuid
            
            to_number = self._format_whatsapp_number(customer_phone)
            
            # Build list items (max 10 items for list-picker)
            items = []
            for s in stores_data[:10]:
                store_name = s.get("store_name") or s.get("name", "Unknown Store")
                store_id = s.get("store_id") or s.get("id", "")
                
                # Item display text (max 24 chars) - merchant name only
                item_text = store_name[:24] if len(store_name) > 24 else store_name
                
                items.append({
                    "item": item_text,
                    "id": f"POINTS:{store_id}"  # ID for callback handling
                })
            
            # Add "Kategori Lainnya" option at the end
            items.append({
                "item": "Kategori Lainnya",
                "id": "KATEGORI_LAINNYA"
            })
            
            # Create dynamic content template via Content API
            unique_name = f"category_list_{uuid.uuid4().hex[:8]}"
            
            if is_member:
                body_text = f"{emoji} *{category_label.upper()}*\n\nHalo {customer_name}!\n\nKamu terdaftar di *{len(stores_data)}* merchant.\n\nPilih toko untuk detail:"
            else:
                body_text = f"{emoji} *{category_label.upper()}*\n\nHalo {customer_name}!\n\nAda *{len(stores_data)}* merchant tersedia.\nKamu belum jadi member di kategori ini.\n\nPilih untuk info:"
            
            content_payload = {
                "friendly_name": unique_name,
                "language": "id",
                "types": {
                    "twilio/list-picker": {
                        "body": body_text,
                        "button": "Pilih Toko",
                        "items": items
                    },
                    "twilio/text": {
                        "body": body_text
                    }
                }
            }
            
            # Create the content template
            content_url = "https://content.twilio.com/v1/Content"
            auth = (self.account_sid, self.auth_token)
            
            create_response = requests.post(
                content_url,
                json=content_payload,
                auth=auth
            )
            
            if create_response.status_code not in [200, 201]:
                logger.error(f"Failed to create category list template: {create_response.status_code} - {create_response.text}")
                return False
            
            content_data = create_response.json()
            content_sid = content_data.get("sid")
            
            if not content_sid:
                logger.error("No content SID returned from Content API")
                return False
            
            logger.info(f"Created dynamic category list-picker template: {content_sid}")
            
            # Send the message using the content template
            message = await self._send_message_async(
                from_=self.whatsapp_number,
                to=to_number,
                content_sid=content_sid
            )
            
            logger.info(f"Category stores list-picker sent: SID {message.sid}")
            await self.log_message(message.sid, to_number, "category_stores_list_picker")
            
            # Clean up: Delete the temporary template after sending
            try:
                delete_url = f"{content_url}/{content_sid}"
                requests.delete(delete_url, auth=auth)
                logger.info(f"Cleaned up temporary template: {content_sid}")
            except Exception as cleanup_error:
                logger.warning(f"Failed to cleanup template {content_sid}: {cleanup_error}")
            
            return True

        except PhoneNumberValidationError as e:
            logger.error(f"Invalid phone number: {str(e)}")
            return False
        except TwilioRestException as e:
            logger.error(f"Failed to send category stores list-picker: {e.msg}")
            return False
        except Exception as e:
            logger.error(f"Unexpected error sending category stores list-picker: {str(e)}")
            return False

    async def send_all_categories_list_picker(
        self,
        customer_phone: str,
        customer_name: str,
        category_counts: Dict[str, int],
        total_points: int
    ) -> bool:
        """
        Send an interactive list-picker showing all category options.
        
        When user selects a category, the callback ID (LIHAT_MERCHANT_*) triggers
        showing merchants in that category.
        
        Args:
            customer_phone: Customer WhatsApp number
            customer_name: Customer name
            category_counts: Dict mapping category to count of stores customer is member of
            total_points: Total points across all merchants
            
        Returns:
            bool: True if sent successfully
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return False

        try:
            import requests
            import uuid
            
            to_number = self._format_whatsapp_number(customer_phone)
            
            # Category info for display
            categories = [
                {"key": "coffee_bakery", "label": "Coffee & Bakery", "emoji": "☕", "button_id": "LIHAT_MERCHANT_COFFEE"},
                {"key": "general_retail", "label": "General Retail", "emoji": "🛒", "button_id": "LIHAT_MERCHANT_RETAIL"},
                {"key": "salon_barbershop", "label": "Salon & Barbershop", "emoji": "💇", "button_id": "LIHAT_MERCHANT_BARBERSHOP"},
                {"key": "laundry_garment", "label": "Laundry & Garment", "emoji": "👔", "button_id": "LIHAT_MERCHANT_LAUNDRY"},
                {"key": "bookstore", "label": "Bookstore", "emoji": "📚", "button_id": "LIHAT_MERCHANT_BOOKSTORE"},
                {"key": "beauty_personal", "label": "Beauty & Personal", "emoji": "💄", "button_id": "LIHAT_MERCHANT_BEAUTYCARE"},
                {"key": "meat_grocery", "label": "Meat & Grocery", "emoji": "🥩", "button_id": "LIHAT_MERCHANT_GROCERY"},
                {"key": "restaurant", "label": "Restaurant", "emoji": "🍽️", "button_id": "LIHAT_MERCHANT_RESTAURANT"},
            ]
            
            # Build list items
            items = []
            for cat in categories:
                count = category_counts.get(cat["key"], 0)
                if count > 0:
                    item_text = f"{cat['emoji']} {cat['label']} ({count})"
                else:
                    item_text = f"{cat['emoji']} {cat['label']}"
                
                # Truncate to 24 chars
                item_text = item_text[:24] if len(item_text) > 24 else item_text
                
                items.append({
                    "item": item_text,
                    "id": cat["button_id"]
                })
            
            # Create dynamic content template via Content API
            unique_name = f"all_categories_{uuid.uuid4().hex[:8]}"
            
            member_count = sum(category_counts.values())
            body_text = f"*PILIH KATEGORI MERCHANT*\n\nHalo {customer_name}! 👋\n\nTotal Poin: *{total_points:,}*\nMember di: *{member_count}* merchant\n\nPilih kategori:"
            
            content_payload = {
                "friendly_name": unique_name,
                "language": "id",
                "types": {
                    "twilio/list-picker": {
                        "body": body_text,
                        "button": "Pilih Kategori",
                        "items": items
                    },
                    "twilio/text": {
                        "body": body_text
                    }
                }
            }
            
            # Create the content template
            content_url = "https://content.twilio.com/v1/Content"
            auth = (self.account_sid, self.auth_token)
            
            create_response = requests.post(
                content_url,
                json=content_payload,
                auth=auth
            )
            
            if create_response.status_code not in [200, 201]:
                logger.error(f"Failed to create all categories template: {create_response.status_code} - {create_response.text}")
                return False
            
            content_data = create_response.json()
            content_sid = content_data.get("sid")
            
            if not content_sid:
                logger.error("No content SID returned from Content API")
                return False
            
            logger.info(f"Created dynamic all categories list-picker template: {content_sid}")
            
            # Send the message using the content template
            message = await self._send_message_async(
                from_=self.whatsapp_number,
                to=to_number,
                content_sid=content_sid
            )
            
            logger.info(f"All categories list-picker sent: SID {message.sid}")
            await self.log_message(message.sid, to_number, "all_categories_list_picker")
            
            # Clean up: Delete the temporary template after sending
            try:
                delete_url = f"{content_url}/{content_sid}"
                requests.delete(delete_url, auth=auth)
                logger.info(f"Cleaned up temporary template: {content_sid}")
            except Exception as cleanup_error:
                logger.warning(f"Failed to cleanup template {content_sid}: {cleanup_error}")
            
            return True

        except PhoneNumberValidationError as e:
            logger.error(f"Invalid phone number: {str(e)}")
            return False
        except TwilioRestException as e:
            logger.error(f"Failed to send all categories list-picker: {e.msg}")
            return False
        except Exception as e:
            logger.error(f"Unexpected error sending all categories list-picker: {str(e)}")
            return False

    async def _send_reward_list_fallback(
        self,
        customer_phone: str,
        store_name: str,
        customer_points: int,
        rewards: List[Dict]
    ) -> bool:
        """Fallback text message for reward list when list-picker fails"""
        try:
            to_number = self._format_whatsapp_number(customer_phone)
            
            # Build rewards list text
            rewards_text = ""
            redeemable_count = 0
            for r in rewards[:10]:
                name = r.get("name", "Reward")
                points = r.get("points_required", 0)
                if customer_points >= points:
                    rewards_text += f"\n[v] *{name}*\n    └ {points:,} poin (Bisa ditukar)\n"
                    redeemable_count += 1
                else:
                    needed = points - customer_points
                    rewards_text += f"\n[ ] {name}\n    └ {points:,} poin (kurang {needed:,})\n"
            
            message_body = f"""*REWARD {store_name.upper()}*

*POIN KAMU: {customer_points:,}*

*REWARD TERSEDIA:*
{rewards_text}
━━━━━━━━━━━━━━━━━━
*{redeemable_count} reward bisa ditukar*

Datang ke *{store_name}* untuk
menukarkan reward Anda.

_GiftuPoint_"""

            message = await self._send_message_async(
                from_=self.whatsapp_number,
                to=to_number,
                body=message_body
            )

            logger.info(f"Reward list fallback sent: SID {message.sid}")
            return True

        except Exception as e:
            logger.error(f"Failed to send reward list fallback: {str(e)}")
            return False

    # =========================================================================
    # WELCOME CAROUSEL (for customer onboarding)
    # =========================================================================
    #
    # Template: giftupoint_welcoming_10022026 (8-card category carousel)
    # Content SID: HXb7bb3fd15a9a8c49c1ed742459d2c9d1 (set via TWILIO_TEMPLATE_WELCOME_CAROUSEL env var)
    # Language: id (Indonesian)
    # Category: MARKETING
    #
    # Variables:
    #   {{1}} = Customer name
    #   {{2}} = Store name (merchant location)
    #   {{3}} = Transaction amount (Rp)
    #   {{4}} = Points earned
    #   {{5}} = Total points
    #
    # Body:
    # *Selamat Datang di GiftuPoint!*
    # Halo, {{1}}!
    # Terima kasih telah bergabung dengan program loyalitas di {{2}}. 
    # Berikut detail transaksi kamu:
    # Lokasi Merchant: {{2}}
    # Jumlah Transaksi: Rp{{3}}
    # Poin diperoleh: +{{4}}
    # Total Poin Sekarang: +{{5}}
    # ...
    #
    # Cards (6 category cards):
    # ┌─────────────────────────────────────────────────────────────────────────┐
    # │ Card 1: Coffee Shops                                                    │
    # │   Media:  https://gitlab.com/giftu/artwork/-/raw/main/twilio/v2/coffee-shop.png │
    # │   Button: QUICK_REPLY, title="Lihat Merchant", id="LIHAT_MERCHANT_COFFEE" │
    # ├─────────────────────────────────────────────────────────────────────────┤
    # │ Card 2: General Retail                                                  │
    # │   Media:  https://gitlab.com/giftu/artwork/-/raw/main/twilio/v2/general-retail.png │
    # │   Button: QUICK_REPLY, title="Lihat Merchant", id="LIHAT_MERCHANT_RETAIL" │
    # ├─────────────────────────────────────────────────────────────────────────┤
    # │ Card 3: Salon & Barbershop                                              │
    # │   Media:  https://gitlab.com/giftu/artwork/-/raw/main/twilio/v2/barbershop.png │
    # │   Button: QUICK_REPLY, title="Lihat Merchant", id="LIHAT_MERCHANT_BARBERSHOP" │
    # ├─────────────────────────────────────────────────────────────────────────┤
    # │ Card 4: Bookstore                                                       │
    # │   Media:  https://gitlab.com/giftu/artwork/-/raw/main/twilio/v2/bookstore.png │
    # │   Button: QUICK_REPLY, title="Lihat Merchant", id="LIHAT_MERCHANT_BOOKSTORE" │
    # ├─────────────────────────────────────────────────────────────────────────┤
    # │ Card 5: Meat & Grocery Shops                                            │
    # │   Media:  https://gitlab.com/giftu/artwork/-/raw/main/twilio/v2/groceries.png │
    # │   Button: QUICK_REPLY, title="Lihat Merchant", id="LIHAT_MERCHANT_GROCERY" │
    # ├─────────────────────────────────────────────────────────────────────────┤
    # │ Card 6: Restaurant                                                      │
    # │   Media:  https://gitlab.com/giftu/artwork/-/raw/main/twilio/v2/restaurant.png │
    # │   Button: QUICK_REPLY, title="Lihat Merchant", id="LIHAT_MERCHANT_RESTAURANT" │
    # ├─────────────────────────────────────────────────────────────────────────┤
    # │ Card 7: Laundry & Garment Care                                          │
    # │   Media:  https://gitlab.com/giftu/artwork/-/raw/main/twilio/v2/laundrycare.png │
    # │   Button: QUICK_REPLY, title="Lihat Merchant", id="LIHAT_MERCHANT_LAUNDRY" │
    # ├─────────────────────────────────────────────────────────────────────────┤
    # │ Card 8: Beauty & Personal Care                                          │
    # │   Media:  https://gitlab.com/giftu/artwork/-/raw/main/twilio/v2/beautycare.png │
    # │   Button: QUICK_REPLY, title="Lihat Merchant", id="LIHAT_MERCHANT_BEAUTYCARE" │
    # └─────────────────────────────────────────────────────────────────────────┘
    #
    # Category to button mapping:
    #   LIHAT_MERCHANT_COFFEE     -> coffee_bakery
    #   LIHAT_MERCHANT_RETAIL     -> general_retail
    #   LIHAT_MERCHANT_BARBERSHOP -> salon_barbershop
    #   LIHAT_MERCHANT_BOOKSTORE  -> bookstore
    #   LIHAT_MERCHANT_GROCERY    -> meat_grocery
    #   LIHAT_MERCHANT_RESTAURANT -> restaurant
    #   LIHAT_MERCHANT_LAUNDRY    -> laundry_garment
    #   LIHAT_MERCHANT_BEAUTYCARE -> beauty_personal
    #
    # =========================================================================

    async def send_welcome_carousel(
        self,
        customer_phone: str,
        customer_name: str,
        store_name: str,
        transaction_amount: int,
        points_earned: int,
        total_points: int
    ) -> bool:
        """
        Send the welcome carousel to a new customer.
        
        REQUIRES: TWILIO_TEMPLATE_WELCOME_CAROUSEL must be set with an approved template SID.
        
        Template: giftupoint_welcoming_10022026 (8-card category carousel)
        Content SID: HXb7bb3fd15a9a8c49c1ed742459d2c9d1
        Category: MARKETING
        
        Variables:
            {{1}} = customer_name (e.g., "Ananda")
            {{2}} = store_name (merchant location, e.g., "DLanggu Coffee")
            {{3}} = transaction_amount (Rp, e.g., "30000" -> formatted as "30.000")
            {{4}} = points_earned (e.g., "2")
            {{5}} = total_points (e.g., "100")
        
        Args:
            customer_phone: Customer WhatsApp number
            customer_name: Customer name for personalization
            store_name: Name of the store customer registered at
            transaction_amount: Initial transaction amount
            points_earned: Points earned from transaction
            total_points: Customer's total points
            
        Returns:
            bool: True if sent successfully
        """
        if not self.client:
            logger.error("WhatsApp service not initialized")
            return False
        
        if not self.template_welcome_carousel:
            logger.warning("Welcome carousel template not configured. Falling back to notification template.")
            # Fallback to notification template
            if self.template_notification:
                return await self.send_notification(
                    customer_phone=customer_phone,
                    customer_name=customer_name,
                    store_name=store_name,
                    transaction_amount=transaction_amount,
                    points_earned=points_earned,
                    total_points=total_points
                )
            else:
                logger.error("No template configured for welcome message.")
                return False

        try:
            to_number = self._format_whatsapp_number(customer_phone)
            
            # Send carousel using approved template
            message = await self._send_message_async(
                from_=self.whatsapp_number,
                to=to_number,
                content_sid=self.template_welcome_carousel,
                content_variables=json.dumps({
                    "1": customer_name,
                    "2": store_name,
                    "3": f"{transaction_amount:,}".replace(",", "."),
                    "4": str(points_earned),
                    "5": str(total_points)
                })
            )
            
            logger.info(f"Welcome carousel sent to {customer_phone}: SID {message.sid}")
            await self.log_message(message.sid, to_number, "welcome_carousel")
            return True

        except PhoneNumberValidationError as e:
            logger.error(f"Invalid phone number: {str(e)}")
            return False
        except TwilioRestException as e:
            logger.error(f"Failed to send welcome carousel: {e.msg}")
            # Fallback to notification template if carousel fails
            logger.info("Falling back to notification template for welcome")
            if self.template_notification:
                return await self.send_notification(
                    customer_phone=customer_phone,
                    customer_name=customer_name,
                    store_name=store_name,
                    transaction_amount=transaction_amount,
                    points_earned=points_earned,
                    total_points=total_points
                )
            return False
        except Exception as e:
            logger.error(f"Unexpected error sending welcome carousel: {str(e)}")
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
                msg = await self._send_message_async(
                    from_=self.whatsapp_number,
                    to=to_number,
                    body=message,
                    media_url=[image_url]
                )
            else:
                msg = await self._send_message_async(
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
                    await self._send_message_async(
                        from_=self.whatsapp_number,
                        to=to_number,
                        body=personalized_message,
                        media_url=[image_url]
                    )
                else:
                    await self._send_message_async(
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
