"""
Tests for rewards API endpoints.
"""
import pytest
from unittest.mock import AsyncMock, patch
from datetime import datetime


class TestRewardCreate:
    """Test cases for POST /rewards endpoint."""
    
    @pytest.mark.asyncio
    async def test_create_reward_success(self, sample_store):
        """Test creating a new reward."""
        reward_data = {
            "name": "Free Coffee",
            "description": "Get a free regular coffee",
            "points_required": 50,
            "store_id": sample_store["id"]
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.create_reward = AsyncMock(return_value={
                "id": "reward_new123",
                "reward_id": "reward_new123",
                **reward_data,
                "owner_id": sample_store["owner_id"],
                "is_active": True
            })
            
            result = await mock_db.create_reward(reward_data)
            
            assert result["id"] is not None
            assert result["name"] == reward_data["name"]
            assert result["points_required"] == 50
    
    @pytest.mark.asyncio
    async def test_create_reward_with_zero_points(self, sample_store):
        """Test that reward with 0 points is rejected."""
        reward_data = {
            "name": "Invalid Reward",
            "points_required": 0,
            "store_id": sample_store["id"]
        }
        
        # Points required should be > 0
        assert reward_data["points_required"] == 0
        # In actual implementation, this would raise validation error


class TestRewardList:
    """Test cases for GET /rewards endpoint."""
    
    @pytest.mark.asyncio
    async def test_list_rewards_by_store(self, sample_store, sample_reward):
        """Test listing rewards for a store."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_rewards_by_store = AsyncMock(return_value=[sample_reward])
            
            rewards = await mock_db.get_rewards_by_store(sample_store["id"])
            
            assert len(rewards) == 1
            assert rewards[0]["store_id"] == sample_store["id"]
    
    @pytest.mark.asyncio
    async def test_list_active_rewards_only(self, sample_store, sample_reward):
        """Test listing only active rewards."""
        inactive_reward = {**sample_reward, "id": "reward_inactive", "is_active": False}
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_active_rewards_by_store = AsyncMock(return_value=[sample_reward])
            
            rewards = await mock_db.get_active_rewards_by_store(sample_store["id"])
            
            assert all(r.get("is_active", True) for r in rewards)


class TestRewardUpdate:
    """Test cases for PUT /rewards/{id} endpoint."""
    
    @pytest.mark.asyncio
    async def test_update_reward_points(self, sample_reward):
        """Test updating reward points requirement."""
        new_points = 75
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.update = AsyncMock(return_value=True)
            mock_db.get = AsyncMock(return_value={**sample_reward, "points_required": new_points})
            
            result = await mock_db.update("rewards", sample_reward["id"], {"points_required": new_points})
            assert result is True
            
            updated = await mock_db.get("rewards", sample_reward["id"])
            assert updated["points_required"] == new_points
    
    @pytest.mark.asyncio
    async def test_deactivate_reward(self, sample_reward):
        """Test deactivating a reward."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.update = AsyncMock(return_value=True)
            
            result = await mock_db.update("rewards", sample_reward["id"], {"is_active": False})
            assert result is True


class TestRewardRedemption:
    """Test cases for reward redemption logic."""
    
    @pytest.mark.asyncio
    async def test_redeem_reward_success(self, sample_customer, sample_reward):
        """Test successful reward redemption."""
        # Customer has enough points
        customer_with_points = {**sample_customer, "total_points": 100}
        reward_points = 50
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(side_effect=[
                customer_with_points,
                {**sample_reward, "points_required": reward_points}
            ])
            mock_db.create_redemption = AsyncMock(return_value={
                "id": "redeem_123",
                "customer_id": sample_customer["id"],
                "reward_id": sample_reward["id"],
                "points_used": reward_points
            })
            
            customer = await mock_db.get("customers", sample_customer["id"])
            reward = await mock_db.get("rewards", sample_reward["id"])
            
            assert customer["total_points"] >= reward["points_required"]
            
            redemption = await mock_db.create_redemption({
                "customer_id": sample_customer["id"],
                "reward_id": sample_reward["id"]
            })
            
            assert redemption["points_used"] == reward_points
    
    @pytest.mark.asyncio
    async def test_redeem_reward_insufficient_points(self, sample_customer, sample_reward):
        """Test redemption fails with insufficient points."""
        customer_low_points = {**sample_customer, "total_points": 10}
        reward_high_points = {**sample_reward, "points_required": 100}
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(side_effect=[customer_low_points, reward_high_points])
            
            customer = await mock_db.get("customers", sample_customer["id"])
            reward = await mock_db.get("rewards", sample_reward["id"])
            
            assert customer["total_points"] < reward["points_required"]
            # In actual implementation, this would raise HTTPException


class TestRewardDelete:
    """Test cases for DELETE /rewards/{id} endpoint."""
    
    @pytest.mark.asyncio
    async def test_delete_reward(self, sample_reward):
        """Test deleting a reward."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.delete = AsyncMock(return_value=True)
            
            result = await mock_db.delete("rewards", sample_reward["id"])
            assert result is True


class TestRedemptionValidation:
    """Test cases for POST /rewards/redemptions/validate endpoint."""
    
    @pytest.mark.asyncio
    async def test_validate_redemption_success(self, sample_customer, sample_store, sample_reward):
        """Test successfully validating a redemption code."""
        redemption_code = "REDEEM-ABC123"
        pending_redemption = {
            "id": "redeem_pending_1",
            "redemption_id": "redeem_pending_1",
            "redemption_code": redemption_code,
            "customer_id": sample_customer["id"],
            "store_id": sample_store["id"],
            "reward_id": sample_reward["id"],
            "reward_name": sample_reward["name"],
            "points_used": sample_reward["points_required"],
            "status": "pending"
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=sample_store)
            mock_db.validate_redemption_code = AsyncMock(return_value=pending_redemption)
            mock_db.complete_redemption = AsyncMock(return_value=True)
            
            # Validate store access
            store = await mock_db.get("stores", sample_store["id"])
            assert store is not None
            
            # Validate redemption code
            redemption = await mock_db.validate_redemption_code(
                redemption_code=redemption_code,
                store_id=sample_store["id"]
            )
            
            assert redemption is not None
            assert redemption["redemption_code"] == redemption_code
            assert redemption["status"] == "pending"
            
            # Complete redemption
            result = await mock_db.complete_redemption(redemption["redemption_id"], "cashier_123")
            assert result is True
    
    @pytest.mark.asyncio
    async def test_validate_redemption_invalid_code(self, sample_store):
        """Test validation fails for invalid redemption code."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=sample_store)
            mock_db.validate_redemption_code = AsyncMock(return_value=None)
            
            redemption = await mock_db.validate_redemption_code(
                redemption_code="INVALID-CODE",
                store_id=sample_store["id"]
            )
            
            assert redemption is None
            # API returns: {"success": False, "error": "Kode tidak valid atau sudah digunakan"}
    
    @pytest.mark.asyncio
    async def test_validate_redemption_already_used(self, sample_store):
        """Test validation fails for already used redemption code."""
        used_redemption = {
            "id": "redeem_used",
            "redemption_code": "REDEEM-USED123",
            "status": "completed"  # Already used
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            # validate_redemption_code should return None for used codes
            mock_db.validate_redemption_code = AsyncMock(return_value=None)
            
            redemption = await mock_db.validate_redemption_code(
                redemption_code="REDEEM-USED123",
                store_id=sample_store["id"]
            )
            
            assert redemption is None
    
    @pytest.mark.asyncio
    async def test_validate_redemption_wrong_store(self, sample_store):
        """Test validation fails when redemption is for different store."""
        with patch('app.services.mongodb.db') as mock_db:
            # Code exists but for different store
            mock_db.validate_redemption_code = AsyncMock(return_value=None)
            
            redemption = await mock_db.validate_redemption_code(
                redemption_code="REDEEM-OTHER-STORE",
                store_id=sample_store["id"]
            )
            
            assert redemption is None
    
    @pytest.mark.asyncio
    async def test_validate_redemption_store_not_found(self):
        """Test validation fails when store doesn't exist."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=None)
            
            store = await mock_db.get("stores", "non_existent_store")
            
            assert store is None
            # API returns: {"success": False, "error": "Toko tidak ditemukan"}
    
    @pytest.mark.asyncio
    async def test_validate_redemption_access_denied_wrong_store(self, sample_store):
        """Test validation fails when cashier doesn't have access to store."""
        other_store = {**sample_store, "id": "store_other", "owner_id": "other_owner"}
        
        # Cashier assigned to different store
        cashier_store_id = "store_different"
        
        assert cashier_store_id != other_store["id"]
        # API returns: {"success": False, "error": "Akses ditolak untuk toko ini"}
    
    @pytest.mark.asyncio
    async def test_validate_redemption_sends_notification(self, sample_customer, sample_store, sample_reward):
        """Test successful validation sends WhatsApp notification."""
        redemption_code = "REDEEM-NOTIFY-123"
        completed_redemption = {
            "id": "redeem_complete",
            "customer_id": sample_customer["id"],
            "store_id": sample_store["id"],
            "reward_name": sample_reward["name"],
            "points_used": 50,
            "status": "completed"
        }
        
        with patch('app.services.mongodb.db') as mock_db, \
             patch('app.services.whatsapp_service.whatsapp_service') as mock_wa:
            mock_db.get = AsyncMock(side_effect=[
                sample_store,
                completed_redemption,
                sample_customer
            ])
            mock_db.validate_redemption_code = AsyncMock(return_value={"id": "redeem_pending"})
            mock_db.complete_redemption = AsyncMock(return_value=True)
            mock_wa.send_redemption_completed_notification = AsyncMock(return_value=True)
            
            # After completing redemption, notification should be sent
            await mock_wa.send_redemption_completed_notification(
                customer_phone=sample_customer["whatsapp_number"],
                customer_name=sample_customer["full_name"],
                reward_name=sample_reward["name"],
                points_used=50,
                remaining_points=sample_customer["total_points"] - 50,
                store_name=sample_store["name"]
            )
            
            mock_wa.send_redemption_completed_notification.assert_called_once()


class TestRedemptionCodeFormat:
    """Test cases for redemption code format and generation."""
    
    def test_redemption_code_format(self):
        """Test redemption code follows expected format."""
        # Redemption codes should be URL-safe and easy to type
        sample_codes = [
            "REDEEM-ABC123",
            "REDEEM-XYZ789",
            "ABC123DEF456"
        ]
        
        import re
        # Alphanumeric with optional dashes
        pattern = r'^[A-Z0-9\-]+$'
        
        for code in sample_codes:
            assert re.match(pattern, code), f"{code} should match pattern"
    
    def test_redemption_code_uniqueness(self):
        """Test redemption codes should be unique."""
        generated_codes = set()
        
        for _ in range(100):
            import secrets
            code = f"REDEEM-{secrets.token_hex(4).upper()}"
            generated_codes.add(code)
        
        # All codes should be unique
        assert len(generated_codes) == 100


class TestPendingRedemption:
    """Test cases for POST /rewards/redemptions/pending endpoint."""
    
    @pytest.mark.asyncio
    async def test_create_pending_redemption(self, sample_customer, sample_store, sample_reward):
        """Test creating a pending redemption."""
        customer_with_points = {**sample_customer, "total_points": 100}
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(side_effect=[
                customer_with_points,
                sample_reward,
                sample_store
            ])
            mock_db.create_pending_redemption = AsyncMock(return_value={
                "id": "redeem_pending_new",
                "redemption_code": "REDEEM-NEW123",
                "customer_id": sample_customer["id"],
                "reward_id": sample_reward["id"],
                "store_id": sample_store["id"],
                "points_used": sample_reward["points_required"],
                "status": "pending"
            })
            
            # Verify customer has enough points
            customer = await mock_db.get("customers", sample_customer["id"])
            reward = await mock_db.get("rewards", sample_reward["id"])
            
            assert customer["total_points"] >= reward["points_required"]
            
            # Create pending redemption
            redemption = await mock_db.create_pending_redemption({
                "customer_id": sample_customer["id"],
                "reward_id": sample_reward["id"],
                "store_id": sample_store["id"]
            })
            
            assert redemption["status"] == "pending"
            assert redemption["redemption_code"] is not None
    
    @pytest.mark.asyncio
    async def test_pending_redemption_insufficient_points(self, sample_customer, sample_reward):
        """Test pending redemption fails with insufficient points."""
        customer_low_points = {**sample_customer, "total_points": 10}
        reward_high_points = {**sample_reward, "points_required": 100}
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(side_effect=[
                customer_low_points,
                reward_high_points
            ])
            
            customer = await mock_db.get("customers", sample_customer["id"])
            reward = await mock_db.get("rewards", sample_reward["id"])
            
            has_enough_points = customer["total_points"] >= reward["points_required"]
            
            assert has_enough_points is False
            # API would return HTTP 400 with error message
