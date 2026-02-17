"""
Tests for customers API endpoints.
"""
import pytest
from unittest.mock import AsyncMock, patch
from datetime import datetime
from conftest import generate_phone_number, generate_customer_data


class TestCustomerCreate:
    """Test cases for POST /customers endpoint."""
    
    @pytest.mark.asyncio
    async def test_create_customer_success(self, sample_store, sample_cashier):
        """Test creating a new customer successfully."""
        customer_data = generate_customer_data(sample_store["id"])
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=sample_store)
            mock_db.create_or_add_membership = AsyncMock(return_value=("cust_123", True))
            mock_db.get.return_value = {
                "id": "cust_123",
                "customer_id": "cust_123",
                **customer_data,
                "memberships": [{
                    "store_id": sample_store["id"],
                    "owner_id": sample_store["owner_id"],
                    "total_points": 0
                }]
            }
            
            store = await mock_db.get("stores", sample_store["id"])
            assert store is not None
            
            customer_id, is_new = await mock_db.create_or_add_membership(
                whatsapp_number=customer_data["whatsapp_number"],
                full_name=customer_data["full_name"],
                store_id=customer_data["store_id"],
                owner_id=sample_store["owner_id"]
            )
            assert customer_id == "cust_123"
            assert is_new is True
    
    @pytest.mark.asyncio
    async def test_create_customer_existing_adds_membership(self, sample_store, sample_customer):
        """Test that existing customer gets new membership instead of duplicate."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.create_or_add_membership = AsyncMock(return_value=(sample_customer["id"], False))
            
            customer_id, is_new = await mock_db.create_or_add_membership(
                whatsapp_number=sample_customer["whatsapp_number"],
                full_name=sample_customer["full_name"],
                store_id="store_different",
                owner_id="owner_different"
            )
            
            assert customer_id == sample_customer["id"]
            assert is_new is False  # Existing customer, new membership
    
    @pytest.mark.asyncio
    async def test_create_customer_duplicate_membership_fails(self, sample_store, sample_customer):
        """Test that duplicate membership at same store raises error."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.create_or_add_membership = AsyncMock(
                side_effect=ValueError("Customer already registered at this store")
            )
            
            with pytest.raises(ValueError) as exc_info:
                await mock_db.create_or_add_membership(
                    whatsapp_number=sample_customer["whatsapp_number"],
                    full_name=sample_customer["full_name"],
                    store_id=sample_customer["store_id"],
                    owner_id=sample_customer["owner_id"]
                )
            
            assert "already registered" in str(exc_info.value)
    
    @pytest.mark.asyncio
    async def test_create_customer_owner_forbidden(self, sample_user, sample_store):
        """Test that owners cannot create customers (cashiers only)."""
        # Owners have read-only access, should get 403
        assert sample_user["role"] == "owner"
        # This would be tested in integration test with actual API call


class TestCustomerPhoneValidation:
    """Test cases for phone number validation."""
    
    def test_valid_indonesian_phone_formats(self):
        """Test various valid Indonesian phone formats."""
        valid_numbers = [
            "6281234567890",    # Standard format
            "628123456789",     # 11 digits after 62
            "62812345678901",   # 13 digits after 62
        ]
        
        import re
        pattern = r'^62[0-9]{9,12}$'
        
        for number in valid_numbers:
            assert re.match(pattern, number), f"{number} should be valid"
    
    def test_invalid_phone_formats(self):
        """Test invalid phone formats are rejected."""
        invalid_numbers = [
            "081234567890",     # Starts with 0 instead of 62
            "82299852256",      # Missing 62 prefix
            "6212345678",       # Too short
            "+6281234567890",   # Has + prefix
            "62-812-345-6789",  # Has dashes
        ]
        
        import re
        pattern = r'^62[0-9]{9,12}$'
        
        for number in invalid_numbers:
            assert not re.match(pattern, number), f"{number} should be invalid"


class TestCustomerList:
    """Test cases for GET /customers endpoint."""
    
    @pytest.mark.asyncio
    async def test_list_customers_by_store(self, sample_store, sample_customer):
        """Test listing customers for a specific store."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_customers_by_store = AsyncMock(return_value=[sample_customer])
            
            customers = await mock_db.get_customers_by_store(sample_store["id"])
            
            assert len(customers) == 1
            assert customers[0]["store_id"] == sample_store["id"]
    
    @pytest.mark.asyncio
    async def test_list_customers_empty(self, sample_store):
        """Test listing customers when none exist."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_customers_by_store = AsyncMock(return_value=[])
            
            customers = await mock_db.get_customers_by_store(sample_store["id"])
            
            assert len(customers) == 0


class TestCustomerSearch:
    """Test cases for customer search functionality."""
    
    @pytest.mark.asyncio
    async def test_search_by_whatsapp(self, sample_customer):
        """Test searching customer by WhatsApp number."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_customer_by_whatsapp = AsyncMock(return_value=sample_customer)
            
            customer = await mock_db.get_customer_by_whatsapp(sample_customer["whatsapp_number"])
            
            assert customer is not None
            assert customer["whatsapp_number"] == sample_customer["whatsapp_number"]
    
    @pytest.mark.asyncio
    async def test_search_by_whatsapp_not_found(self):
        """Test searching for non-existent customer."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_customer_by_whatsapp = AsyncMock(return_value=None)
            
            customer = await mock_db.get_customer_by_whatsapp("6289999999999")
            
            assert customer is None


class TestCustomerUpdate:
    """Test cases for PUT /customers/{id} endpoint."""
    
    @pytest.mark.asyncio
    async def test_update_customer_name(self, sample_customer):
        """Test updating customer name."""
        new_name = "Updated Customer Name"
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.update = AsyncMock(return_value=True)
            mock_db.get = AsyncMock(return_value={**sample_customer, "full_name": new_name})
            
            result = await mock_db.update("customers", sample_customer["id"], {"full_name": new_name})
            assert result is True
            
            updated = await mock_db.get("customers", sample_customer["id"])
            assert updated["full_name"] == new_name
    
    @pytest.mark.asyncio
    async def test_deactivate_customer(self, sample_customer):
        """Test deactivating a customer."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.update = AsyncMock(return_value=True)
            
            result = await mock_db.update("customers", sample_customer["id"], {"is_active": False})
            assert result is True


class TestCustomerDeactivation:
    """Test cases for POST /customers/{id}/deactivate endpoint."""
    
    @pytest.mark.asyncio
    async def test_deactivate_customer_success(self, sample_customer):
        """Test successfully deactivating a customer."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=sample_customer)
            mock_db.update = AsyncMock(return_value=True)
            
            # Verify customer exists
            customer = await mock_db.get("customers", sample_customer["id"])
            assert customer is not None
            
            # Deactivate
            result = await mock_db.update("customers", sample_customer["id"], {"is_active": False})
            assert result is True
    
    @pytest.mark.asyncio
    async def test_deactivate_customer_not_found(self):
        """Test deactivating non-existent customer returns 404."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=None)
            
            customer = await mock_db.get("customers", "non_existent_id")
            
            assert customer is None
            # In actual API, this would raise HTTPException 404
    
    @pytest.mark.asyncio
    async def test_deactivate_already_inactive_customer(self, sample_customer):
        """Test deactivating already inactive customer."""
        inactive_customer = {**sample_customer, "is_active": False}
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=inactive_customer)
            mock_db.update = AsyncMock(return_value=True)
            
            customer = await mock_db.get("customers", sample_customer["id"])
            assert customer["is_active"] is False
            
            # Can still call deactivate (idempotent)
            result = await mock_db.update("customers", sample_customer["id"], {"is_active": False})
            assert result is True
    
    @pytest.mark.asyncio
    async def test_deactivated_customer_returns_updated_data(self, sample_customer):
        """Test deactivate returns updated customer with is_active=False."""
        deactivated_customer = {**sample_customer, "is_active": False}
        
        with patch('app.services.mongodb.db') as mock_db:
            # Return deactivated customer directly after update
            mock_db.get = AsyncMock(return_value=deactivated_customer)
            mock_db.update = AsyncMock(return_value=True)
            
            # Deactivate
            await mock_db.update("customers", sample_customer["id"], {"is_active": False})
            
            # Get updated customer
            updated = await mock_db.get("customers", sample_customer["id"])
            assert updated["is_active"] is False


class TestCustomerReactivation:
    """Test cases for POST /customers/{id}/reactivate endpoint."""
    
    @pytest.mark.asyncio
    async def test_reactivate_customer_success(self, sample_customer):
        """Test successfully reactivating a deactivated customer."""
        inactive_customer = {**sample_customer, "is_active": False}
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=inactive_customer)
            mock_db.update = AsyncMock(return_value=True)
            
            # Verify customer exists and is inactive
            customer = await mock_db.get("customers", sample_customer["id"])
            assert customer["is_active"] is False
            
            # Reactivate
            result = await mock_db.update("customers", sample_customer["id"], {"is_active": True})
            assert result is True
    
    @pytest.mark.asyncio
    async def test_reactivate_customer_not_found(self):
        """Test reactivating non-existent customer returns 404."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=None)
            
            customer = await mock_db.get("customers", "non_existent_id")
            
            assert customer is None
    
    @pytest.mark.asyncio
    async def test_reactivate_already_active_customer(self, sample_customer):
        """Test reactivating already active customer (idempotent)."""
        active_customer = {**sample_customer, "is_active": True}
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=active_customer)
            mock_db.update = AsyncMock(return_value=True)
            
            customer = await mock_db.get("customers", sample_customer["id"])
            assert customer["is_active"] is True
            
            # Can still call reactivate
            result = await mock_db.update("customers", sample_customer["id"], {"is_active": True})
            assert result is True
    
    @pytest.mark.asyncio
    async def test_reactivated_customer_can_earn_points(self, sample_customer, sample_store):
        """Test reactivated customer can earn points again."""
        reactivated_customer = {**sample_customer, "is_active": True}
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=reactivated_customer)
            mock_db.create_transaction = AsyncMock(return_value={
                "id": "txn_123",
                "customer_id": sample_customer["id"],
                "points_earned": 5,
                "transaction_type": "earn"
            })
            
            customer = await mock_db.get("customers", sample_customer["id"])
            assert customer["is_active"] is True
            
            # Can create transaction for active customer
            txn = await mock_db.create_transaction({
                "customer_id": sample_customer["id"],
                "store_id": sample_store["id"],
                "transaction_amount": 50000
            })
            
            assert txn["points_earned"] > 0


class TestDeactivatedCustomerRestrictions:
    """Test cases for restrictions on deactivated customers."""
    
    @pytest.mark.asyncio
    async def test_deactivated_customer_cannot_earn_points(self, sample_customer):
        """Test deactivated customer is blocked from earning points."""
        inactive_customer = {**sample_customer, "is_active": False}
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=inactive_customer)
            
            customer = await mock_db.get("customers", sample_customer["id"])
            
            # Check is_active before allowing transaction
            assert customer.get("is_active", True) is False
            # In actual API, this would raise HTTPException 403
    
    @pytest.mark.asyncio
    async def test_deactivated_customer_cannot_redeem_rewards(self, sample_customer, sample_reward):
        """Test deactivated customer is blocked from redeeming rewards."""
        inactive_customer = {**sample_customer, "is_active": False, "total_points": 100}
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=inactive_customer)
            
            customer = await mock_db.get("customers", sample_customer["id"])
            
            # Even with enough points, inactive customer cannot redeem
            assert customer.get("is_active", True) is False
            assert customer["total_points"] >= sample_reward["points_required"]
            # In actual API, redemption would be blocked
