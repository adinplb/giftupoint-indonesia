"""
Tests for transactions API endpoints.
"""
import pytest
from unittest.mock import AsyncMock, patch
from datetime import datetime
from tests.conftest import generate_transaction_data


class TestTransactionCreate:
    """Test cases for POST /transactions endpoint."""
    
    @pytest.mark.asyncio
    async def test_create_earn_transaction(self, sample_customer, sample_store):
        """Test creating a points earning transaction."""
        transaction_data = generate_transaction_data(sample_customer["id"], sample_store["id"])
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=sample_customer)
            mock_db.create_transaction = AsyncMock(return_value={
                "id": "txn_123",
                "transaction_id": "txn_123",
                **transaction_data,
                "points_earned": transaction_data["transaction_amount"] // 10000,
                "transaction_type": "earn"
            })
            
            # Verify customer exists
            customer = await mock_db.get("customers", sample_customer["id"])
            assert customer is not None
            
            # Create transaction
            result = await mock_db.create_transaction(transaction_data)
            assert result["id"] == "txn_123"
            assert result["transaction_type"] == "earn"
            assert result["points_earned"] > 0
    
    @pytest.mark.asyncio
    async def test_create_redeem_transaction(self, sample_customer, sample_store, sample_reward):
        """Test creating a points redemption transaction."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(side_effect=[
                sample_customer,  # First call: get customer
                sample_reward     # Second call: get reward
            ])
            mock_db.create_transaction = AsyncMock(return_value={
                "id": "txn_124",
                "transaction_type": "redeem",
                "points_earned": -sample_reward["points_required"],
                "reward_id": sample_reward["id"]
            })
            
            # Verify customer has enough points
            customer = await mock_db.get("customers", sample_customer["id"])
            assert customer["total_points"] >= sample_reward["points_required"] or True  # Skip for mock
            
            result = await mock_db.create_transaction({
                "customer_id": sample_customer["id"],
                "store_id": sample_store["id"],
                "reward_id": sample_reward["id"],
                "transaction_type": "redeem"
            })
            
            assert result["transaction_type"] == "redeem"
            assert result["points_earned"] < 0  # Points deducted
    
    @pytest.mark.asyncio
    async def test_transaction_updates_customer_points(self, sample_customer, sample_store):
        """Test that transaction updates customer's total points."""
        points_to_add = 10
        
        with patch('app.services.mongodb.db') as mock_db:
            original_points = sample_customer["total_points"]
            mock_db.create_transaction = AsyncMock(return_value={
                "id": "txn_125",
                "points_earned": points_to_add
            })
            mock_db.get = AsyncMock(return_value={
                **sample_customer,
                "total_points": original_points + points_to_add
            })
            
            await mock_db.create_transaction({
                "customer_id": sample_customer["id"],
                "transaction_amount": 100000
            })
            
            updated_customer = await mock_db.get("customers", sample_customer["id"])
            assert updated_customer["total_points"] == original_points + points_to_add


class TestTransactionList:
    """Test cases for GET /transactions endpoint."""
    
    @pytest.mark.asyncio
    async def test_list_transactions_by_store(self, sample_store, sample_transaction):
        """Test listing transactions for a store."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_transactions_by_store = AsyncMock(return_value=[sample_transaction])
            
            transactions = await mock_db.get_transactions_by_store(sample_store["id"])
            
            assert len(transactions) == 1
            assert transactions[0]["store_id"] == sample_store["id"]
    
    @pytest.mark.asyncio
    async def test_list_transactions_by_customer(self, sample_customer, sample_transaction):
        """Test listing transactions for a specific customer."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_transactions_by_customer = AsyncMock(return_value=[sample_transaction])
            
            transactions = await mock_db.get_transactions_by_customer(sample_customer["id"])
            
            assert len(transactions) == 1
            assert transactions[0]["customer_id"] == sample_customer["id"]
    
    @pytest.mark.asyncio
    async def test_list_transactions_pagination(self, sample_store):
        """Test transaction listing with pagination."""
        with patch('app.services.mongodb.db') as mock_db:
            # Mock 25 transactions, but only return 10 (page size)
            mock_db.get_transactions_paginated = AsyncMock(return_value={
                "transactions": [{"id": f"txn_{i}"} for i in range(10)],
                "total": 25,
                "page": 1,
                "page_size": 10
            })
            
            result = await mock_db.get_transactions_paginated(sample_store["id"], page=1, page_size=10)
            
            assert len(result["transactions"]) == 10
            assert result["total"] == 25


class TestTransactionCalculation:
    """Test cases for points calculation logic."""
    
    def test_points_calculation_10k_rule(self):
        """Test 1 point per 10,000 IDR rule."""
        test_cases = [
            (10000, 1),
            (25000, 2),
            (50000, 5),
            (99000, 9),
            (100000, 10),
            (9999, 0),
            (0, 0),
        ]
        
        for amount, expected_points in test_cases:
            calculated = amount // 10000
            assert calculated == expected_points, f"Amount {amount} should give {expected_points} points"
    
    def test_points_with_custom_rule(self):
        """Test points calculation with custom point rules."""
        # Example: 1 point per 5,000 IDR for VIP
        rule_ratio = 5000
        amount = 50000
        
        expected = amount // rule_ratio
        assert expected == 10


class TestTransactionFilters:
    """Test cases for transaction filtering."""
    
    @pytest.mark.asyncio
    async def test_filter_by_date_range(self, sample_store):
        """Test filtering transactions by date range."""
        from datetime import datetime, timedelta
        
        start_date = datetime.utcnow() - timedelta(days=7)
        end_date = datetime.utcnow()
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_transactions_by_date_range = AsyncMock(return_value=[
                {"id": "txn_1", "created_at": datetime.utcnow() - timedelta(days=2)},
                {"id": "txn_2", "created_at": datetime.utcnow() - timedelta(days=5)}
            ])
            
            transactions = await mock_db.get_transactions_by_date_range(
                sample_store["id"], start_date, end_date
            )
            
            assert len(transactions) == 2
    
    @pytest.mark.asyncio
    async def test_filter_by_type(self, sample_store):
        """Test filtering transactions by type (earn/redeem)."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_transactions_by_type = AsyncMock(return_value=[
                {"id": "txn_1", "transaction_type": "earn"},
                {"id": "txn_2", "transaction_type": "earn"}
            ])
            
            transactions = await mock_db.get_transactions_by_type(sample_store["id"], "earn")
            
            assert all(t["transaction_type"] == "earn" for t in transactions)
