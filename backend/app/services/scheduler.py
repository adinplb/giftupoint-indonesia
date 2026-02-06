"""
Background scheduler for automated tasks like trial expiry checks
Uses asyncio for lightweight background task handling
"""
import asyncio
import logging
from datetime import datetime, timedelta
from typing import Optional

logger = logging.getLogger(__name__)


class BillingScheduler:
    """Background scheduler for billing-related tasks"""
    
    def __init__(self):
        self._task: Optional[asyncio.Task] = None
        self._running = False
    
    async def start(self, db):
        """Start the scheduler"""
        self._running = True
        self._task = asyncio.create_task(self._run_scheduler(db))
        logger.info("Billing scheduler started")
    
    async def stop(self):
        """Stop the scheduler"""
        self._running = False
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
        logger.info("Billing scheduler stopped")
    
    async def _run_scheduler(self, db):
        """Main scheduler loop - runs every hour to check for expired trials"""
        while self._running:
            try:
                await self._check_expired_trials(db)
            except Exception as e:
                logger.error(f"Error in scheduler: {e}")
            
            # Wait 1 hour before next check
            # In production, you might want to run this once per day at midnight
            await asyncio.sleep(3600)  # 1 hour
    
    async def _check_expired_trials(self, db):
        """Check for expired trials and mark them as trial_expired"""
        logger.info("Checking for expired trials...")
        
        try:
            expired_owners = await db.get_expired_trials()
            
            for owner in expired_owners:
                owner_id = owner.get("user_id")
                if owner_id:
                    try:
                        await db.expire_trial(owner_id)
                        logger.info(f"Trial expired for owner: {owner_id} ({owner.get('email')})")
                    except Exception as e:
                        logger.error(f"Failed to expire trial for {owner_id}: {e}")
            
            if expired_owners:
                logger.info(f"Expired {len(expired_owners)} trial accounts")
            else:
                logger.info("No expired trials found")
                
        except Exception as e:
            logger.error(f"Error checking expired trials: {e}")
    
    async def run_manual_check(self, db):
        """Manually trigger trial expiry check (for admin use)"""
        await self._check_expired_trials(db)


# Global scheduler instance
billing_scheduler = BillingScheduler()
