from fastapi import APIRouter, HTTPException, status, Depends
from datetime import datetime
from ..core.security import require_role
from ..services.mongodb import db
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/merchants", tags=["Merchants"])


@router.post("/{owner_id}/suspend")
async def suspend_merchant(
    owner_id: str,
    current_user: dict = Depends(require_role(["admin"]))
):
    """
    Suspend a merchant account
    - Owner and all cashiers won't be able to login
    - Data is preserved
    """
    # Get owner user
    owner = await db.get("users", owner_id)
    if not owner:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Merchant not found"
        )

    if owner.get("role") != "owner":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User is not a merchant owner"
        )

    # Get all stores for this owner
    stores = await db.get_stores_by_owner(owner_id)

    # Suspend owner account
    await db.update("users", owner_id, {
        "is_suspended": True,
        "suspended_at": datetime.utcnow(),
        "suspended_by": current_user["user_id"]
    })

    # Suspend all stores and their cashiers
    for store in stores:
        store_id = store.get("id") or store.get("store_id")
        if store_id:
            await db.update("stores", store_id, {
                "is_suspended": True,
                "suspended_at": datetime.utcnow()
            })

            # Suspend all cashiers for this store using direct MongoDB query
            cashiers = await db.query("users", {
                "store_id": store_id,
                "role": "cashier",
                "is_active": True
            })
            for cashier in cashiers:
                cashier_id = cashier.get("user_id") or cashier.get("id")
                if cashier_id:
                    await db.update("users", cashier_id, {
                        "is_suspended": True,
                        "suspended_at": datetime.utcnow()
                    })

    logger.info(f"Admin {current_user['user_id']} suspended merchant {owner_id}")

    return {
        "message": "Merchant suspended successfully",
        "owner_id": owner_id,
        "stores_suspended": len(stores)
    }


@router.post("/{owner_id}/unsuspend")
async def unsuspend_merchant(
    owner_id: str,
    current_user: dict = Depends(require_role(["admin"]))
):
    """
    Unsuspend a merchant account
    - Owner and all cashiers can login again
    """
    # Get owner user
    owner = await db.get("users", owner_id)
    if not owner:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Merchant not found"
        )

    if owner.get("role") != "owner":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User is not a merchant owner"
        )

    # Get all stores for this owner
    stores = await db.get_stores_by_owner(owner_id)

    # Unsuspend owner account
    await db.update("users", owner_id, {
        "is_suspended": False,
        "suspended_at": None,
        "suspended_by": None
    })

    # Unsuspend all stores and their cashiers
    for store in stores:
        store_id = store.get("id") or store.get("store_id")
        if store_id:
            await db.update("stores", store_id, {
                "is_suspended": False,
                "suspended_at": None
            })

            # Unsuspend all cashiers for this store
            cashiers = await db.query("users", {
                "store_id": store_id,
                "role": "cashier"
            })
            for cashier in cashiers:
                cashier_id = cashier.get("user_id") or cashier.get("id")
                if cashier_id:
                    await db.update("users", cashier_id, {
                        "is_suspended": False,
                        "suspended_at": None
                    })

    logger.info(f"Admin {current_user['user_id']} unsuspended merchant {owner_id}")

    return {
        "message": "Merchant unsuspended successfully",
        "owner_id": owner_id,
        "stores_unsuspended": len(stores)
    }


@router.delete("/{owner_id}")
async def delete_merchant(
    owner_id: str,
    current_user: dict = Depends(require_role(["admin"]))
):
    """
    Delete a merchant account and ALL associated data
    - Deletes owner user account
    - Deletes all stores
    - Deletes all cashier accounts
    - Deletes all customers (memberships for this store)
    - Deletes all transactions
    - Deletes all rewards
    - Deletes all redemptions
    - Deletes all invoices

    THIS IS IRREVERSIBLE!
    """
    # Get owner user
    owner = await db.get("users", owner_id)
    if not owner:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Merchant not found"
        )

    if owner.get("role") != "owner":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User is not a merchant owner"
        )

    # Get all stores for this owner
    stores = await db.get_stores_by_owner(owner_id)
    store_ids = [s.get("id") or s.get("store_id") for s in stores if s.get("id") or s.get("store_id")]

    deleted_counts = {
        "stores": 0,
        "cashiers": 0,
        "customers": 0,
        "transactions": 0,
        "rewards": 0,
        "redemptions": 0,
        "invoices": 0
    }

    for store_id in store_ids:
        # Delete all cashiers for this store
        cashiers = await db.query("users", {"store_id": store_id, "role": "cashier"})
        for cashier in cashiers:
            cashier_id = cashier.get("user_id") or cashier.get("id")
            if cashier_id:
                await db.delete("users", cashier_id)
                deleted_counts["cashiers"] += 1

        # Delete all transactions for this store
        transactions = await db.query("transactions", {"store_id": store_id})
        for tx in transactions:
            tx_id = tx.get("transaction_id") or tx.get("id")
            if tx_id:
                await db.delete("transactions", tx_id)
                deleted_counts["transactions"] += 1

        # Delete all rewards for this store
        rewards = await db.query("rewards", {"store_id": store_id})
        for reward in rewards:
            reward_id = reward.get("reward_id") or reward.get("id")
            if reward_id:
                await db.delete("rewards", reward_id)
                deleted_counts["rewards"] += 1

        # Also delete rewards linked to owner_id
        owner_rewards = await db.query("rewards", {"owner_id": owner_id})
        for reward in owner_rewards:
            reward_id = reward.get("reward_id") or reward.get("id")
            if reward_id:
                await db.delete("rewards", reward_id)
                deleted_counts["rewards"] += 1

        # Delete all redemptions for this store
        redemptions = await db.query("redemptions", {"store_id": store_id})
        for redemption in redemptions:
            redemption_id = redemption.get("redemption_id") or redemption.get("id")
            if redemption_id:
                await db.delete("redemptions", redemption_id)
                deleted_counts["redemptions"] += 1

        # Remove memberships from customers (don't delete customer if they have other memberships)
        customers = await db.get_customers_by_store(store_id)
        for customer in customers:
            memberships = customer.get("memberships", [])
            # Filter out this store's membership
            new_memberships = [m for m in memberships if m.get("store_id") != store_id]

            customer_id = customer.get("customer_id") or customer.get("id")
            if not customer_id:
                continue

            if new_memberships:
                # Customer has other memberships, just update
                await db.update("customers", customer_id, {"memberships": new_memberships})
            else:
                # No more memberships, delete customer
                await db.delete("customers", customer_id)
                deleted_counts["customers"] += 1

        # Delete the store
        await db.delete("stores", store_id)
        deleted_counts["stores"] += 1

    # Delete all invoices for this owner
    invoices = await db.query("invoices", {"owner_id": owner_id})
    for invoice in invoices:
        invoice_id = invoice.get("invoice_id") or invoice.get("id")
        if invoice_id:
            await db.delete("invoices", invoice_id)
            deleted_counts["invoices"] += 1

    # Delete point rules for this owner
    point_rules = await db.query("point_rules", {"owner_id": owner_id})
    for rule in point_rules:
        rule_id = rule.get("rule_id") or rule.get("id")
        if rule_id:
            await db.delete("point_rules", rule_id)

    # Delete the owner account
    await db.delete("users", owner_id)

    logger.info(f"Admin {current_user['user_id']} deleted merchant {owner_id}: {deleted_counts}")

    return {
        "message": "Merchant and all associated data deleted successfully",
        "owner_id": owner_id,
        "deleted": deleted_counts
    }
