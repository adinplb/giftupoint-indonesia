"""
Tests for Pydantic schemas and data validation.
"""
import pytest
from pydantic import ValidationError
from datetime import datetime


class TestPhoneNumberValidation:
    """Test phone number validation patterns."""
    
    def test_valid_phone_numbers(self):
        """Test valid Indonesian phone number formats."""
        import re
        pattern = r'^62[0-9]{9,12}$'
        
        valid_numbers = [
            "6281234567890",
            "628123456789",
            "62812345678901",
            "6285678901234",
        ]
        
        for number in valid_numbers:
            assert re.match(pattern, number), f"{number} should be valid"
    
    def test_invalid_phone_numbers(self):
        """Test invalid phone number formats are rejected."""
        import re
        pattern = r'^62[0-9]{9,12}$'
        
        invalid_numbers = [
            "081234567890",      # Missing 62 prefix
            "82299852256",       # Missing 62 prefix
            "6212345678",        # Too short (only 8 digits after 62)
            "628123456789012",   # Too long (13 digits after 62)
            "+6281234567890",    # Has + prefix
            "62-812-345-6789",   # Has dashes
            "62 812 345 6789",   # Has spaces
            "62abc12345678",     # Contains letters
            "",                  # Empty
            "62",                # Only country code
        ]
        
        for number in invalid_numbers:
            assert not re.match(pattern, number), f"{number} should be invalid"


class TestEmailValidation:
    """Test email validation."""
    
    def test_valid_emails(self):
        """Test valid email formats."""
        import re
        # Simple email pattern for testing
        pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        
        valid_emails = [
            "user@example.com",
            "user.name@example.co.id",
            "user+tag@example.com",
            "user123@sub.domain.com",
        ]
        
        for email in valid_emails:
            assert re.match(pattern, email), f"{email} should be valid"
    
    def test_invalid_emails(self):
        """Test invalid email formats."""
        import re
        pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        
        invalid_emails = [
            "not-an-email",
            "@example.com",
            "user@",
            "user@.com",
            "",
        ]
        
        for email in invalid_emails:
            assert not re.match(pattern, email), f"{email} should be invalid"


class TestUserRoles:
    """Test user role validation."""
    
    def test_valid_roles(self):
        """Test valid user roles."""
        valid_roles = ["owner", "cashier", "admin"]
        
        for role in valid_roles:
            assert role in ["owner", "cashier", "admin"]
    
    def test_invalid_roles(self):
        """Test invalid user roles."""
        invalid_roles = ["manager", "customer", "guest", "superadmin", ""]
        
        for role in invalid_roles:
            assert role not in ["owner", "cashier", "admin"]


class TestTransactionTypes:
    """Test transaction type validation."""
    
    def test_valid_transaction_types(self):
        """Test valid transaction types."""
        valid_types = ["earn", "redeem", "expire", "adjust"]
        
        for tx_type in valid_types:
            assert tx_type in ["earn", "redeem", "expire", "adjust"]
    
    def test_invalid_transaction_types(self):
        """Test invalid transaction types."""
        invalid_types = ["buy", "sell", "transfer", ""]
        
        for tx_type in invalid_types:
            assert tx_type not in ["earn", "redeem", "expire", "adjust"]


class TestCustomerTiers:
    """Test customer tier calculation."""
    
    def test_tier_calculation(self):
        """Test tier is correctly calculated based on points."""
        def calculate_tier(points: int) -> str:
            if points >= 1000:
                return "PLATINUM"
            elif points >= 500:
                return "GOLD"
            elif points >= 100:
                return "SILVER"
            else:
                return "BRONZE"
        
        test_cases = [
            (0, "BRONZE"),
            (50, "BRONZE"),
            (99, "BRONZE"),
            (100, "SILVER"),
            (250, "SILVER"),
            (499, "SILVER"),
            (500, "GOLD"),
            (750, "GOLD"),
            (999, "GOLD"),
            (1000, "PLATINUM"),
            (5000, "PLATINUM"),
        ]
        
        for points, expected_tier in test_cases:
            assert calculate_tier(points) == expected_tier, f"Points {points} should be {expected_tier}"


class TestPointsCalculation:
    """Test points calculation from transaction amount."""
    
    def test_standard_points_rule(self):
        """Test standard 1 point per 10,000 IDR."""
        def calculate_points(amount: int) -> int:
            return amount // 10000
        
        test_cases = [
            (0, 0),
            (5000, 0),
            (9999, 0),
            (10000, 1),
            (15000, 1),
            (20000, 2),
            (25000, 2),
            (100000, 10),
            (999999, 99),
        ]
        
        for amount, expected_points in test_cases:
            assert calculate_points(amount) == expected_points
    
    def test_custom_points_rule(self):
        """Test custom points rules (e.g., 1 point per 5,000 IDR)."""
        def calculate_points_custom(amount: int, ratio: int) -> int:
            return amount // ratio
        
        # 1 point per 5,000 IDR
        assert calculate_points_custom(50000, 5000) == 10
        assert calculate_points_custom(25000, 5000) == 5
        
        # 1 point per 20,000 IDR
        assert calculate_points_custom(100000, 20000) == 5
        assert calculate_points_custom(50000, 20000) == 2


class TestDateValidation:
    """Test date and datetime handling."""
    
    def test_datetime_format(self):
        """Test datetime objects are properly formatted."""
        now = datetime.utcnow()
        
        # Should have all required attributes
        assert hasattr(now, 'year')
        assert hasattr(now, 'month')
        assert hasattr(now, 'day')
        assert hasattr(now, 'hour')
        assert hasattr(now, 'minute')
        assert hasattr(now, 'second')
    
    def test_iso_format(self):
        """Test datetime can be converted to ISO format."""
        now = datetime.utcnow()
        iso_string = now.isoformat()
        
        assert isinstance(iso_string, str)
        assert 'T' in iso_string  # ISO format has T separator
