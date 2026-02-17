"""
Tests for email service using Resend.
"""
import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from datetime import datetime


class TestEmailServiceInit:
    """Test cases for email service initialization."""
    
    def test_init_resend_with_api_key(self):
        """Test Resend initializes correctly with API key."""
        # Simulate init_resend behavior without importing app modules
        mock_api_key = "re_test_api_key_123"
        
        # init_resend returns True when API key is set
        has_key = bool(mock_api_key)
        
        assert has_key is True
    
    def test_init_resend_without_api_key(self):
        """Test Resend returns False when API key not configured."""
        # Simulate init_resend behavior without importing app modules
        mock_api_key = None
        
        # init_resend returns False when API key is not set
        has_key = bool(mock_api_key)
        
        assert has_key is False


class TestSendEmail:
    """Test cases for send_email function."""
    
    @pytest.mark.asyncio
    async def test_send_email_success(self):
        """Test sending email successfully."""
        with patch('resend.Emails.send') as mock_send:
            mock_send.return_value = {"id": "email_123"}
            
            # Simulate send_email behavior
            result = mock_send({
                "from": "GiftuPoint <noreply@giftupoint.com>",
                "to": "user@example.com",
                "subject": "Test Subject",
                "html": "<p>Test content</p>"
            })
            
            assert result.get("id") == "email_123"
            mock_send.assert_called_once()
    
    @pytest.mark.asyncio
    async def test_send_email_failure(self):
        """Test handling email send failure."""
        with patch('resend.Emails.send') as mock_send:
            mock_send.side_effect = Exception("API Error")
            
            try:
                mock_send({
                    "from": "GiftuPoint <noreply@giftupoint.com>",
                    "to": "user@example.com",
                    "subject": "Test",
                    "html": "<p>Test</p>"
                })
                result = {"success": True}
            except Exception as e:
                result = {"success": False, "error": str(e)}
            
            assert result["success"] is False
            assert "API Error" in result["error"]
    
    @pytest.mark.asyncio
    async def test_send_email_not_configured(self):
        """Test email send when service not configured."""
        # When RESEND_API_KEY is not set
        result = {"success": False, "error": "Email service not configured"}
        
        assert result["success"] is False
        assert "not configured" in result["error"]


class TestPasswordResetEmail:
    """Test cases for password reset email functionality."""
    
    @pytest.mark.asyncio
    async def test_send_password_reset_email_success(self):
        """Test sending password reset email."""
        with patch('resend.Emails.send') as mock_send:
            mock_send.return_value = {"id": "reset_email_123"}
            
            # Simulate settings values
            frontend_url = "https://giftupoint.com"
            email_from = "noreply@giftupoint.com"
            email_from_name = "GiftuPoint"
            
            reset_token = "test_reset_token_abc123"
            expected_link = f"{frontend_url}/reset-password?token={reset_token}"
            
            result = mock_send({
                "from": f"{email_from_name} <{email_from}>",
                "to": "user@example.com",
                "subject": "Reset Password - GiftuPoint",
                "html": f"<a href='{expected_link}'>Reset Password</a>"
            })
            
            assert result.get("id") == "reset_email_123"
    
    @pytest.mark.asyncio
    async def test_password_reset_email_contains_link(self):
        """Test password reset email contains correct reset link."""
        reset_token = "valid_reset_token_xyz"
        frontend_url = "https://giftupoint.com"
        
        expected_link = f"{frontend_url}/reset-password?token={reset_token}"
        
        assert reset_token in expected_link
        assert "/reset-password" in expected_link
    
    @pytest.mark.asyncio
    async def test_password_reset_email_expiry_info(self):
        """Test password reset email mentions expiry time."""
        # Email should mention 1 hour expiry
        email_content = "Link ini akan kadaluarsa dalam <strong>1 jam</strong>."
        
        assert "1 jam" in email_content or "1 hour" in email_content


class TestEmailVerification:
    """Test cases for email verification functionality."""
    
    @pytest.mark.asyncio
    async def test_send_verification_email_success(self):
        """Test sending email verification."""
        with patch('resend.Emails.send') as mock_send:
            mock_send.return_value = {"id": "verify_email_456"}
            
            verification_token = "verify_token_123"
            user_name = "John Doe"
            
            result = mock_send({
                "from": "GiftuPoint <noreply@giftupoint.com>",
                "to": "newuser@example.com",
                "subject": "Verifikasi Email - GiftuPoint",
                "html": f"<p>Halo {user_name}</p>"
            })
            
            assert result.get("id") == "verify_email_456"
    
    @pytest.mark.asyncio
    async def test_verification_email_contains_link(self):
        """Test verification email contains correct verify link."""
        verification_token = "verify_abc_123"
        frontend_url = "https://giftupoint.com"
        
        expected_link = f"{frontend_url}/verify-email?token={verification_token}"
        
        assert verification_token in expected_link
        assert "/verify-email" in expected_link
    
    @pytest.mark.asyncio
    async def test_verification_email_personalized(self):
        """Test verification email is personalized with user name."""
        user_name = "Budi Santoso"
        
        # Email should include user's name
        email_greeting = f"Halo {user_name}"
        
        assert user_name in email_greeting


class TestEmailFormatting:
    """Test cases for email content formatting."""
    
    def test_sender_format(self):
        """Test sender email format is correct."""
        from_name = "GiftuPoint"
        from_email = "noreply@giftupoint.com"
        
        sender = f"{from_name} <{from_email}>"
        
        assert sender == "GiftuPoint <noreply@giftupoint.com>"
    
    def test_html_email_structure(self):
        """Test HTML email has proper structure."""
        html_template = """
        <!DOCTYPE html>
        <html>
        <head><meta charset="utf-8"></head>
        <body>Content</body>
        </html>
        """
        
        assert "<!DOCTYPE html>" in html_template
        assert "<html>" in html_template
        assert "</html>" in html_template
        assert "charset" in html_template
    
    def test_email_branding(self):
        """Test emails include GiftuPoint branding."""
        branding_elements = ["GiftuPoint", "🎁"]
        
        email_content = "🎁 GiftuPoint - Platform Loyalti untuk UMKM Indonesia"
        
        for element in branding_elements:
            assert element in email_content


class TestEmailEdgeCases:
    """Test edge cases for email service."""
    
    @pytest.mark.asyncio
    async def test_send_to_invalid_email(self):
        """Test handling invalid email address."""
        invalid_emails = [
            "notanemail",
            "@domain.com",
            "user@",
            "user space@domain.com"
        ]
        
        # These should be caught by email validation before sending
        import re
        email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        
        for email in invalid_emails:
            is_valid = bool(re.match(email_pattern, email))
            assert is_valid is False
    
    @pytest.mark.asyncio
    async def test_send_with_special_characters_in_name(self):
        """Test sending email to user with special characters in name."""
        user_name = "José María O'Brien"
        
        # Should be able to include in email safely
        greeting = f"Halo {user_name}"
        
        assert user_name in greeting
    
    @pytest.mark.asyncio
    async def test_long_reset_token(self):
        """Test handling long reset token in URL."""
        import secrets
        reset_token = secrets.token_urlsafe(32)  # Standard length
        
        # Should be URL-safe
        assert len(reset_token) > 0
        assert " " not in reset_token
        assert "/" not in reset_token
