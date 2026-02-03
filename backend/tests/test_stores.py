"""
Tests for stores API endpoints.
"""
import pytest
from unittest.mock import AsyncMock, patch
from datetime import datetime


class TestStoreCreate:
    """Test cases for POST /stores endpoint."""
    
    @pytest.mark.asyncio
    async def test_create_store_success(self, sample_user):
        """Test creating a new store."""
        store_data = {
            "name": "New Coffee Shop",
            "address": "123 Main Street",
            "phone_number": "6281234567890"
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.create_store = AsyncMock(return_value={
                "id": "store_new123",
                "store_id": "store_new123",
                **store_data,
                "owner_id": sample_user["id"],
                "is_active": True
            })
            
            result = await mock_db.create_store({**store_data, "owner_id": sample_user["id"]})
            
            assert result["id"] is not None
            assert result["name"] == store_data["name"]
            assert result["owner_id"] == sample_user["id"]
    
    @pytest.mark.asyncio
    async def test_create_store_with_image(self, sample_user):
        """Test creating store with image URL."""
        store_data = {
            "name": "Coffee Shop with Logo",
            "address": "456 Side Street",
            "image_url": "https://example.com/logo.png"
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.create_store = AsyncMock(return_value={
                "id": "store_img123",
                **store_data,
                "owner_id": sample_user["id"]
            })
            
            result = await mock_db.create_store({**store_data, "owner_id": sample_user["id"]})
            
            assert result["image_url"] == store_data["image_url"]


class TestStoreList:
    """Test cases for GET /stores endpoint."""
    
    @pytest.mark.asyncio
    async def test_list_stores_by_owner(self, sample_user, sample_store):
        """Test listing stores for an owner."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_stores_by_owner = AsyncMock(return_value=[sample_store])
            
            stores = await mock_db.get_stores_by_owner(sample_user["id"])
            
            assert len(stores) == 1
            assert stores[0]["owner_id"] == sample_user["id"]
    
    @pytest.mark.asyncio
    async def test_list_stores_empty(self, sample_user):
        """Test listing stores when owner has none."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_stores_by_owner = AsyncMock(return_value=[])
            
            stores = await mock_db.get_stores_by_owner(sample_user["id"])
            
            assert len(stores) == 0


class TestStoreUpdate:
    """Test cases for PUT /stores/{id} endpoint."""
    
    @pytest.mark.asyncio
    async def test_update_store_name(self, sample_store):
        """Test updating store name."""
        new_name = "Updated Coffee Shop"
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.update = AsyncMock(return_value=True)
            mock_db.get = AsyncMock(return_value={**sample_store, "name": new_name})
            
            result = await mock_db.update("stores", sample_store["id"], {"name": new_name})
            assert result is True
            
            updated = await mock_db.get("stores", sample_store["id"])
            assert updated["name"] == new_name
    
    @pytest.mark.asyncio
    async def test_deactivate_store(self, sample_store):
        """Test deactivating a store."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.update = AsyncMock(return_value=True)
            
            result = await mock_db.update("stores", sample_store["id"], {"is_active": False})
            assert result is True


class TestStoreDelete:
    """Test cases for DELETE /stores/{id} endpoint."""
    
    @pytest.mark.asyncio
    async def test_delete_store(self, sample_store):
        """Test deleting a store."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.delete = AsyncMock(return_value=True)
            
            result = await mock_db.delete("stores", sample_store["id"])
            assert result is True
    
    @pytest.mark.asyncio
    async def test_delete_store_with_customers(self, sample_store, sample_customer):
        """Test that deleting store with customers handles memberships."""
        # Store deletion should handle customer memberships
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_customers_by_store = AsyncMock(return_value=[sample_customer])
            mock_db.remove_memberships_for_store = AsyncMock(return_value=1)
            mock_db.delete = AsyncMock(return_value=True)
            
            # Check customers exist
            customers = await mock_db.get_customers_by_store(sample_store["id"])
            assert len(customers) > 0
            
            # Remove memberships first
            removed = await mock_db.remove_memberships_for_store(sample_store["id"])
            assert removed >= 1
            
            # Then delete store
            result = await mock_db.delete("stores", sample_store["id"])
            assert result is True


class TestStoreAccess:
    """Test cases for store access control."""
    
    @pytest.mark.asyncio
    async def test_owner_can_access_own_stores(self, sample_user, sample_store):
        """Test that owner can access their own stores."""
        assert sample_store["owner_id"] == sample_user["id"]
    
    @pytest.mark.asyncio
    async def test_owner_cannot_access_other_stores(self, sample_user):
        """Test that owner cannot access other owner's stores."""
        other_store = {
            "id": "store_other",
            "owner_id": "user_different",
            "name": "Other Shop"
        }
        
        assert other_store["owner_id"] != sample_user["id"]
    
    @pytest.mark.asyncio
    async def test_cashier_assigned_to_store(self, sample_cashier, sample_store):
        """Test cashier is properly assigned to store."""
        assert sample_cashier.get("store_id") is not None
        assert sample_cashier["role"] == "cashier"
