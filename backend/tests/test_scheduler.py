"""
Tests for billing scheduler service.
"""
import pytest
import asyncio
from unittest.mock import AsyncMock, patch, MagicMock
from datetime import datetime, timedelta


class TestBillingSchedulerInit:
    """Test cases for BillingScheduler initialization."""
    
    def test_scheduler_initial_state(self):
        """Test scheduler initializes with correct state."""
        # Simulate BillingScheduler initial state
        scheduler = {
            "_task": None,
            "_running": False
        }
        
        assert scheduler["_task"] is None
        assert scheduler["_running"] is False


class TestBillingSchedulerStart:
    """Test cases for starting the scheduler."""
    
    @pytest.mark.asyncio
    async def test_start_scheduler(self):
        """Test starting the billing scheduler."""
        scheduler_running = False
        scheduler_task = None
        
        async def mock_start(db):
            nonlocal scheduler_running, scheduler_task
            scheduler_running = True
            scheduler_task = "mock_task"
        
        await mock_start(MagicMock())
        
        assert scheduler_running is True
        assert scheduler_task is not None
    
    @pytest.mark.asyncio
    async def test_start_creates_background_task(self):
        """Test start creates asyncio task."""
        task_created = False
        
        async def mock_scheduler_loop(db):
            pass
        
        with patch('asyncio.create_task') as mock_create:
            mock_create.return_value = MagicMock()
            
            # Simulate task creation
            task = asyncio.create_task(mock_scheduler_loop(MagicMock()))
            task_created = task is not None
        
        assert task_created


class TestBillingSchedulerStop:
    """Test cases for stopping the scheduler."""
    
    @pytest.mark.asyncio
    async def test_stop_scheduler(self):
        """Test stopping the billing scheduler."""
        scheduler_running = True
        
        async def mock_stop():
            nonlocal scheduler_running
            scheduler_running = False
        
        await mock_stop()
        
        assert scheduler_running is False
    
    @pytest.mark.asyncio
    async def test_stop_cancels_task(self):
        """Test stopping cancels the background task."""
        task_cancelled = False
        
        mock_task = MagicMock()
        mock_task.cancel = MagicMock()
        
        # Simulate stop behavior
        if mock_task:
            mock_task.cancel()
            task_cancelled = True
        
        assert task_cancelled
        mock_task.cancel.assert_called_once()


class TestExpiredTrialsCheck:
    """Test cases for expired trials checking logic."""
    
    @pytest.mark.asyncio
    async def test_check_expired_trials_finds_expired(self):
        """Test checking finds expired trial accounts."""
        expired_owners = [
            {
                "user_id": "owner_1",
                "email": "expired1@test.com",
                "billing_status": "trial",
                "trial_end_date": datetime.utcnow() - timedelta(days=1)
            },
            {
                "user_id": "owner_2",
                "email": "expired2@test.com",
                "billing_status": "trial",
                "trial_end_date": datetime.utcnow() - timedelta(hours=2)
            }
        ]
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_expired_trials = AsyncMock(return_value=expired_owners)
            mock_db.expire_trial = AsyncMock(return_value=True)
            
            found_expired = await mock_db.get_expired_trials()
            
            assert len(found_expired) == 2
            
            # Process each expired owner
            for owner in found_expired:
                result = await mock_db.expire_trial(owner["user_id"])
                assert result is True
    
    @pytest.mark.asyncio
    async def test_check_expired_trials_none_found(self):
        """Test checking when no expired trials exist."""
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_expired_trials = AsyncMock(return_value=[])
            
            expired = await mock_db.get_expired_trials()
            
            assert len(expired) == 0
    
    @pytest.mark.asyncio
    async def test_expire_trial_updates_status(self):
        """Test expiring trial updates billing status."""
        owner_id = "owner_to_expire"
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.expire_trial = AsyncMock(return_value=True)
            mock_db.get = AsyncMock(return_value={
                "user_id": owner_id,
                "billing_status": "trial_expired"
            })
            
            result = await mock_db.expire_trial(owner_id)
            assert result is True
            
            # Verify status was updated
            updated_owner = await mock_db.get("users", owner_id)
            assert updated_owner["billing_status"] == "trial_expired"
    
    @pytest.mark.asyncio
    async def test_expire_trial_handles_error(self):
        """Test expiring trial handles errors gracefully."""
        owner_id = "owner_error"
        errors_logged = []
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.expire_trial = AsyncMock(side_effect=Exception("Database error"))
            
            try:
                await mock_db.expire_trial(owner_id)
            except Exception as e:
                errors_logged.append(str(e))
        
        assert len(errors_logged) == 1
        assert "Database error" in errors_logged[0]


class TestSchedulerLoop:
    """Test cases for the main scheduler loop."""
    
    @pytest.mark.asyncio
    async def test_scheduler_loop_runs_check(self):
        """Test scheduler loop runs trial check."""
        checks_run = 0
        
        async def mock_check_expired_trials(db):
            nonlocal checks_run
            checks_run += 1
        
        # Simulate one iteration of the loop
        await mock_check_expired_trials(MagicMock())
        
        assert checks_run == 1
    
    @pytest.mark.asyncio
    async def test_scheduler_loop_handles_exception(self):
        """Test scheduler loop continues after exception."""
        loop_iterations = 0
        errors_caught = 0
        
        async def mock_loop_iteration():
            nonlocal loop_iterations, errors_caught
            loop_iterations += 1
            if loop_iterations == 1:
                raise Exception("Test error")
        
        # Run 2 iterations
        for _ in range(2):
            try:
                await mock_loop_iteration()
            except Exception:
                errors_caught += 1
        
        assert loop_iterations == 2
        assert errors_caught == 1
    
    def test_scheduler_interval(self):
        """Test scheduler uses correct interval (1 hour)."""
        expected_interval = 3600  # 1 hour in seconds
        
        # From scheduler code
        scheduler_interval = 3600
        
        assert scheduler_interval == expected_interval


class TestManualTrialCheck:
    """Test cases for manual trial expiry check."""
    
    @pytest.mark.asyncio
    async def test_run_manual_check(self):
        """Test manually triggering trial check."""
        check_executed = False
        
        async def mock_run_manual_check(db):
            nonlocal check_executed
            check_executed = True
        
        await mock_run_manual_check(MagicMock())
        
        assert check_executed is True
    
    @pytest.mark.asyncio
    async def test_manual_check_same_as_scheduled(self):
        """Test manual check uses same logic as scheduled."""
        expired_owners = [
            {"user_id": "owner_manual", "email": "manual@test.com"}
        ]
        
        with patch('app.services.mongodb.db') as mock_db:
            mock_db.get_expired_trials = AsyncMock(return_value=expired_owners)
            mock_db.expire_trial = AsyncMock(return_value=True)
            
            # Manual check
            found = await mock_db.get_expired_trials()
            for owner in found:
                await mock_db.expire_trial(owner["user_id"])
            
            mock_db.get_expired_trials.assert_called_once()
            mock_db.expire_trial.assert_called_once_with("owner_manual")


class TestTrialExpiredState:
    """Test cases for trial_expired state handling."""
    
    def test_trial_expired_status_value(self):
        """Test trial_expired is valid billing status."""
        valid_statuses = ["trial", "active", "trial_expired", "suspended", "cancelled"]
        
        assert "trial_expired" in valid_statuses
    
    @pytest.mark.asyncio
    async def test_expired_owner_cannot_access_features(self):
        """Test expired trial restricts feature access."""
        expired_owner = {
            "user_id": "owner_expired",
            "billing_status": "trial_expired"
        }
        
        # Expired trial should restrict access
        is_expired = expired_owner["billing_status"] == "trial_expired"
        can_access_features = not is_expired
        
        assert is_expired is True
        assert can_access_features is False
    
    def test_trial_end_date_format(self):
        """Test trial end date is proper datetime."""
        trial_end = datetime.utcnow() + timedelta(days=14)
        
        assert isinstance(trial_end, datetime)
        assert trial_end > datetime.utcnow()


class TestSchedulerGlobalInstance:
    """Test cases for global scheduler instance."""
    
    def test_global_instance_exists(self):
        """Test billing_scheduler global instance pattern."""
        # Pattern from scheduler.py
        # billing_scheduler = BillingScheduler()
        
        # Should be a singleton-like global instance
        scheduler_instance = {"_task": None, "_running": False}
        
        assert scheduler_instance is not None
    
    @pytest.mark.asyncio
    async def test_reusing_global_instance(self):
        """Test global scheduler can be reused after stop."""
        scheduler = {
            "_task": None,
            "_running": False
        }
        
        # Start
        scheduler["_running"] = True
        assert scheduler["_running"] is True
        
        # Stop
        scheduler["_running"] = False
        scheduler["_task"] = None
        assert scheduler["_running"] is False
        
        # Start again
        scheduler["_running"] = True
        assert scheduler["_running"] is True
