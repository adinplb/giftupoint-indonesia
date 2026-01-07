from pymongo import MongoClient
from datetime import datetime
from typing import Optional, List, Dict, Any
from ..core.config import settings
import random
import string


class MongoDB:
    """MongoDB database service for GiftuPoint"""

    def __init__(self):
        """Initialize MongoDB client"""
        try:
            self.client = MongoClient(settings.MONGODB_URL)
            self.db = self.client[settings.MONGODB_DATABASE]
            
            # Test connection
            self.client.admin.command('ping')
            
            # Mask password in URL for logging
            import re
            masked_url = re.sub(r'://([^:]+):([^@]+)@', r'://\1:****@', settings.MONGODB_URL)
            
            print("=" * 60)
            print("✅ MONGODB CONNECTED")
            print("=" * 60)
            print(f"Database: {settings.MONGODB_DATABASE}")
            print(f"URL: {masked_url}")
            print("=" * 60)
            
            # Create indexes
            self._create_indexes()
            
        except Exception as e:
            print("=" * 60)
            print("❌ MONGODB CONNECTION FAILED")
            print("=" * 60)
            print(f"Error: {str(e)}")
            print("Please check your MongoDB connection URL")
            print("=" * 60)
            raise

    def _create_indexes(self):
        """Create database indexes for better query performance"""
        # Users indexes
        self.db.users.create_index("email", unique=True)
        self.db.users.create_index("owner_id")
        
        # Stores indexes
        self.db.stores.create_index("owner_id")
        
        # Customers indexes
        self.db.customers.create_index("owner_id")
        self.db.customers.create_index("phone")
        self.db.customers.create_index([("owner_id", 1), ("phone", 1)], unique=True)
        
        # Transactions indexes
        self.db.transactions.create_index("owner_id")
        self.db.transactions.create_index("customer_id")
        self.db.transactions.create_index("store_id")
        self.db.transactions.create_index("created_at")
        
        # Rewards indexes
        self.db.rewards.create_index("owner_id")
        
        # Broadcasts indexes
        self.db.broadcasts.create_index("owner_id")
        self.db.broadcasts.create_index("created_at")

    # ============= GENERIC OPERATIONS =============

    def create(self, collection: str, data: dict, doc_id: Optional[str] = None) -> str:
        """Create a new document"""
        data["created_at"] = datetime.utcnow()
        data["updated_at"] = datetime.utcnow()
        
        if doc_id:
            data["_id"] = doc_id
            self.db[collection].insert_one(data)
            return doc_id
        else:
            result = self.db[collection].insert_one(data)
            return str(result.inserted_id)

    def get(self, collection: str, doc_id: str) -> Optional[dict]:
        """Get a document by ID"""
        from bson import ObjectId
        
        # Try both string ID and ObjectId
        doc = self.db[collection].find_one({"_id": doc_id})
        if not doc:
            try:
                doc = self.db[collection].find_one({"_id": ObjectId(doc_id)})
            except:
                pass
        
        if doc:
            doc["id"] = str(doc.pop("_id"))
            return doc
        return None

    def update(self, collection: str, doc_id: str, data: dict) -> bool:
        """Update a document"""
        from bson import ObjectId
        
        data["updated_at"] = datetime.utcnow()
        
        # Try string ID first, then ObjectId
        result = self.db[collection].update_one(
            {"_id": doc_id},
            {"$set": data}
        )
        
        if result.matched_count == 0:
            try:
                result = self.db[collection].update_one(
                    {"_id": ObjectId(doc_id)},
                    {"$set": data}
                )
            except:
                pass
        
        return result.modified_count > 0

    def delete(self, collection: str, doc_id: str) -> bool:
        """Delete a document"""
        from bson import ObjectId
        
        result = self.db[collection].delete_one({"_id": doc_id})
        
        if result.deleted_count == 0:
            try:
                result = self.db[collection].delete_one({"_id": ObjectId(doc_id)})
            except:
                pass
        
        return result.deleted_count > 0

    def query(
        self,
        collection: str,
        filters: Optional[List[tuple]] = None,
        order_by: Optional[str] = None,
        limit: Optional[int] = None,
        offset: Optional[int] = None,
    ) -> List[dict]:
        """Query documents with filters"""
        # Build MongoDB query from filters
        mongo_query = {}
        if filters:
            for field, operator, value in filters:
                if operator == "==":
                    mongo_query[field] = value
                elif operator == ">":
                    mongo_query[field] = {"$gt": value}
                elif operator == ">=":
                    mongo_query[field] = {"$gte": value}
                elif operator == "<":
                    mongo_query[field] = {"$lt": value}
                elif operator == "<=":
                    mongo_query[field] = {"$lte": value}
                elif operator == "!=":
                    mongo_query[field] = {"$ne": value}
                elif operator == "in":
                    mongo_query[field] = {"$in": value}
                elif operator == "array-contains":
                    mongo_query[field] = value

        cursor = self.db[collection].find(mongo_query)
        
        # Apply ordering
        if order_by:
            direction = -1 if order_by.startswith("-") else 1
            field = order_by.lstrip("-")
            cursor = cursor.sort(field, direction)
        
        # Apply pagination
        if offset:
            cursor = cursor.skip(offset)
        if limit:
            cursor = cursor.limit(limit)
        
        # Convert to list and format IDs
        results = []
        for doc in cursor:
            doc["id"] = str(doc.pop("_id"))
            results.append(doc)
        
        return results

    def count(self, collection: str, filters: Optional[List[tuple]] = None) -> int:
        """Count documents matching filters"""
        mongo_query = {}
        if filters:
            for field, operator, value in filters:
                if operator == "==":
                    mongo_query[field] = value
                elif operator == ">":
                    mongo_query[field] = {"$gt": value}
                elif operator == ">=":
                    mongo_query[field] = {"$gte": value}
                elif operator == "<":
                    mongo_query[field] = {"$lt": value}
                elif operator == "<=":
                    mongo_query[field] = {"$lte": value}
        
        return self.db[collection].count_documents(mongo_query)

    # ============= USER OPERATIONS =============

    def get_user_by_email(self, email: str) -> Optional[dict]:
        """Get user by email"""
        users = self.query("users", filters=[("email", "==", email)], limit=1)
        return users[0] if users else None

    def get_users_by_owner(self, owner_id: str) -> List[dict]:
        """Get all users (cashiers) belonging to an owner"""
        return self.query("users", filters=[("owner_id", "==", owner_id)])

    # ============= STORE OPERATIONS =============

    def get_stores_by_owner(self, owner_id: str) -> List[dict]:
        """Get all stores belonging to an owner"""
        return self.query("stores", filters=[("owner_id", "==", owner_id)])

    def get_store_by_cashier(self, cashier_id: str) -> Optional[dict]:
        """Get the store assigned to a cashier"""
        cashier = self.get("users", cashier_id)
        if cashier and cashier.get("store_id"):
            return self.get("stores", cashier["store_id"])
        return None

    # ============= CUSTOMER OPERATIONS =============

    def create_or_add_membership(
        self,
        whatsapp_number: str,
        full_name: str,
        store_id: str,
        owner_id: str,
        email: Optional[str] = None
    ) -> tuple:
        """
        Create a new customer OR add new membership to existing customer.
        Multi-card feature: One customer can have loyalty cards from multiple merchants.
        
        Returns: (customer_id, is_new_customer)
        """
        # Check if customer already exists (by whatsapp number)
        existing_customer = self.get_customer_by_whatsapp(whatsapp_number)
        
        if existing_customer:
            # Customer exists - check if they already have membership at this store
            memberships = existing_customer.get("memberships", [])
            store_membership = None
            
            for membership in memberships:
                if membership.get("store_id") == store_id:
                    store_membership = membership
                    break
            
            if store_membership:
                # Already has membership at this store - just return
                return existing_customer["id"], False
            
            # Add new membership for this store
            new_membership = {
                "store_id": store_id,
                "owner_id": owner_id,
                "points": 0,
                "tier": "bronze",
                "joined_at": datetime.utcnow(),
                "total_visits": 0,
                "total_spent": 0
            }
            memberships.append(new_membership)
            
            # Update customer with new membership
            self.update("customers", existing_customer["id"], {
                "memberships": memberships,
                "total_cards": len(memberships)
            })
            
            return existing_customer["id"], False
        else:
            # New customer - create with first membership
            new_membership = {
                "store_id": store_id,
                "owner_id": owner_id,
                "points": 0,
                "tier": "bronze",
                "joined_at": datetime.utcnow(),
                "total_visits": 0,
                "total_spent": 0
            }
            
            customer_data = {
                "whatsapp_number": whatsapp_number,
                "full_name": full_name,
                "email": email,
                "is_active": True,
                "total_points": 0,
                "tier": "bronze",
                "segment": "new",
                "total_visits": 0,
                "total_spent": 0,
                "total_cards": 1,
                "memberships": [new_membership],
                "last_visit": None
            }
            
            customer_id = self.create("customers", customer_data)
            return customer_id, True

    def get_customer_by_whatsapp(self, whatsapp_number: str) -> Optional[dict]:
        """Get customer by WhatsApp number (globally, across all owners)"""
        customers = self.query(
            "customers",
            filters=[("whatsapp_number", "==", whatsapp_number)],
            limit=1
        )
        return customers[0] if customers else None

    def calculate_customer_tier(self, total_points: int) -> str:
        """
        Calculate customer tier based on total points
        Bronze: 0-999 points
        Silver: 1000-4999 points
        Gold: 5000+ points
        """
        if total_points >= 5000:
            return "gold"
        elif total_points >= 1000:
            return "silver"
        else:
            return "bronze"

    def calculate_customer_segment(self, customer_data: dict) -> str:
        """
        Calculate customer segment based on behavior
        NEW: Registered < 30 days
        LOYAL: > 5 visits
        ACTIVE: Last visit < 30 days
        INACTIVE: Last visit > 30 days
        """
        from datetime import timedelta

        now = datetime.utcnow()
        created_at = customer_data.get("created_at", now)
        last_visit = customer_data.get("last_visit")
        total_visits = customer_data.get("total_visits", 0)

        # Check if new customer (registered < 30 days ago)
        if isinstance(created_at, datetime):
            days_since_registration = (now - created_at).days
            if days_since_registration < 30:
                return "new"

        # Check if loyal (> 5 visits)
        if total_visits > 5:
            return "loyal"

        # Check if active/inactive based on last visit
        if last_visit and isinstance(last_visit, datetime):
            days_since_visit = (now - last_visit).days
            if days_since_visit < 30:
                return "active"
            else:
                return "inactive"

        # Default to new if no last visit
        return "new"

    def update_customer_statistics(self, customer_id: str, transaction_amount: int) -> None:
        """Update customer tier, segment, total_visits, total_spent, and last_visit after transaction"""
        customer = self.get("customers", customer_id)
        if not customer:
            return

        current_total_points = customer.get("total_points", 0)
        current_total_visits = customer.get("total_visits", 0)
        current_total_spent = customer.get("total_spent", 0)

        new_tier = self.calculate_customer_tier(current_total_points)
        
        updated_data = {
            "tier": new_tier,
            "total_visits": current_total_visits + 1,
            "total_spent": current_total_spent + transaction_amount,
            "last_visit": datetime.utcnow()
        }
        
        customer_with_updates = {**customer, **updated_data}
        new_segment = self.calculate_customer_segment(customer_with_updates)
        updated_data["segment"] = new_segment

        self.update("customers", customer_id, updated_data)

    def get_customers_by_owner(
        self,
        owner_id: str,
        limit: Optional[int] = None,
        offset: Optional[int] = None,
        search: Optional[str] = None,
        tier: Optional[str] = None,
        segment: Optional[str] = None,
    ) -> List[dict]:
        """Get customers with optional filters"""
        filters = [("owner_id", "==", owner_id)]
        
        if tier:
            filters.append(("tier", "==", tier))
        if segment:
            filters.append(("segment", "==", segment))
        
        customers = self.query(
            "customers",
            filters=filters,
            order_by="-created_at",
            limit=limit,
            offset=offset
        )
        
        # Filter by search if provided (MongoDB regex would be better for large datasets)
        if search:
            search_lower = search.lower()
            customers = [
                c for c in customers
                if search_lower in c.get("name", "").lower()
                or search_lower in c.get("phone", "").lower()
            ]
        
        return customers

    def get_customers_by_store(
        self,
        store_id: str,
        limit: Optional[int] = None,
        offset: Optional[int] = None
    ) -> List[dict]:
        """Get customers who have membership at a specific store"""
        # Query customers where memberships array contains this store_id
        customers = self.query(
            "customers",
            filters=[],
            order_by="-created_at",
            limit=limit,
            offset=offset
        )
        
        # Filter customers who have membership at this store
        store_customers = []
        for customer in customers:
            memberships = customer.get("memberships", [])
            for membership in memberships:
                if membership.get("store_id") == store_id:
                    # Add store-specific points to customer response
                    customer_copy = customer.copy()
                    customer_copy["store_points"] = membership.get("points", 0)
                    store_customers.append(customer_copy)
                    break
        
        return store_customers

    def get_customer_by_phone(self, owner_id: str, phone: str) -> Optional[dict]:
        """Get customer by phone number for a specific owner"""
        customers = self.query(
            "customers",
            filters=[("owner_id", "==", owner_id), ("phone", "==", phone)],
            limit=1
        )
        return customers[0] if customers else None

    def get_customer_by_phone_global(self, phone: str) -> List[dict]:
        """Get all customer records for a phone number across all owners"""
        return self.query("customers", filters=[("phone", "==", phone)])

    # ============= TRANSACTION OPERATIONS =============

    def create_transaction(self, transaction_data: dict) -> str:
        """
        Create a transaction from a dictionary and update customer points.
        Accepts a dict with: customer_id, store_id, points_earned, transaction_type, etc.
        """
        customer_id = transaction_data.get("customer_id")
        points_earned = transaction_data.get("points_earned", 0)
        transaction_amount = transaction_data.get("transaction_amount", 0)
        
        # Create transaction
        transaction_id = self.create("transactions", transaction_data)
        
        # Update customer points if earning
        if customer_id and points_earned > 0 and transaction_data.get("transaction_type") == "earn":
            customer = self.get("customers", customer_id)
            if customer:
                new_total_points = customer.get("total_points", 0) + points_earned
                self.update("customers", customer_id, {"total_points": new_total_points})
                
                # Update customer statistics
                if transaction_amount > 0:
                    self.update_customer_statistics(customer_id, transaction_amount)
        
        return transaction_id

    def create_transaction_legacy(
        self,
        owner_id: str,
        store_id: str,
        customer_id: str,
        cashier_id: str,
        amount: int,
        points_earned: int,
        items: Optional[List[dict]] = None,
        notes: Optional[str] = None,
    ) -> str:
        """Create a transaction and update customer points"""
        transaction_data = {
            "owner_id": owner_id,
            "store_id": store_id,
            "customer_id": customer_id,
            "cashier_id": cashier_id,
            "amount": amount,
            "points_earned": points_earned,
            "items": items or [],
            "notes": notes,
            "type": "earn"
        }
        
        # Create transaction
        transaction_id = self.create("transactions", transaction_data)
        
        # Update customer points
        customer = self.get("customers", customer_id)
        if customer:
            new_total_points = customer.get("total_points", 0) + points_earned
            self.update("customers", customer_id, {"total_points": new_total_points})
            
            # Update customer statistics (tier, segment, visits, etc.)
            self.update_customer_statistics(customer_id, amount)
        
        return transaction_id

    def get_transactions_by_owner(
        self,
        owner_id: str,
        limit: Optional[int] = None,
        offset: Optional[int] = None,
        store_id: Optional[str] = None,
        customer_id: Optional[str] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
    ) -> List[dict]:
        """Get transactions with filters"""
        filters = [("owner_id", "==", owner_id)]
        
        if store_id:
            filters.append(("store_id", "==", store_id))
        if customer_id:
            filters.append(("customer_id", "==", customer_id))
        if start_date:
            filters.append(("created_at", ">=", start_date))
        if end_date:
            filters.append(("created_at", "<=", end_date))
        
        return self.query(
            "transactions",
            filters=filters,
            order_by="-created_at",
            limit=limit,
            offset=offset
        )

    # ============= REWARD OPERATIONS =============

    def get_rewards_by_owner(self, owner_id: str, active_only: bool = False) -> List[dict]:
        """Get rewards for an owner"""
        filters = [("owner_id", "==", owner_id)]
        if active_only:
            filters.append(("is_active", "==", True))
        
        return self.query("rewards", filters=filters, order_by="points_required")

    def redeem_reward(
        self,
        owner_id: str,
        customer_id: str,
        reward_id: str,
        cashier_id: Optional[str] = None,
    ) -> Optional[str]:
        """Redeem a reward for a customer"""
        # Get reward
        reward = self.get("rewards", reward_id)
        if not reward or reward.get("owner_id") != owner_id:
            return None
        
        # Get customer
        customer = self.get("customers", customer_id)
        if not customer or customer.get("owner_id") != owner_id:
            return None
        
        # Check if customer has enough points
        if customer.get("total_points", 0) < reward.get("points_required", 0):
            return None
        
        # Generate voucher code
        voucher_code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=8))
        
        # Create redemption record
        redemption_data = {
            "owner_id": owner_id,
            "customer_id": customer_id,
            "reward_id": reward_id,
            "reward_name": reward.get("name"),
            "points_used": reward.get("points_required"),
            "voucher_code": voucher_code,
            "status": "pending",
            "cashier_id": cashier_id,
            "type": "redeem"
        }
        
        transaction_id = self.create("transactions", redemption_data)
        
        # Deduct points from customer
        new_points = customer.get("total_points", 0) - reward.get("points_required", 0)
        self.update("customers", customer_id, {"total_points": new_points})
        
        return voucher_code

    # ============= BROADCAST OPERATIONS =============

    def get_broadcasts_by_owner(
        self,
        owner_id: str,
        limit: Optional[int] = None,
        offset: Optional[int] = None,
    ) -> List[dict]:
        """Get broadcasts for an owner"""
        return self.query(
            "broadcasts",
            filters=[("owner_id", "==", owner_id)],
            order_by="-created_at",
            limit=limit,
            offset=offset
        )

    def create_broadcast(
        self,
        owner_id: str,
        title: str,
        message: str,
        target_segment: Optional[str] = None,
        target_tier: Optional[str] = None,
        scheduled_at: Optional[datetime] = None,
    ) -> str:
        """Create a broadcast message"""
        broadcast_data = {
            "owner_id": owner_id,
            "title": title,
            "message": message,
            "target_segment": target_segment,
            "target_tier": target_tier,
            "scheduled_at": scheduled_at,
            "status": "scheduled" if scheduled_at else "pending",
            "sent_count": 0,
            "failed_count": 0,
        }
        
        return self.create("broadcasts", broadcast_data)

    # ============= ANALYTICS OPERATIONS =============

    def get_dashboard_stats(self, owner_id: str) -> dict:
        """Get dashboard statistics for an owner"""
        # Count customers
        total_customers = self.count("customers", [("owner_id", "==", owner_id)])
        
        # Count transactions today
        from datetime import timedelta
        today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
        today_transactions = self.count(
            "transactions",
            [("owner_id", "==", owner_id), ("created_at", ">=", today_start)]
        )
        
        # Sum total revenue
        transactions = self.query("transactions", filters=[("owner_id", "==", owner_id)])
        total_revenue = sum(t.get("amount", 0) for t in transactions if t.get("type") == "earn")
        
        # Count active rewards
        active_rewards = self.count(
            "rewards",
            [("owner_id", "==", owner_id), ("is_active", "==", True)]
        )
        
        return {
            "total_customers": total_customers,
            "today_transactions": today_transactions,
            "total_revenue": total_revenue,
            "active_rewards": active_rewards,
        }

    # ============= POINT RULES OPERATIONS =============

    def get_point_rules_by_owner(self, owner_id: str) -> List[dict]:
        """Get point rules for an owner"""
        return self.query("point_rules", filters=[("owner_id", "==", owner_id)])

    def calculate_points(self, owner_id: str, amount: int) -> int:
        """Calculate points based on owner's rules"""
        rules = self.get_point_rules_by_owner(owner_id)
        
        if not rules:
            # Default: 1 point per 10,000 IDR
            return amount // 10000
        
        # Use the first active rule (could be enhanced for multiple rules)
        for rule in rules:
            if rule.get("is_active", True):
                points_per_amount = rule.get("points_per_amount", 1)
                amount_threshold = rule.get("amount_threshold", 10000)
                return (amount // amount_threshold) * points_per_amount
        
        return amount // 10000


# Database instance - will be initialized based on settings
# Singleton database instance
db = MongoDB()
