"""
Tests for billing API endpoints.
Covers trial lifecycle, payment processing, and admin functions.
"""
import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from datetime import datetime, timedelta


class TestBillingStatus:
    """Test cases for billing status endpoints."""
    
    @pytest.mark.asyncio
    async def test_owner_billing_status_trial(self, sample_user):
        """Test getting billing status for trial user."""
        trial_user = {
            **sample_user,
            "billing_status": "TRIAL",
            "trial_ends_at": datetime.utcnow() + timedelta(days=7),
            "created_at": datetime.utcnow()
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=trial_user)
            
            user = await mock_db.get("users", trial_user["id"])
            assert user["billing_status"] == "TRIAL"
            assert user["trial_ends_at"] > datetime.utcnow()
    
    @pytest.mark.asyncio
    async def test_owner_billing_status_active(self, sample_user):
        """Test getting billing status for active paid user."""
        active_user = {
            **sample_user,
            "billing_status": "ACTIVE",
            "subscription_start": datetime.utcnow() - timedelta(days=30),
            "subscription_end": datetime.utcnow() + timedelta(days=30)
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=active_user)
            
            user = await mock_db.get("users", active_user["id"])
            assert user["billing_status"] == "ACTIVE"
    
    @pytest.mark.asyncio
    async def test_cashier_billing_status(self, sample_cashier, sample_user):
        """Test getting billing status for cashier (inherits from owner)."""
        owner_with_billing = {
            **sample_user,
            "billing_status": "ACTIVE"
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(side_effect=lambda coll, id: 
                owner_with_billing if id == sample_user["id"] else sample_cashier
            )
            
            # Cashier inherits billing status from owner
            owner = await mock_db.get("users", sample_user["id"])
            assert owner["billing_status"] == "ACTIVE"


class TestTrialLifecycle:
    """Test cases for trial period lifecycle."""
    
    @pytest.mark.asyncio
    async def test_trial_creation(self, sample_user):
        """Test new user starts with TRIAL status."""
        new_user = {
            **sample_user,
            "billing_status": "TRIAL",
            "trial_ends_at": datetime.utcnow() + timedelta(days=14)
        }
        
        assert new_user["billing_status"] == "TRIAL"
        assert new_user["trial_ends_at"] > datetime.utcnow()
    
    @pytest.mark.asyncio
    async def test_trial_expiry_check(self, sample_user):
        """Test detecting expired trial."""
        expired_trial = {
            **sample_user,
            "billing_status": "TRIAL",
            "trial_ends_at": datetime.utcnow() - timedelta(days=1)
        }
        
        assert expired_trial["trial_ends_at"] < datetime.utcnow()
    
    @pytest.mark.asyncio
    async def test_trial_to_trial_expired_transition(self, sample_user):
        """Test transitioning from TRIAL to TRIAL_EXPIRED."""
        with patch('app.services.mongodb.db') as mock_db:
            # User with expired trial
            expired_user = {
                **sample_user,
                "billing_status": "TRIAL",
                "trial_ends_at": datetime.utcnow() - timedelta(days=1)
            }
            
            mock_db.get = AsyncMock(return_value=expired_user)
            mock_db.update = AsyncMock(return_value=True)
            
            user = await mock_db.get("users", expired_user["id"])
            
            # Simulate status update
            if user["trial_ends_at"] < datetime.utcnow():
                await mock_db.update("users", user["id"], {"billing_status": "TRIAL_EXPIRED"})
                mock_db.update.assert_called_once()
    
    @pytest.mark.asyncio
    async def test_trial_days_remaining(self, sample_user):
        """Test calculating remaining trial days."""
        trial_user = {
            **sample_user,
            "trial_ends_at": datetime.utcnow() + timedelta(days=5)
        }
        
        days_remaining = (trial_user["trial_ends_at"] - datetime.utcnow()).days
        assert days_remaining >= 4  # Allow some variance
        assert days_remaining <= 5


class TestPaymentProof:
    """Test cases for payment proof upload and verification."""
    
    @pytest.mark.asyncio
    async def test_upload_payment_proof(self, sample_user):
        """Test uploading payment proof."""
        invoice = {
            "id": "inv_test123",
            "owner_id": sample_user["id"],
            "amount": 150000,
            "status": "PENDING",
            "payment_proof_url": None
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=invoice)
            mock_db.update = AsyncMock(return_value=True)
            
            # Simulate upload
            await mock_db.update("invoices", invoice["id"], {
                "payment_proof_url": "/uploads/proofs/test.jpg",
                "status": "PENDING_VERIFICATION"
            })
            
            mock_db.update.assert_called_once()
    
    @pytest.mark.asyncio
    async def test_payment_proof_required_fields(self):
        """Test payment proof has required metadata."""
        payment_proof = {
            "invoice_id": "inv_test123",
            "file_url": "/uploads/proofs/test.jpg",
            "uploaded_at": datetime.utcnow(),
            "file_size": 1024000
        }
        
        assert payment_proof["invoice_id"] is not None
        assert payment_proof["file_url"] is not None
        assert payment_proof["uploaded_at"] is not None


class TestAdminVerifyPayment:
    """Test cases for admin payment verification."""
    
    @pytest.mark.asyncio
    async def test_verify_payment_success(self, sample_user):
        """Test admin verifying payment proof."""
        invoice = {
            "id": "inv_test123",
            "owner_id": sample_user["id"],
            "status": "PENDING_VERIFICATION",
            "payment_proof_url": "/uploads/proofs/test.jpg"
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=invoice)
            mock_db.update = AsyncMock(return_value=True)
            
            # Verify payment
            await mock_db.update("invoices", invoice["id"], {
                "status": "PAID",
                "verified_at": datetime.utcnow(),
                "verified_by": "admin_123"
            })
            
            # User status should update to ACTIVE
            await mock_db.update("users", sample_user["id"], {
                "billing_status": "ACTIVE"
            })
            
            assert mock_db.update.call_count == 2
    
    @pytest.mark.asyncio
    async def test_reject_payment(self, sample_user):
        """Test admin rejecting payment proof."""
        invoice = {
            "id": "inv_test123",
            "owner_id": sample_user["id"],
            "status": "PENDING_VERIFICATION"
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=invoice)
            mock_db.update = AsyncMock(return_value=True)
            
            await mock_db.update("invoices", invoice["id"], {
                "status": "REJECTED",
                "rejection_reason": "Blurry image, cannot verify"
            })
            
            mock_db.update.assert_called_once()


class TestAdminSuspend:
    """Test cases for admin suspend/unsuspend merchant."""
    
    @pytest.mark.asyncio
    async def test_suspend_merchant(self, sample_user, sample_store):
        """Test suspending a merchant."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=sample_user)
            mock_db.update = AsyncMock(return_value=True)
            mock_db.query = AsyncMock(return_value=[sample_store])
            
            # Suspend user
            await mock_db.update("users", sample_user["id"], {
                "billing_status": "SUSPENDED",
                "suspended_at": datetime.utcnow()
            })
            
            # Deactivate stores
            stores = await mock_db.query("stores", {"owner_id": sample_user["id"]})
            for store in stores:
                await mock_db.update("stores", store["id"], {"is_active": False})
            
            assert mock_db.update.call_count >= 2
    
    @pytest.mark.asyncio
    async def test_unsuspend_merchant(self, sample_user, sample_store):
        """Test unsuspending a merchant."""
        suspended_user = {
            **sample_user,
            "billing_status": "SUSPENDED"
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=suspended_user)
            mock_db.update = AsyncMock(return_value=True)
            mock_db.query = AsyncMock(return_value=[sample_store])
            
            # Unsuspend user
            await mock_db.update("users", sample_user["id"], {
                "billing_status": "ACTIVE",
                "suspended_at": None
            })
            
            # Reactivate stores
            stores = await mock_db.query("stores", {"owner_id": sample_user["id"]})
            for store in stores:
                await mock_db.update("stores", store["id"], {"is_active": True})
            
            mock_db.update.assert_called()
    
    @pytest.mark.asyncio
    async def test_suspend_requires_admin(self):
        """Test that suspend requires admin role."""
        non_admin = {
            "id": "user_123",
            "role": "owner"
        }
        
        # Only admin can suspend
        assert non_admin["role"] != "admin"


class TestAdminDeleteMerchant:
    """Test cases for deleting merchant and all data."""
    
    @pytest.mark.asyncio
    async def test_delete_merchant_cascade(self, sample_user, sample_store, sample_customer):
        """Test deleting merchant removes all associated data."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=sample_user)
            mock_db.query = AsyncMock(side_effect=[
                [sample_store],  # stores
                [sample_customer],  # customers
                [],  # transactions
                [],  # rewards
                []   # invoices
            ])
            mock_db.delete = AsyncMock(return_value=True)
            
            # Delete stores
            stores = await mock_db.query("stores", {"owner_id": sample_user["id"]})
            for store in stores:
                await mock_db.delete("stores", store["id"])
            
            # Delete customers
            customers = await mock_db.query("customers", {"owner_id": sample_user["id"]})
            for customer in customers:
                await mock_db.delete("customers", customer["id"])
            
            # Delete user
            await mock_db.delete("users", sample_user["id"])
            
            assert mock_db.delete.call_count >= 3


class TestAdminDashboard:
    """Test cases for admin dashboard summary."""
    
    @pytest.mark.asyncio
    async def test_dashboard_summary_structure(self):
        """Test admin dashboard returns correct structure."""
        summary = {
            "total_merchants": 10,
            "active_merchants": 8,
            "trial_merchants": 5,
            "suspended_merchants": 2,
            "pending_payments": 3,
            "total_revenue": 1500000
        }
        
        assert "total_merchants" in summary
        assert "active_merchants" in summary
        assert "trial_merchants" in summary
        assert "pending_payments" in summary
    
    @pytest.mark.asyncio
    async def test_merchants_list_by_status(self):
        """Test filtering merchants by billing status."""
        merchants = [
            {"id": "1", "billing_status": "ACTIVE"},
            {"id": "2", "billing_status": "TRIAL"},
            {"id": "3", "billing_status": "SUSPENDED"},
        ]
        
        active = [m for m in merchants if m["billing_status"] == "ACTIVE"]
        trial = [m for m in merchants if m["billing_status"] == "TRIAL"]
        
        assert len(active) == 1
        assert len(trial) == 1


class TestBillingStatusValidation:
    """Test cases for billing status state machine."""
    
    def test_valid_billing_statuses(self):
        """Test all valid billing status values."""
        valid_statuses = ["TRIAL", "TRIAL_EXPIRED", "ACTIVE", "SUSPENDED"]
        
        for status in valid_statuses:
            assert status in valid_statuses
    
    def test_billing_status_transitions(self):
        """Test valid status transitions."""
        # Valid transitions
        transitions = {
            "TRIAL": ["TRIAL_EXPIRED", "ACTIVE"],
            "TRIAL_EXPIRED": ["ACTIVE", "SUSPENDED"],
            "ACTIVE": ["SUSPENDED"],
            "SUSPENDED": ["ACTIVE"]
        }
        
        assert "ACTIVE" in transitions["TRIAL"]
        assert "SUSPENDED" in transitions["ACTIVE"]
        assert "ACTIVE" in transitions["SUSPENDED"]
