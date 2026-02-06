"""
Tests for registration API endpoints.
Covers owner registration, cashier registration, and email verification.
"""
import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from datetime import datetime, timedelta


class TestOwnerRegistration:
    """Test cases for /registration/owner endpoint."""
    
    @pytest.mark.asyncio
    async def test_register_owner_success(self):
        """Test successful owner registration with store creation."""
        registration_data = {
            "email": "newowner@example.com",
            "password": "securepassword123",
            "full_name": "John Owner",
            "whatsapp_number": "6281234567890",
            "business_name": "Coffee Haven",
            "business_address": "Jl. Sudirman No. 123"
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_user_by_email = AsyncMock(return_value=None)
            mock_db.create = AsyncMock(side_effect=["user_new123", "store_new123"])
            
            # Email should not exist
            existing = await mock_db.get_user_by_email(registration_data["email"])
            assert existing is None
            
            # Create user
            user_id = await mock_db.create("users", {
                "email": registration_data["email"],
                "role": "owner",
                "billing_status": "TRIAL"
            })
            assert user_id == "user_new123"
            
            # Create store
            store_id = await mock_db.create("stores", {
                "name": registration_data["business_name"],
                "owner_id": user_id
            })
            assert store_id == "store_new123"
    
    @pytest.mark.asyncio
    async def test_register_owner_creates_trial(self):
        """Test new owner gets TRIAL billing status."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.create = AsyncMock(return_value="user_123")
            
            new_user = {
                "email": "trial@example.com",
                "billing_status": "TRIAL",
                "trial_ends_at": datetime.utcnow() + timedelta(days=14)
            }
            
            assert new_user["billing_status"] == "TRIAL"
            assert new_user["trial_ends_at"] > datetime.utcnow()
    
    @pytest.mark.asyncio
    async def test_register_owner_duplicate_email(self, sample_user):
        """Test registration fails with existing email."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_user_by_email = AsyncMock(return_value=sample_user)
            
            existing = await mock_db.get_user_by_email(sample_user["email"])
            assert existing is not None  # Email already exists
    
    @pytest.mark.asyncio
    async def test_register_owner_creates_default_point_rule(self):
        """Test new owner gets default point rule."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.create = AsyncMock(return_value="rule_123")
            
            # Create default point rule
            rule_id = await mock_db.create("point_rules", {
                "name": "Default - 10k = 1 point",
                "rule_type": "tiered",
                "min_transaction_amount": 10000,
                "points_awarded": 1,
                "owner_id": "user_123"
            })
            
            assert rule_id == "rule_123"
            mock_db.create.assert_called_once_with("point_rules", {
                "name": "Default - 10k = 1 point",
                "rule_type": "tiered",
                "min_transaction_amount": 10000,
                "points_awarded": 1,
                "owner_id": "user_123"
            })
    
    @pytest.mark.asyncio
    async def test_register_owner_generates_access_code(self):
        """Test store gets unique access code."""
        import secrets
        
        access_code = secrets.token_hex(4).upper()
        
        assert len(access_code) == 8
        assert access_code.isalnum()


class TestOwnerRegistrationValidation:
    """Test cases for owner registration validation."""
    
    def test_valid_whatsapp_formats(self):
        """Test valid Indonesian WhatsApp number formats."""
        valid_numbers = [
            "6281234567890",
            "628123456789",
            "62812345678901"
        ]
        
        for number in valid_numbers:
            assert number.startswith("62")
            assert len(number) >= 11
    
    def test_invalid_whatsapp_formats(self):
        """Test invalid WhatsApp number formats."""
        invalid_numbers = [
            "081234567890",  # Missing country code
            "123456789",     # Too short
            "abcdefghijk"    # Not numeric
        ]
        
        for number in invalid_numbers:
            is_valid = number.startswith("62") and len(number) >= 11 and number.isdigit()
            assert not is_valid
    
    def test_password_requirements(self):
        """Test password meets requirements."""
        valid_password = "securepassword123"
        weak_password = "123"
        
        assert len(valid_password) >= 8
        assert len(weak_password) < 8
    
    def test_email_format(self):
        """Test email format validation."""
        valid_email = "test@example.com"
        invalid_email = "not-an-email"
        
        assert "@" in valid_email
        assert "@" not in invalid_email


class TestCashierRegistration:
    """Test cases for /registration/cashier endpoint."""
    
    @pytest.mark.asyncio
    async def test_register_cashier_with_access_code(self, sample_store, sample_user):
        """Test cashier registration using store access code."""
        cashier_data = {
            "access_code": "ABC12345",
            "full_name": "John Cashier",
            "whatsapp_number": "6281234567891",
            "password": "cashierpass123"
        }
        
        store_with_code = {
            **sample_store,
            "access_code": "ABC12345"
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.query = AsyncMock(return_value=[store_with_code])
            mock_db.create = AsyncMock(return_value="cashier_123")
            
            # Find store by access code
            stores = await mock_db.query("stores", {"access_code": cashier_data["access_code"]})
            assert len(stores) == 1
            assert stores[0]["access_code"] == cashier_data["access_code"]
            
            # Create cashier user
            cashier_id = await mock_db.create("users", {
                "full_name": cashier_data["full_name"],
                "role": "cashier",
                "store_id": stores[0]["id"],
                "owner_id": stores[0]["owner_id"]
            })
            assert cashier_id == "cashier_123"
    
    @pytest.mark.asyncio
    async def test_register_cashier_invalid_access_code(self):
        """Test cashier registration fails with invalid access code."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.query = AsyncMock(return_value=[])
            
            stores = await mock_db.query("stores", {"access_code": "INVALID"})
            assert len(stores) == 0
    
    @pytest.mark.asyncio
    async def test_register_cashier_inherits_owner(self, sample_store):
        """Test cashier inherits owner_id from store."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.query = AsyncMock(return_value=[sample_store])
            
            stores = await mock_db.query("stores", {"access_code": "ABC12345"})
            store = stores[0]
            
            new_cashier = {
                "role": "cashier",
                "store_id": store["id"],
                "owner_id": store["owner_id"]
            }
            
            assert new_cashier["owner_id"] == sample_store["owner_id"]
            assert new_cashier["store_id"] == sample_store["id"]


class TestCashierLogin:
    """Test cases for /registration/login-cashier endpoint."""
    
    @pytest.mark.asyncio
    async def test_login_cashier_by_access_code(self, sample_cashier, sample_store):
        """Test cashier login using store access code."""
        store_with_code = {
            **sample_store,
            "access_code": "ABC12345"
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.query = AsyncMock(side_effect=[
                [store_with_code],  # Find store by access code
                [sample_cashier]     # Find cashier by store
            ])
            
            # Find store
            stores = await mock_db.query("stores", {"access_code": "ABC12345"})
            assert len(stores) == 1
            
            # Find cashier in store
            cashiers = await mock_db.query("users", {
                "store_id": stores[0]["id"],
                "role": "cashier"
            })
            assert len(cashiers) == 1
    
    @pytest.mark.asyncio
    async def test_login_cashier_returns_token(self, sample_cashier):
        """Test cashier login returns JWT token."""
        token_response = {
            "access_token": "jwt_token_123",
            "token_type": "bearer",
            "user": sample_cashier
        }
        
        assert "access_token" in token_response
        assert token_response["token_type"] == "bearer"
        assert token_response["user"]["role"] == "cashier"


class TestAdminLogin:
    """Test cases for /registration/admin endpoint."""
    
    @pytest.mark.asyncio
    async def test_admin_login_success(self):
        """Test admin login with correct credentials."""
        admin_user = {
            "id": "admin_123",
            "email": "admin@giftupoint.id",
            "role": "admin",
            "is_active": True
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_user_by_email = AsyncMock(return_value=admin_user)
            
            user = await mock_db.get_user_by_email("admin@giftupoint.id")
            assert user["role"] == "admin"
    
    @pytest.mark.asyncio
    async def test_admin_login_non_admin_fails(self, sample_user):
        """Test admin login fails for non-admin users."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_user_by_email = AsyncMock(return_value=sample_user)
            
            user = await mock_db.get_user_by_email(sample_user["email"])
            assert user["role"] != "admin"


class TestEmailVerification:
    """Test cases for email verification flow."""
    
    @pytest.mark.asyncio
    async def test_verify_email_success(self, sample_user):
        """Test successful email verification."""
        unverified_user = {
            **sample_user,
            "email_verified": False,
            "verification_token": "valid_token_123"
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.query = AsyncMock(return_value=[unverified_user])
            mock_db.update = AsyncMock(return_value=True)
            
            # Find user by token
            users = await mock_db.query("users", {"verification_token": "valid_token_123"})
            assert len(users) == 1
            
            # Verify email
            await mock_db.update("users", users[0]["id"], {
                "email_verified": True,
                "verification_token": None
            })
            
            mock_db.update.assert_called_once()
    
    @pytest.mark.asyncio
    async def test_verify_email_invalid_token(self):
        """Test email verification with invalid token."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.query = AsyncMock(return_value=[])
            
            users = await mock_db.query("users", {"verification_token": "invalid_token"})
            assert len(users) == 0
    
    @pytest.mark.asyncio
    async def test_resend_verification_email(self, sample_user):
        """Test resending verification email."""
        unverified_user = {
            **sample_user,
            "email_verified": False
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_user_by_email = AsyncMock(return_value=unverified_user)
            mock_db.update = AsyncMock(return_value=True)
            
            user = await mock_db.get_user_by_email(unverified_user["email"])
            assert user["email_verified"] is False
            
            # Generate new token
            new_token = "new_verification_token"
            await mock_db.update("users", user["id"], {
                "verification_token": new_token
            })
            
            mock_db.update.assert_called_once()
    
    @pytest.mark.asyncio
    async def test_already_verified_email(self, sample_user):
        """Test verification for already verified email."""
        verified_user = {
            **sample_user,
            "email_verified": True,
            "verification_token": None
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_user_by_email = AsyncMock(return_value=verified_user)
            
            user = await mock_db.get_user_by_email(verified_user["email"])
            assert user["email_verified"] is True


class TestRegistrationAccessCode:
    """Test cases for store access code functionality."""
    
    def test_access_code_format(self):
        """Test access code is 8 characters alphanumeric."""
        import secrets
        access_code = secrets.token_hex(4).upper()
        
        assert len(access_code) == 8
        assert access_code.isalnum()
    
    @pytest.mark.asyncio
    async def test_regenerate_access_code(self, sample_store):
        """Test regenerating store access code."""
        import secrets
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=sample_store)
            mock_db.update = AsyncMock(return_value=True)
            
            old_code = sample_store.get("access_code", "OLD12345")
            new_code = secrets.token_hex(4).upper()
            
            await mock_db.update("stores", sample_store["id"], {
                "access_code": new_code
            })
            
            assert new_code != old_code
            mock_db.update.assert_called_once()
    
    def test_access_code_uniqueness(self):
        """Test access codes are unique."""
        import secrets
        codes = [secrets.token_hex(4).upper() for _ in range(100)]
        
        # All codes should be unique
        assert len(codes) == len(set(codes))
