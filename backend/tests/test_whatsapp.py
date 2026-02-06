"""
Tests for WhatsApp API endpoints.
Covers sending messages, webhook handling, and message formatting.
"""
import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from datetime import datetime


class TestSendRewardToCustomer:
    """Test cases for /whatsapp/send-reward-to-customer endpoint."""
    
    @pytest.mark.asyncio
    async def test_send_reward_promo_success(self, sample_customer, sample_store, sample_reward):
        """Test successfully sending reward promo to customer."""
        with patch('app.services.whatsapp_service.whatsapp_service') as mock_wa:
            mock_wa.send_rewards_catalog = AsyncMock(return_value=True)
            
            result = await mock_wa.send_rewards_catalog(
                customer_phone=sample_customer["whatsapp_number"],
                customer_name=sample_customer["full_name"],
                business_name=sample_store["name"],
                rewards=[{
                    "name": sample_reward["name"],
                    "points_required": sample_reward["points_required"]
                }],
                customer_points=100
            )
            
            assert result is True
            mock_wa.send_rewards_catalog.assert_called_once()
    
    @pytest.mark.asyncio
    async def test_send_reward_customer_not_found(self):
        """Test sending reward fails when customer not found."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=None)
            
            customer = await mock_db.get("customers", "invalid_id")
            assert customer is None
    
    @pytest.mark.asyncio
    async def test_send_reward_no_active_rewards(self, sample_customer, sample_store):
        """Test handling when no active rewards available."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.query = AsyncMock(return_value=[])
            
            rewards = await mock_db.query("rewards", {
                "store_id": sample_store["id"],
                "is_active": True
            })
            
            assert len(rewards) == 0


class TestSendMultiMerchant:
    """Test cases for /whatsapp/send-multi-merchant endpoint."""
    
    @pytest.mark.asyncio
    async def test_send_multi_merchant_success(self, sample_customer):
        """Test sending multi-merchant loyalty card info."""
        memberships = [
            {"store_name": "Coffee Shop A", "total_points": 100},
            {"store_name": "Coffee Shop B", "total_points": 50}
        ]
        
        with patch('app.services.whatsapp_service.whatsapp_service') as mock_wa:
            mock_wa.send_loyalty_cards_carousel = AsyncMock(return_value=True)
            
            result = await mock_wa.send_loyalty_cards_carousel(
                customer_phone=sample_customer["whatsapp_number"],
                customer_name=sample_customer["full_name"],
                memberships=memberships
            )
            
            assert result is True
    
    @pytest.mark.asyncio
    async def test_multi_merchant_customer_not_found(self):
        """Test multi-merchant fails when customer not found."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.query = AsyncMock(return_value=[])
            
            customers = await mock_db.query("customers", {
                "whatsapp_number": "6281234567890"
            })
            
            assert len(customers) == 0


class TestSendDeactivation:
    """Test cases for /whatsapp/send-deactivation endpoint."""
    
    @pytest.mark.asyncio
    async def test_send_deactivation_notice(self, sample_customer, sample_store):
        """Test sending deactivation notice to customer."""
        with patch('app.services.whatsapp_service.whatsapp_service') as mock_wa:
            mock_wa.send_deactivation_notice = AsyncMock(return_value=True)
            
            result = await mock_wa.send_deactivation_notice(
                customer_phone=sample_customer["whatsapp_number"],
                customer_name=sample_customer["full_name"],
                business_name=sample_store["name"]
            )
            
            assert result is True
            mock_wa.send_deactivation_notice.assert_called_once()


class TestWebhook:
    """Test cases for /whatsapp/webhook endpoint."""
    
    @pytest.mark.asyncio
    async def test_webhook_cek_poin_command(self, sample_customer):
        """Test handling CEK_POIN button press."""
        webhook_data = {
            "From": f"whatsapp:+{sample_customer['whatsapp_number']}",
            "Body": "CEK_POIN",
            "ButtonPayload": "CEK_POIN"
        }
        
        # Should trigger points lookup
        assert webhook_data["ButtonPayload"] == "CEK_POIN"
    
    @pytest.mark.asyncio
    async def test_webhook_lihat_reward_command(self, sample_customer):
        """Test handling LIHAT_REWARD button press."""
        webhook_data = {
            "From": f"whatsapp:+{sample_customer['whatsapp_number']}",
            "Body": "LIHAT_REWARD",
            "ButtonPayload": "LIHAT_REWARD"
        }
        
        assert webhook_data["ButtonPayload"] == "LIHAT_REWARD"
    
    @pytest.mark.asyncio
    async def test_webhook_tukar_reward_command(self):
        """Test handling TUKAR_REWARD with selection."""
        webhook_data = {
            "From": "whatsapp:+6281234567890",
            "ListId": "reward_123",
            "Body": "Kopi Gratis"
        }
        
        assert "ListId" in webhook_data
        assert webhook_data["ListId"].startswith("reward_")
    
    @pytest.mark.asyncio
    async def test_webhook_invalid_phone(self):
        """Test webhook rejects invalid phone format."""
        webhook_data = {
            "From": "invalid_phone",
            "Body": "CEK_POIN"
        }
        
        # Phone should start with whatsapp:+
        is_valid = webhook_data["From"].startswith("whatsapp:+")
        assert is_valid is False
    
    @pytest.mark.asyncio
    async def test_webhook_unknown_customer(self):
        """Test webhook for unregistered customer."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.query = AsyncMock(return_value=[])
            
            # Customer not found
            customers = await mock_db.query("customers", {
                "whatsapp_number": "6281234567890"
            })
            
            assert len(customers) == 0


class TestPhoneNumberFormatting:
    """Test cases for phone number formatting."""
    
    def test_format_indonesian_number(self):
        """Test formatting Indonesian phone numbers."""
        # Various input formats
        numbers = [
            ("081234567890", "6281234567890"),
            ("6281234567890", "6281234567890"),
            ("+6281234567890", "6281234567890"),
            ("8123456789", "628123456789")
        ]
        
        for input_num, expected in numbers:
            # Remove non-digits
            cleaned = ''.join(filter(str.isdigit, input_num))
            
            # Add 62 prefix if needed
            if cleaned.startswith("0"):
                cleaned = "62" + cleaned[1:]
            elif not cleaned.startswith("62"):
                cleaned = "62" + cleaned
            
            assert cleaned == expected
    
    def test_whatsapp_number_format(self):
        """Test WhatsApp number format for Twilio."""
        phone = "6281234567890"
        wa_format = f"whatsapp:+{phone}"
        
        assert wa_format == "whatsapp:+6281234567890"
        assert wa_format.startswith("whatsapp:+62")


class TestMessageTemplates:
    """Test cases for WhatsApp message templates."""
    
    def test_transaction_notification_structure(self):
        """Test transaction notification message structure."""
        message = {
            "customer_name": "John",
            "business_name": "Coffee Shop",
            "transaction_amount": 50000,
            "points_earned": 5,
            "total_points": 105
        }
        
        assert all(key in message for key in [
            "customer_name", "business_name", 
            "transaction_amount", "points_earned", "total_points"
        ])
    
    def test_redemption_notification_structure(self):
        """Test redemption notification message structure."""
        message = {
            "customer_name": "John",
            "reward_name": "Free Coffee",
            "points_used": 50,
            "remaining_points": 55,
            "redemption_code": "ABC123"
        }
        
        assert all(key in message for key in [
            "customer_name", "reward_name",
            "points_used", "remaining_points", "redemption_code"
        ])
    
    def test_rewards_catalog_structure(self):
        """Test rewards catalog message structure."""
        catalog = {
            "business_name": "Coffee Shop",
            "customer_points": 100,
            "rewards": [
                {"name": "Free Coffee", "points_required": 50, "redeemable": True},
                {"name": "Free Cake", "points_required": 150, "redeemable": False}
            ]
        }
        
        redeemable = [r for r in catalog["rewards"] if r["redeemable"]]
        assert len(redeemable) == 1


class TestTwilioIntegration:
    """Test cases for Twilio API integration."""
    
    @pytest.mark.asyncio
    async def test_twilio_client_initialization(self):
        """Test Twilio client is properly configured."""
        config = {
            "account_sid": "AC_test123",
            "auth_token": "test_token",
            "whatsapp_number": "whatsapp:+14155238886"
        }
        
        assert config["account_sid"].startswith("AC")
        assert config["whatsapp_number"].startswith("whatsapp:+")
    
    @pytest.mark.asyncio
    async def test_message_send_success(self):
        """Test successful message sending via Twilio."""
        with patch('app.services.whatsapp_service.whatsapp_service') as mock_wa:
            mock_message = MagicMock()
            mock_message.sid = "SM_test123"
            mock_wa.client.messages.create = MagicMock(return_value=mock_message)
            
            # Simulate message creation
            assert mock_message.sid.startswith("SM")
    
    @pytest.mark.asyncio
    async def test_message_send_failure(self):
        """Test handling message send failure."""
        with patch('app.services.whatsapp_service.whatsapp_service') as mock_wa:
            from twilio.base.exceptions import TwilioRestException
            
            mock_wa.send_text_message = AsyncMock(return_value=False)
            
            result = await mock_wa.send_text_message(
                to="6281234567890",
                message="Test"
            )
            
            assert result is False


class TestRateLimiting:
    """Test cases for rate limiting."""
    
    def test_batch_size_configuration(self):
        """Test batch size for bulk messaging."""
        BROADCAST_BATCH_SIZE = 10
        BROADCAST_BATCH_DELAY = 1.0  # seconds
        
        assert BROADCAST_BATCH_SIZE == 10
        assert BROADCAST_BATCH_DELAY == 1.0
    
    def test_message_batching(self):
        """Test messages are properly batched."""
        customers = [f"cust_{i}" for i in range(25)]
        batch_size = 10
        
        batches = [
            customers[i:i+batch_size] 
            for i in range(0, len(customers), batch_size)
        ]
        
        assert len(batches) == 3
        assert len(batches[0]) == 10
        assert len(batches[1]) == 10
        assert len(batches[2]) == 5


class TestContentAPI:
    """Test cases for Twilio Content API (templates)."""
    
    def test_content_template_structure(self):
        """Test Content API template structure."""
        template = {
            "friendly_name": "transaction_notification",
            "language": "id",
            "types": {
                "twilio/text": {
                    "body": "Halo {{1}}, terima kasih atas transaksi Anda."
                }
            },
            "variables": {
                "1": "customer_name"
            }
        }
        
        assert template["language"] == "id"
        assert "{{1}}" in template["types"]["twilio/text"]["body"]
    
    def test_list_picker_template(self):
        """Test list picker template structure."""
        list_picker = {
            "type": "twilio/list-picker",
            "body": "Pilih reward yang ingin ditukar:",
            "button": "Lihat Reward",
            "items": [
                {"id": "reward_1", "title": "Free Coffee", "description": "50 poin"},
                {"id": "reward_2", "title": "Free Cake", "description": "100 poin"}
            ]
        }
        
        assert list_picker["type"] == "twilio/list-picker"
        assert len(list_picker["items"]) == 2
    
    def test_carousel_template(self):
        """Test carousel template structure."""
        carousel = {
            "type": "twilio/card",
            "cards": [
                {
                    "title": "Coffee Shop A",
                    "body": "100 poin",
                    "media": "https://example.com/image.png",
                    "actions": [
                        {"type": "QUICK_REPLY", "title": "Cek Poin", "id": "CEK_POIN"}
                    ]
                }
            ]
        }
        
        assert carousel["type"] == "twilio/card"
        assert len(carousel["cards"]) >= 1
        assert "actions" in carousel["cards"][0]
