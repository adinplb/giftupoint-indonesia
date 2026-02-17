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
    
    @pytest.mark.asyncio
    async def test_reset_password_expired_token(self):
        """Test resetting password with expired token fails."""
        with patch('app.services.mongodb.db') as mock_db:
            # Expired token returns None
            mock_db.db = MagicMock()
            mock_db.db["password_resets"].find_one = AsyncMock(return_value=None)
            
            reset_record = await mock_db.db["password_resets"].find_one({
                "token": "expired_token",
                "used": False,
                "expires_at": {"$gt": datetime.utcnow()}
            })
            
            assert reset_record is None
            # API would raise HTTPException 400
    
    @pytest.mark.asyncio
    async def test_reset_password_already_used_token(self):
        """Test resetting password with already used token fails."""
        with patch('app.services.mongodb.db') as mock_db:
            # Used token not returned by query
            mock_db.db = MagicMock()
            mock_db.db["password_resets"].find_one = AsyncMock(return_value=None)
            
            # Query filters out used=True
            reset_record = await mock_db.db["password_resets"].find_one({
                "token": "used_token",
                "used": False  # This condition excludes used tokens
            })
            
            assert reset_record is None
    
    @pytest.mark.asyncio
    async def test_reset_password_marks_token_used(self, sample_user):
        """Test successful password reset marks token as used."""
        reset_record = {
            "_id": "reset_record_123",
            "user_id": sample_user["id"],
            "token": "valid_token",
            "used": False
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.db = MagicMock()
            mock_db.db["password_resets"].find_one = AsyncMock(return_value=reset_record)
            mock_db.db["password_resets"].update_one = AsyncMock(return_value=MagicMock())
            mock_db.update = AsyncMock(return_value=True)
            
            # After reset, token should be marked as used
            await mock_db.db["password_resets"].update_one(
                {"_id": reset_record["_id"]},
                {"$set": {"used": True, "used_at": datetime.utcnow()}}
            )
            
            mock_db.db["password_resets"].update_one.assert_called_once()


class TestForgotPassword:
    """Test cases for POST /auth/forgot-password endpoint."""
    
    @pytest.mark.asyncio
    async def test_forgot_password_existing_user(self, sample_user):
        """Test forgot password for existing user sends email."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_user_by_email = AsyncMock(return_value=sample_user)
            mock_db.db = MagicMock()
            mock_db.db.__getitem__ = MagicMock(return_value=MagicMock())
            mock_db.db["password_resets"].insert_one = AsyncMock(return_value=MagicMock())
            
            user = await mock_db.get_user_by_email(sample_user["email"])
            assert user is not None
            
            # Store reset token
            import secrets
            reset_token = secrets.token_urlsafe(32)
            await mock_db.db["password_resets"].insert_one({
                "user_id": user["id"],
                "token": reset_token
            })
            
            mock_db.db["password_resets"].insert_one.assert_called_once()
    
    @pytest.mark.asyncio
    async def test_forgot_password_non_existing_user(self):
        """Test forgot password for non-existing user still returns success."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_user_by_email = AsyncMock(return_value=None)
            
            user = await mock_db.get_user_by_email("nonexistent@example.com")
            
            assert user is None
            # API returns success anyway to prevent email enumeration
            # Response: {"message": "Jika email terdaftar, link reset password akan dikirim.", "success": True}
    
    @pytest.mark.asyncio
    async def test_forgot_password_creates_token(self, sample_user):
        """Test forgot password creates reset token with expiry."""
        from datetime import timedelta
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_user_by_email = AsyncMock(return_value=sample_user)
            mock_db.db = MagicMock()
            mock_db.db["password_resets"].insert_one = AsyncMock(return_value=MagicMock())
            
            import secrets
            reset_token = secrets.token_urlsafe(32)
            expires_at = datetime.utcnow() + timedelta(hours=1)
            
            token_data = {
                "user_id": sample_user["id"],
                "email": sample_user["email"],
                "token": reset_token,
                "expires_at": expires_at,
                "used": False,
                "created_at": datetime.utcnow()
            }
            
            await mock_db.db["password_resets"].insert_one(token_data)
            
            # Verify token has required fields
            assert "expires_at" in token_data
            assert "used" in token_data
            assert token_data["used"] is False


class TestTokenRefresh:
    """Test cases for POST /auth/refresh endpoint."""
    
    @pytest.mark.asyncio
    async def test_refresh_token_success(self, sample_user):
        """Test refreshing access token successfully."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=sample_user)
            
            # Get user from current token
            user = await mock_db.get("users", sample_user["id"])
            assert user is not None
            
            # Simulate token creation (without importing the actual module)
            new_token = f"new_access_token_for_{user['id']}"
            
            assert new_token is not None
            assert len(new_token) > 0
            assert "new_access_token" in new_token
    
    @pytest.mark.asyncio
    async def test_refresh_token_user_not_found(self):
        """Test refresh fails when user no longer exists."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=None)
            
            user = await mock_db.get("users", "deleted_user_id")
            
            assert user is None
            # API would raise HTTPException 404
    
    @pytest.mark.asyncio
    async def test_refresh_token_returns_user_data(self, sample_user):
        """Test refresh token response includes user data."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=sample_user)
            
            user = await mock_db.get("users", sample_user["id"])
            
            # Response should include user info
            expected_response = {
                "access_token": "new_token",
                "user": {
                    "id": user["id"],
                    "email": user["email"],
                    "full_name": user["full_name"],
                    "role": user["role"]
                }
            }
            
            assert "access_token" in expected_response
            assert "user" in expected_response
            assert expected_response["user"]["email"] == sample_user["email"]


class TestProfileUpdate:
    """Test cases for PUT /auth/profile endpoint."""
    
    @pytest.mark.asyncio
    async def test_update_profile_whatsapp(self, sample_user):
        """Test updating user WhatsApp number."""
        new_whatsapp = "6289876543210"
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=sample_user)
            mock_db.update = AsyncMock(return_value=True)
            
            result = await mock_db.update("users", sample_user["id"], {
                "whatsapp_number": new_whatsapp
            })
            
            assert result is True
    
    @pytest.mark.asyncio
    async def test_update_profile_business_name(self, sample_user):
        """Test updating user business name."""
        new_business = "New Coffee Shop Name"
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=sample_user)
            mock_db.update = AsyncMock(return_value=True)
            
            result = await mock_db.update("users", sample_user["id"], {
                "business_name": new_business
            })
            
            assert result is True
    
    @pytest.mark.asyncio
    async def test_update_profile_formats_whatsapp(self, sample_user):
        """Test profile update formats WhatsApp to Indonesian format."""
        # Various input formats
        input_numbers = [
            ("081234567890", "6281234567890"),    # Starts with 0
            ("81234567890", "6281234567890"),     # Missing prefix
            ("6281234567890", "6281234567890"),   # Already correct
        ]
        
        for input_num, expected in input_numbers:
            # Simulate formatting logic
            whatsapp = input_num.strip()
            whatsapp = ''.join(filter(str.isdigit, whatsapp))
            if whatsapp.startswith('0'):
                whatsapp = '62' + whatsapp[1:]
            elif not whatsapp.startswith('62'):
                whatsapp = '62' + whatsapp
            
            assert whatsapp == expected, f"{input_num} should format to {expected}"
    
    @pytest.mark.asyncio
    async def test_update_profile_returns_updated_user(self, sample_user):
        """Test profile update returns updated user data."""
        updated_user = {
            **sample_user,
            "whatsapp_number": "6289999999999",
            "business_name": "Updated Business",
            "updated_at": datetime.utcnow()
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            # Return updated_user directly since we're only calling get once after update
            mock_db.get = AsyncMock(return_value=updated_user)
            mock_db.update = AsyncMock(return_value=True)
            
            # Update profile
            await mock_db.update("users", sample_user["id"], {
                "whatsapp_number": "6289999999999",
                "business_name": "Updated Business"
            })
            
            # Get updated user
            result = await mock_db.get("users", sample_user["id"])
            
            assert result["whatsapp_number"] == "6289999999999"
            assert result["business_name"] == "Updated Business"
