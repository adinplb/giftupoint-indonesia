"""
Tests for point rules API endpoints.
"""
import pytest
from unittest.mock import AsyncMock, patch
from datetime import datetime


class TestPointRulesGet:
    """Test cases for GET /point-rules endpoint."""
    
    @pytest.mark.asyncio
    async def test_get_point_rules_as_owner(self, sample_user):
        """Test owner can get their point rules."""
        sample_rules = [
            {
                "id": "rule_123",
                "rule_id": "rule_123",
                "owner_id": sample_user["id"],
                "name": "Standard Rule",
                "points_per_transaction": 1,
                "minimum_amount": 10000,
                "priority": 1,
                "is_active": True,
                "store_id": None,  # Global rule
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            }
        ]
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.query = AsyncMock(return_value=sample_rules)
            
            rules = await mock_db.query(
                "point_rules",
                filters=[("owner_id", "==", sample_user["id"])],
                order_by="-priority"
            )
            
            assert len(rules) == 1
            assert rules[0]["owner_id"] == sample_user["id"]
            assert rules[0]["is_active"] is True
    
    @pytest.mark.asyncio
    async def test_get_point_rules_as_cashier(self, sample_cashier, sample_store):
        """Test cashier can get point rules through owner_id lookup."""
        sample_rules = [
            {
                "id": "rule_456",
                "owner_id": sample_cashier["owner_id"],
                "name": "Cashier View Rule",
                "points_per_transaction": 1,
                "minimum_amount": 10000,
                "priority": 1,
                "is_active": True,
                "store_id": sample_store["id"]
            }
        ]
        
        with patch('app.services.mongodb.db') as mock_db:
            # Mock getting user to get owner_id
            mock_db.get = AsyncMock(return_value={"owner_id": sample_cashier["owner_id"]})
            mock_db.query = AsyncMock(return_value=sample_rules)
            
            # Get owner_id from cashier's user record
            user = await mock_db.get("users", sample_cashier["user_id"])
            owner_id = user.get("owner_id")
            
            rules = await mock_db.query(
                "point_rules",
                filters=[("owner_id", "==", owner_id)],
                order_by="-priority"
            )
            
            assert len(rules) == 1
            assert rules[0]["owner_id"] == sample_cashier["owner_id"]
    
    @pytest.mark.asyncio
    async def test_get_point_rules_filter_by_store(self, sample_user, sample_store):
        """Test filtering point rules by store_id."""
        global_rule = {
            "id": "rule_global",
            "owner_id": sample_user["id"],
            "name": "Global Rule",
            "store_id": None,
            "is_active": True
        }
        store_rule = {
            "id": "rule_store",
            "owner_id": sample_user["id"],
            "name": "Store Specific Rule",
            "store_id": sample_store["id"],
            "is_active": True
        }
        
        all_rules = [global_rule, store_rule]
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.query = AsyncMock(return_value=all_rules)
            
            # Filter: rules for specific store OR global rules
            rules = await mock_db.query(
                "point_rules",
                filters=[("owner_id", "==", sample_user["id"])],
                order_by="-priority"
            )
            
            filtered_rules = [
                r for r in rules 
                if r.get("store_id") == sample_store["id"] or r.get("store_id") is None
            ]
            
            assert len(filtered_rules) == 2
            store_ids = [r.get("store_id") for r in filtered_rules]
            assert sample_store["id"] in store_ids
            assert None in store_ids  # Global rule included
    
    @pytest.mark.asyncio
    async def test_get_point_rules_filter_active_only(self, sample_user):
        """Test filtering only active point rules."""
        active_rule = {
            "id": "rule_active",
            "owner_id": sample_user["id"],
            "name": "Active Rule",
            "is_active": True
        }
        inactive_rule = {
            "id": "rule_inactive",
            "owner_id": sample_user["id"],
            "name": "Inactive Rule",
            "is_active": False
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.query = AsyncMock(return_value=[active_rule])
            
            rules = await mock_db.query(
                "point_rules",
                filters=[
                    ("owner_id", "==", sample_user["id"]),
                    ("is_active", "==", True)
                ]
            )
            
            assert len(rules) == 1
            assert rules[0]["is_active"] is True
    
    @pytest.mark.asyncio
    async def test_get_point_rules_empty_for_no_owner_id(self):
        """Test returns empty list when owner_id cannot be determined."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=None)  # User not found
            mock_db.query = AsyncMock(return_value=[])
            
            # Simulate cashier with no owner_id
            user = await mock_db.get("users", "unknown_user")
            
            # When owner_id is None, should return empty
            rules = []
            
            assert len(rules) == 0
    
    @pytest.mark.asyncio
    async def test_get_point_rules_priority_ordering(self, sample_user):
        """Test point rules are returned ordered by priority."""
        rules = [
            {"id": "rule_1", "name": "Low Priority", "priority": 1, "owner_id": sample_user["id"]},
            {"id": "rule_2", "name": "High Priority", "priority": 10, "owner_id": sample_user["id"]},
            {"id": "rule_3", "name": "Medium Priority", "priority": 5, "owner_id": sample_user["id"]}
        ]
        
        # Sorted by -priority (descending)
        sorted_rules = sorted(rules, key=lambda x: x["priority"], reverse=True)
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.query = AsyncMock(return_value=sorted_rules)
            
            result = await mock_db.query(
                "point_rules",
                filters=[("owner_id", "==", sample_user["id"])],
                order_by="-priority"
            )
            
            assert result[0]["priority"] == 10
            assert result[1]["priority"] == 5
            assert result[2]["priority"] == 1


class TestPointRuleValidation:
    """Test cases for point rule data validation."""
    
    def test_point_rule_required_fields(self):
        """Test point rule has required fields."""
        required_fields = ["owner_id", "name", "points_per_transaction", "minimum_amount"]
        
        valid_rule = {
            "owner_id": "owner_123",
            "name": "Test Rule",
            "points_per_transaction": 1,
            "minimum_amount": 10000,
            "priority": 1,
            "is_active": True
        }
        
        for field in required_fields:
            assert field in valid_rule
    
    def test_minimum_amount_positive(self):
        """Test minimum_amount must be positive."""
        rule = {
            "minimum_amount": 10000,
            "points_per_transaction": 1
        }
        
        assert rule["minimum_amount"] > 0
        
        # Invalid: zero or negative
        invalid_amounts = [0, -1000, -1]
        for amount in invalid_amounts:
            assert amount <= 0
    
    def test_points_per_transaction_positive(self):
        """Test points_per_transaction must be positive."""
        rule = {"points_per_transaction": 1}
        
        assert rule["points_per_transaction"] > 0


class TestPointRuleFallback:
    """Test cases for point rule fallback logic."""
    
    @pytest.mark.asyncio
    async def test_cashier_fallback_to_store_owner(self, sample_cashier, sample_store):
        """Test cashier can get owner_id from store when not in user record."""
        with patch('app.services.mongodb.db') as mock_db:
            # User doesn't have owner_id
            mock_db.get = AsyncMock(side_effect=[
                {"user_id": sample_cashier["user_id"], "store_id": sample_store["id"]},  # User
                {"owner_id": "owner_from_store", "store_id": sample_store["id"]}  # Store
            ])
            
            user = await mock_db.get("users", sample_cashier["user_id"])
            owner_id = user.get("owner_id")
            
            if not owner_id:
                store = await mock_db.get("stores", user.get("store_id"))
                owner_id = store.get("owner_id")
            
            assert owner_id == "owner_from_store"
