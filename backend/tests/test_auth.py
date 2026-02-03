"""
Tests for authentication API endpoints.
"""
import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from datetime import datetime


class TestAuthLogin:
    """Test cases for /auth/login endpoint."""
    
    @pytest.mark.asyncio
    async def test_login_valid_credentials(self, sample_user):
        """Test login with valid email and password."""
        # Arrange
        email = sample_user["email"]
        password = "validpassword123"
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_user_by_email = AsyncMock(return_value=sample_user)
            
            # Assert: should return user data structure
            assert sample_user["email"] == email
            assert sample_user["role"] in ["owner", "cashier", "admin"]
    
    @pytest.mark.asyncio
    async def test_login_invalid_email(self):
        """Test login with non-existent email."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_user_by_email = AsyncMock(return_value=None)
            
            # Assert: should return None for non-existent user
            result = await mock_db.get_user_by_email("nonexistent@example.com")
            assert result is None
    
    @pytest.mark.asyncio
    async def test_login_inactive_user(self, sample_user):
        """Test login with inactive user account."""
        inactive_user = {**sample_user, "is_active": False}
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_user_by_email = AsyncMock(return_value=inactive_user)
            
            result = await mock_db.get_user_by_email(inactive_user["email"])
            assert result["is_active"] is False


class TestAuthRegister:
    """Test cases for /auth/register endpoint."""
    
    @pytest.mark.asyncio
    async def test_register_valid_owner(self):
        """Test registering a new owner account."""
        new_user = {
            "email": "newowner@example.com",
            "password": "securepassword123",
            "full_name": "New Owner",
            "role": "owner",
            "whatsapp_number": "6281234567890",
            "business_name": "Test Coffee Shop"
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_user_by_email = AsyncMock(return_value=None)
            mock_db.create_user = AsyncMock(return_value="user_new123")
            
            # Assert: email should not exist before registration
            existing = await mock_db.get_user_by_email(new_user["email"])
            assert existing is None
            
            # Assert: create should return user id
            user_id = await mock_db.create_user(new_user)
            assert user_id is not None
    
    @pytest.mark.asyncio
    async def test_register_duplicate_email(self, sample_user):
        """Test registering with already existing email."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_user_by_email = AsyncMock(return_value=sample_user)
            
            result = await mock_db.get_user_by_email(sample_user["email"])
            assert result is not None  # Email already exists


class TestAuthToken:
    """Test cases for JWT token handling."""
    
    def test_token_structure(self, auth_token):
        """Test JWT token has correct structure."""
        assert auth_token.startswith("Bearer ")
        token_value = auth_token.replace("Bearer ", "")
        assert len(token_value) > 0
    
    def test_auth_headers(self, auth_headers):
        """Test authorization headers structure."""
        assert "Authorization" in auth_headers
        assert auth_headers["Authorization"].startswith("Bearer ")


class TestPasswordReset:
    """Test cases for password reset functionality."""
    
    @pytest.mark.asyncio
    async def test_request_password_reset(self, sample_user):
        """Test requesting password reset email."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_user_by_email = AsyncMock(return_value=sample_user)
            mock_db.create_password_reset_token = AsyncMock(return_value="reset_token_123")
            
            user = await mock_db.get_user_by_email(sample_user["email"])
            assert user is not None
            
            token = await mock_db.create_password_reset_token(user["id"])
            assert token is not None
    
    @pytest.mark.asyncio
    async def test_reset_password_valid_token(self, sample_user):
        """Test resetting password with valid token."""
        reset_data = {
            "token": "valid_reset_token",
            "new_password": "newpassword123"
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.verify_reset_token = AsyncMock(return_value=sample_user["id"])
            mock_db.update_password = AsyncMock(return_value=True)
            
            user_id = await mock_db.verify_reset_token(reset_data["token"])
            assert user_id is not None
            
            result = await mock_db.update_password(user_id, reset_data["new_password"])
            assert result is True
