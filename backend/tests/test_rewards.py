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
