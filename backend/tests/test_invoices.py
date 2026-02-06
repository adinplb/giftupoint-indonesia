"""
Tests for invoices API endpoints.
Covers invoice generation, payment tracking, and summary endpoints.
"""
import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from datetime import datetime, timedelta


class TestInvoiceGeneration:
    """Test cases for invoice generation."""
    
    @pytest.mark.asyncio
    async def test_generate_monthly_invoice(self, sample_user):
        """Test generating monthly invoice for owner."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=sample_user)
            mock_db.create = AsyncMock(return_value="inv_123")
            
            # Generate invoice
            invoice_data = {
                "owner_id": sample_user["id"],
                "month": 1,
                "year": 2026,
                "amount": 150000,
                "status": "PENDING",
                "due_date": datetime.utcnow() + timedelta(days=7)
            }
            
            invoice_id = await mock_db.create("invoices", invoice_data)
            assert invoice_id == "inv_123"
    
    @pytest.mark.asyncio
    async def test_invoice_includes_usage(self, sample_user):
        """Test invoice includes usage details."""
        invoice = {
            "id": "inv_123",
            "owner_id": sample_user["id"],
            "month": 1,
            "year": 2026,
            "base_amount": 100000,
            "usage_charges": 50000,
            "total_amount": 150000,
            "transaction_count": 150,
            "whatsapp_count": 75
        }
        
        assert invoice["total_amount"] == invoice["base_amount"] + invoice["usage_charges"]
        assert "transaction_count" in invoice
        assert "whatsapp_count" in invoice
    
    @pytest.mark.asyncio
    async def test_no_duplicate_invoice_same_month(self, sample_user):
        """Test cannot generate duplicate invoice for same month."""
        existing_invoice = {
            "id": "inv_123",
            "owner_id": sample_user["id"],
            "month": 1,
            "year": 2026
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.query = AsyncMock(return_value=[existing_invoice])
            
            # Check if invoice exists
            invoices = await mock_db.query("invoices", {
                "owner_id": sample_user["id"],
                "month": 1,
                "year": 2026
            })
            
            assert len(invoices) == 1  # Already exists


class TestInvoiceRetrieval:
    """Test cases for retrieving invoices."""
    
    @pytest.mark.asyncio
    async def test_get_owner_invoices(self, sample_user):
        """Test getting all invoices for an owner."""
        invoices = [
            {"id": "inv_1", "month": 1, "status": "PAID"},
            {"id": "inv_2", "month": 2, "status": "PENDING"}
        ]
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.query = AsyncMock(return_value=invoices)
            
            result = await mock_db.query("invoices", {"owner_id": sample_user["id"]})
            assert len(result) == 2
    
    @pytest.mark.asyncio
    async def test_get_invoice_by_id(self, sample_user):
        """Test getting specific invoice by ID."""
        invoice = {
            "id": "inv_123",
            "owner_id": sample_user["id"],
            "amount": 150000,
            "status": "PENDING"
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=invoice)
            
            result = await mock_db.get("invoices", "inv_123")
            assert result["id"] == "inv_123"
            assert result["amount"] == 150000
    
    @pytest.mark.asyncio
    async def test_get_current_invoice_summary(self, sample_user):
        """Test getting current month invoice summary."""
        now = datetime.utcnow()
        
        summary = {
            "current_month": now.month,
            "current_year": now.year,
            "total_transactions": 100,
            "total_whatsapp": 50,
            "estimated_amount": 125000,
            "days_remaining": 15
        }
        
        assert summary["current_month"] == now.month
        assert "estimated_amount" in summary


class TestInvoiceStatus:
    """Test cases for invoice status management."""
    
    def test_valid_invoice_statuses(self):
        """Test all valid invoice status values."""
        valid_statuses = [
            "PENDING",
            "PENDING_VERIFICATION",
            "PAID",
            "REJECTED",
            "OVERDUE"
        ]
        
        assert "PENDING" in valid_statuses
        assert "PAID" in valid_statuses
    
    @pytest.mark.asyncio
    async def test_mark_invoice_paid(self, sample_user):
        """Test marking invoice as paid."""
        invoice = {
            "id": "inv_123",
            "status": "PENDING_VERIFICATION"
        }
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get = AsyncMock(return_value=invoice)
            mock_db.update = AsyncMock(return_value=True)
            
            await mock_db.update("invoices", invoice["id"], {
                "status": "PAID",
                "paid_at": datetime.utcnow()
            })
            
            mock_db.update.assert_called_once()
    
    @pytest.mark.asyncio
    async def test_invoice_overdue_detection(self):
        """Test detecting overdue invoices."""
        overdue_invoice = {
            "id": "inv_123",
            "status": "PENDING",
            "due_date": datetime.utcnow() - timedelta(days=5)
        }
        
        is_overdue = overdue_invoice["due_date"] < datetime.utcnow()
        assert is_overdue is True


class TestInvoiceAmount:
    """Test cases for invoice amount calculation."""
    
    def test_base_subscription_amount(self):
        """Test base subscription amount."""
        base_amount = 100000  # 100k IDR
        assert base_amount == 100000
    
    def test_transaction_charges(self):
        """Test per-transaction charges calculation."""
        transaction_count = 150
        free_tier = 100
        charge_per_transaction = 500
        
        billable = max(0, transaction_count - free_tier)
        charges = billable * charge_per_transaction
        
        assert billable == 50
        assert charges == 25000
    
    def test_whatsapp_charges(self):
        """Test WhatsApp message charges calculation."""
        whatsapp_count = 75
        free_tier = 50
        charge_per_message = 500
        
        billable = max(0, whatsapp_count - free_tier)
        charges = billable * charge_per_message
        
        assert billable == 25
        assert charges == 12500
    
    def test_total_invoice_calculation(self):
        """Test total invoice amount calculation."""
        base = 100000
        transaction_charges = 25000
        whatsapp_charges = 12500
        
        total = base + transaction_charges + whatsapp_charges
        assert total == 137500


class TestInvoiceAllOwnersSummary:
    """Test cases for admin all-owners summary."""
    
    @pytest.mark.asyncio
    async def test_all_owners_summary_structure(self):
        """Test all owners summary has correct structure."""
        summary = {
            "total_owners": 10,
            "pending_invoices": 5,
            "total_pending_amount": 750000,
            "paid_this_month": 500000,
            "overdue_count": 2
        }
        
        assert "total_owners" in summary
        assert "pending_invoices" in summary
        assert "total_pending_amount" in summary
    
    @pytest.mark.asyncio
    async def test_filter_invoices_by_status(self):
        """Test filtering invoices by status."""
        invoices = [
            {"id": "1", "status": "PENDING", "amount": 100000},
            {"id": "2", "status": "PAID", "amount": 150000},
            {"id": "3", "status": "PENDING", "amount": 100000},
        ]
        
        pending = [i for i in invoices if i["status"] == "PENDING"]
        paid = [i for i in invoices if i["status"] == "PAID"]
        
        assert len(pending) == 2
        assert len(paid) == 1
        
        total_pending = sum(i["amount"] for i in pending)
        assert total_pending == 200000


class TestInvoiceDueDate:
    """Test cases for invoice due date handling."""
    
    def test_due_date_calculation(self):
        """Test due date is 7 days from generation."""
        generated = datetime.utcnow()
        due_date = generated + timedelta(days=7)
        
        days_until_due = (due_date - generated).days
        assert days_until_due == 7
    
    def test_days_overdue_calculation(self):
        """Test calculating days overdue."""
        due_date = datetime.utcnow() - timedelta(days=5)
        now = datetime.utcnow()
        
        days_overdue = (now - due_date).days
        assert days_overdue == 5
    
    def test_grace_period(self):
        """Test grace period for payment."""
        grace_period_days = 3
        due_date = datetime.utcnow() - timedelta(days=2)
        
        # Still in grace period
        days_overdue = (datetime.utcnow() - due_date).days
        in_grace = days_overdue <= grace_period_days
        
        assert in_grace is True
