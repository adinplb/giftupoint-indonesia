from google.cloud import firestore
from google.cloud.firestore_v1 import FieldFilter
from datetime import datetime
from typing import Optional, List, Dict, Any
from ..core.config import settings
import os
import random
import string


class FirestoreDB:
    """Firestore database service"""

    def __init__(self):
        """Initialize Firestore client for production use"""
        # Set credentials path for real Firestore
        os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = settings.GOOGLE_APPLICATION_CREDENTIALS

        try:
            self.db = firestore.Client(project=settings.GCP_PROJECT_ID)
            print("=" * 60)
            print("✅ FIRESTORE CONNECTED")
            print("=" * 60)
            print(f"Project: {settings.GCP_PROJECT_ID}")
            print(f"Region: {settings.GCP_REGION}")
            print("=" * 60)
        except Exception as e:
            print("=" * 60)
            print("❌ FIRESTORE CONNECTION FAILED")
            print("=" * 60)
            print(f"Error: {str(e)}")
            print("Please check your GCP credentials and project ID")
            print("=" * 60)
            raise

    # ============= GENERIC OPERATIONS =============

    def create(self, collection: str, data: dict, doc_id: Optional[str] = None) -> str:
        """Create a new document"""
        data["created_at"] = datetime.utcnow()
        data["updated_at"] = datetime.utcnow()

        if doc_id:
            doc_ref = self.db.collection(collection).document(doc_id)
            doc_ref.set(data)
            return doc_id
        else:
            doc_ref = self.db.collection(collection).document()
            doc_ref.set(data)
            return doc_ref.id

    def get(self, collection: str, doc_id: str) -> Optional[dict]:
        """Get a document by ID"""
        doc = self.db.collection(collection).document(doc_id).get()
        if doc.exists:
            return {"id": doc.id, **doc.to_dict()}
        return None

    def update(self, collection: str, doc_id: str, data: dict) -> bool:
        """Update a document"""
        data["updated_at"] = datetime.utcnow()
        doc_ref = self.db.collection(collection).document(doc_id)
        doc_ref.update(data)
        return True

    def delete(self, collection: str, doc_id: str) -> bool:
        """Delete a document"""
        self.db.collection(collection).document(doc_id).delete()
        return True

    def query(
        self,
        collection: str,
        filters: Optional[List[tuple]] = None,
        order_by: Optional[str] = None,
        limit: Optional[int] = None,
        offset: Optional[int] = None,
    ) -> List[dict]:
        """Query documents with filters"""
        query = self.db.collection(collection)

        # Apply filters
        if filters:
            for field, operator, value in filters:
                query = query.where(filter=FieldFilter(field, operator, value))

        # Apply ordering
        if order_by:
            direction = firestore.Query.DESCENDING if order_by.startswith("-") else firestore.Query.ASCENDING
            field = order_by.lstrip("-")
            query = query.order_by(field, direction=direction)

        # Apply pagination
        if offset:
            query = query.offset(offset)
        if limit:
            query = query.limit(limit)

        # Execute query
        docs = query.stream()
        return [{"id": doc.id, **doc.to_dict()} for doc in docs]

    def count(self, collection: str, filters: Optional[List[tuple]] = None) -> int:
        """Count documents matching filters"""
        query = self.db.collection(collection)

        if filters:
            for field, operator, value in filters:
                query = query.where(filter=FieldFilter(field, operator, value))

        # Firestore doesn't have direct count, so we count the results
        docs = query.stream()
        return len(list(docs))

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
        # First get cashier to find their store_id
        cashier = self.get("users", cashier_id)
        if cashier and cashier.get("store_id"):
            return self.get("stores", cashier["store_id"])
        return None

    # ============= CUSTOMER OPERATIONS =============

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
        # Fetch fresh customer data (total_points already updated by create_transaction)
        customer = self.get("customers", customer_id)
        if not customer:
            return

        # Get current total_points (already updated by create_transaction)
        current_total_points = customer.get("total_points", 0)
        new_total_visits = customer.get("total_visits", 0) + 1
        new_total_spent = customer.get("total_spent", 0) + transaction_amount

        # Calculate new tier based on current points
        new_tier = self.calculate_customer_tier(current_total_points)

        # Update customer data for segment calculation
        updated_customer_data = {
            **customer,
            "total_points": current_total_points,
            "total_visits": new_total_visits,
            "total_spent": new_total_spent,
            "last_visit": datetime.utcnow()
        }

        # Calculate new segment
        new_segment = self.calculate_customer_segment(updated_customer_data)

        # Update customer record
        update_data = {
            "tier": new_tier,
            "segment": new_segment,
            "total_visits": new_total_visits,
            "total_spent": new_total_spent,
            "last_visit": datetime.utcnow()
        }

        self.update("customers", customer_id, update_data)

    def get_customer_by_whatsapp(self, whatsapp_number: str) -> Optional[dict]:
        """
        Get customer by WhatsApp number (MULTI-CARD: customers identified by WhatsApp number)
        """
        # Use whatsapp_number as document ID for faster lookup
        customer = self.get("customers", whatsapp_number)
        if customer:
            return customer

        # Fallback to query in case old data exists
        customers = self.query("customers", filters=[("whatsapp_number", "==", whatsapp_number)], limit=1)
        return customers[0] if customers else None

    def get_customers_by_store(self, store_id: str, limit: int = 100, offset: int = 0) -> List[dict]:
        """Get customers who have transactions in a store"""
        # Get unique customer IDs from transactions
        transactions = self.query("transactions", filters=[("store_id", "==", store_id)])
        customer_ids = list(set([t["customer_id"] for t in transactions]))

        # Get customer details
        customers = []
        for customer_id in customer_ids[offset:offset + limit]:
            customer = self.get("customers", customer_id)
            if customer:
                customers.append(customer)

        return customers

    # ============= TRANSACTION OPERATIONS =============

    def create_transaction(self, transaction_data: dict) -> str:
        """Create a transaction and update customer points, tier, and segment"""
        # Create transaction
        transaction_id = self.create("transactions", transaction_data)

        # Update customer statistics (points, tier, segment, visits, spent, last_visit)
        customer_id = transaction_data["customer_id"]
        customer = self.get("customers", customer_id)

        if customer:
            # Use points_earned field instead of amount
            points_to_add = transaction_data.get("points_earned", 0)
            new_total = customer.get("total_points", 0) + points_to_add

            # Update total points first
            self.update("customers", customer_id, {"total_points": new_total})

            # Update customer statistics (tier, segment, visits, etc.)
            # Only for "earn" transactions, not redemptions
            if transaction_data.get("transaction_type") == "earn":
                transaction_amount = transaction_data.get("transaction_amount", 0)
                self.update_customer_statistics(customer_id, transaction_amount)

        return transaction_id

    def get_customer_transactions(
        self, customer_id: str, store_id: Optional[str] = None, limit: int = 50
    ) -> List[dict]:
        """Get customer transactions"""
        filters = [("customer_id", "==", customer_id)]
        if store_id:
            filters.append(("store_id", "==", store_id))

        return self.query("transactions", filters=filters, order_by="-created_at", limit=limit)

    def get_customer_points_per_store(self, customer_id: str) -> List[dict]:
        """Get customer points breakdown per store"""
        transactions = self.query("transactions", filters=[("customer_id", "==", customer_id)])

        # Calculate points per store
        points_per_store = {}
        for transaction in transactions:
            store_id = transaction["store_id"]
            if store_id not in points_per_store:
                points_per_store[store_id] = 0
            # Use points_earned instead of amount
            points_per_store[store_id] += transaction.get("points_earned", 0)

        # Get store names
        result = []
        for store_id, points in points_per_store.items():
            store = self.get("stores", store_id)
            if store:
                result.append({
                    "store_id": store_id,
                    "store_name": store["name"],
                    "points": points
                })

        return result

    # ============= POINT RULES OPERATIONS =============

    def get_point_rules_for_store(self, store_id: str, owner_id: str) -> List[dict]:
        """Get point rules for a store (store-specific + global)"""
        # Get store-specific rules
        store_rules = self.query(
            "point_rules",
            filters=[("store_id", "==", store_id), ("is_active", "==", True), ("owner_id", "==", owner_id)]
        )

        # Get global rules from this owner
        global_rules = self.query(
            "point_rules",
            filters=[("store_id", "==", None), ("owner_id", "==", owner_id), ("is_active", "==", True)]
        )

        # Combine and sort by priority (highest first)
        all_rules = store_rules + global_rules
        all_rules.sort(key=lambda x: x.get("priority", 0), reverse=True)

        return all_rules

    def get_tier_multiplier(self, total_points: int) -> float:
        """
        Get point multiplier based on customer tier
        Bronze (0-999): 1.0x
        Silver (1000-4999): 1.2x
        Gold (5000+): 1.5x
        """
        if total_points >= 5000:
            return 1.5  # Gold tier
        elif total_points >= 1000:
            return 1.2  # Silver tier
        else:
            return 1.0  # Bronze tier

    def calculate_points_from_transaction(
        self,
        transaction_amount: int,
        store_id: str,
        owner_id: str,
        customer_total_points: int = 0
    ) -> tuple[int, Optional[str]]:
        """
        Calculate points based on transaction amount, store rules, and customer tier
        Tier multipliers: Bronze 1.0x, Silver 1.2x, Gold 1.5x
        Returns: (points_earned, applied_rule_id)
        """
        # Get applicable rules for this store
        rules = self.get_point_rules_for_store(store_id, owner_id)

        if not rules:
            # No rules defined, return 0 points
            return (0, None)

        # Get tier multiplier based on customer's current points
        tier_multiplier = self.get_tier_multiplier(customer_total_points)

        # Find the first rule that applies (rules are already sorted by priority)
        for rule in rules:
            min_amount = rule.get("min_transaction_amount", 0)

            # Check if transaction meets minimum amount
            if transaction_amount >= min_amount:
                rule_type = rule.get("rule_type")
                points_awarded = rule.get("points_awarded", 0)

                if rule_type == "fixed":
                    # Fixed points per transaction, apply tier multiplier
                    base_points = points_awarded
                    final_points = int(base_points * tier_multiplier)
                    return (final_points, rule["id"])

                elif rule_type == "tiered":
                    # Tiered: if amount >= min, give fixed points, apply tier multiplier
                    base_points = points_awarded
                    final_points = int(base_points * tier_multiplier)
                    return (final_points, rule["id"])

                elif rule_type == "percentage":
                    # Percentage: points_awarded is the percentage
                    # e.g., if points_awarded = 1, then 1% of transaction
                    base_points = int((transaction_amount * points_awarded) / 100)
                    final_points = int(base_points * tier_multiplier)
                    return (final_points, rule["id"])

        # No rule matched
        return (0, None)

    # ============= REWARD OPERATIONS =============

    def get_rewards_for_store(self, store_id: str, owner_id: str) -> List[dict]:
        """Get rewards available for a store (store-specific + global)"""
        # Get store-specific rewards
        store_rewards = self.query("rewards", filters=[("store_id", "==", store_id), ("is_active", "==", True)])

        # Get global rewards from this owner
        global_rewards = self.query(
            "rewards",
            filters=[("store_id", "==", None), ("owner_id", "==", owner_id), ("is_active", "==", True)]
        )

        return store_rewards + global_rewards

    # ============= REDEMPTION OPERATIONS =============

    def generate_redemption_code(self) -> str:
        """Generate a unique 6-digit alphanumeric redemption code"""
        while True:
            # Generate 6-character code (uppercase letters and digits)
            code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))

            # Check if code already exists
            existing = self.query("redemptions", filters=[("redemption_code", "==", code)], limit=1)
            if not existing:
                return code

    def create_redemption(self, redemption_data: dict) -> Optional[str]:
        """Create a redemption and deduct points"""
        customer_id = redemption_data["customer_id"]
        points_used = redemption_data["points_used"]

        # Check if customer has enough points
        customer = self.get("customers", customer_id)
        if not customer or customer.get("total_points", 0) < points_used:
            return None

        # Generate unique redemption code
        redemption_data["redemption_code"] = self.generate_redemption_code()

        # Create redemption
        redemption_id = self.create("redemptions", redemption_data)

        # Deduct points (create negative transaction)
        transaction_data = {
            "customer_id": customer_id,
            "store_id": redemption_data["store_id"],
            "transaction_amount": 0,  # Redemption has no transaction amount
            "points_earned": -points_used,
            "transaction_type": "redeem",
            "reference_id": redemption_id,
            "description": f"Redeemed: {redemption_data['reward_name']}",
            "created_by": redemption_data.get("created_by", "system")
        }
        self.create_transaction(transaction_data)

        return redemption_id

    def validate_redemption_code(self, redemption_code: str, store_id: str) -> Optional[dict]:
        """
        Validate a redemption code and return redemption details if valid
        Returns None if code is invalid or already used
        """
        # Find redemption by code
        redemptions = self.query(
            "redemptions",
            filters=[("redemption_code", "==", redemption_code)],
            limit=1
        )

        if not redemptions:
            return None

        redemption = redemptions[0]

        # Check if redemption is for this store
        if redemption.get("store_id") != store_id:
            return None

        # Check if already redeemed (completed status)
        if redemption.get("status") == "completed":
            return None

        return redemption

    def complete_redemption(self, redemption_id: str, cashier_id: str) -> bool:
        """Mark redemption as completed by cashier"""
        update_data = {
            "status": "completed",
            "redeemed_by": cashier_id,
            "redeemed_at": datetime.utcnow()
        }
        self.update("redemptions", redemption_id, update_data)
        return True

    # ============= BROADCAST OPERATIONS =============

    def get_broadcast_recipients(
        self, owner_id: str, store_ids: Optional[List[str]] = None
    ) -> List[dict]:
        """Get customers for broadcast based on store filters"""
        if not store_ids:
            # Get all stores for this owner
            stores = self.get_stores_by_owner(owner_id)
            store_ids = [store["id"] for store in stores]

        # Get all customers who have transactions in these stores
        all_customers = set()
        for store_id in store_ids:
            customers = self.get_customers_by_store(store_id)
            all_customers.update([c["id"] for c in customers])

        # Get customer details
        recipients = []
        for customer_id in all_customers:
            customer = self.get("customers", customer_id)
            if customer:
                recipients.append(customer)

        return recipients

    # ============= TRANSACTION FEE OPERATIONS =============

    def calculate_transaction_fee(self, transaction_amount: int, fee_percentage: float = 2.0) -> int:
        """Calculate 2% fee from transaction amount"""
        return int(transaction_amount * (fee_percentage / 100))

    def create_transaction_fee(self, transaction_id: str, transaction_amount: int, owner_id: str, store_id: str) -> str:
        """Create transaction fee record (2% of transaction)"""
        fee_amount = self.calculate_transaction_fee(transaction_amount)

        fee_data = {
            "transaction_id": transaction_id,
            "transaction_amount": transaction_amount,
            "fee_percentage": 2.0,
            "fee_amount": fee_amount,
            "owner_id": owner_id,
            "store_id": store_id
        }

        return self.create("transaction_fees", fee_data)

    def get_transaction_fees_by_owner(
        self, owner_id: str, month: int = None, year: int = None
    ) -> List[dict]:
        """Get all transaction fees for an owner, optionally filtered by month/year"""
        filters = [("owner_id", "==", owner_id)]

        fees = self.query("transaction_fees", filters=filters, order_by="-created_at")

        # Filter by month/year if provided
        if month and year:
            fees = [
                fee for fee in fees
                if isinstance(fee.get("created_at"), datetime) and
                   fee["created_at"].month == month and
                   fee["created_at"].year == year
            ]

        return fees

    def get_total_fees_by_owner(self, owner_id: str, month: int = None, year: int = None) -> int:
        """Calculate total fees for an owner"""
        fees = self.get_transaction_fees_by_owner(owner_id, month, year)
        return sum([fee.get("fee_amount", 0) for fee in fees])

    # ============= MONTHLY INVOICE OPERATIONS =============

    def generate_monthly_invoice(self, owner_id: str, month: int, year: int) -> Optional[str]:
        """
        Generate monthly invoice for owner
        Returns invoice_id or None if no transactions
        """
        from datetime import timedelta

        # Check if invoice already exists
        existing = self.query(
            "invoices",
            filters=[
                ("owner_id", "==", owner_id),
                ("month", "==", month),
                ("year", "==", year)
            ],
            limit=1
        )

        if existing:
            return existing[0]["id"]

        # Get owner
        owner = self.get("users", owner_id)
        if not owner:
            return None

        # Get all stores for owner
        stores = self.get_stores_by_owner(owner_id)
        store_ids = [store["id"] for store in stores]

        if not store_ids:
            return None

        # Get all transaction fees for this month
        fees = self.get_transaction_fees_by_owner(owner_id, month, year)

        if not fees:
            return None  # No transactions, no invoice

        # Calculate totals
        total_fee_amount = sum([fee.get("fee_amount", 0) for fee in fees])
        total_transaction_amount = sum([fee.get("transaction_amount", 0) for fee in fees])
        total_transactions = len(fees)

        # Calculate due date (15th of next month)
        invoice_date = datetime(year, month, 1)
        if month == 12:
            due_date = datetime(year + 1, 1, 15)
        else:
            due_date = datetime(year, month + 1, 15)

        # Create invoice
        invoice_data = {
            "owner_id": owner_id,
            "owner_name": owner.get("full_name", ""),
            "store_ids": store_ids,
            "month": month,
            "year": year,
            "total_transactions": total_transactions,
            "total_transaction_amount": total_transaction_amount,
            "total_fee_amount": total_fee_amount,
            "invoice_status": "pending",
            "due_date": due_date,
            "paid_at": None
        }

        return self.create("invoices", invoice_data)

    def get_invoice_by_owner_and_month(
        self, owner_id: str, month: int, year: int
    ) -> Optional[dict]:
        """Get invoice for specific owner and month"""
        invoices = self.query(
            "invoices",
            filters=[
                ("owner_id", "==", owner_id),
                ("month", "==", month),
                ("year", "==", year)
            ],
            limit=1
        )
        return invoices[0] if invoices else None

    def get_invoices_by_owner(self, owner_id: str) -> List[dict]:
        """Get all invoices for an owner"""
        return self.query("invoices", filters=[("owner_id", "==", owner_id)], order_by="-created_at")

    def mark_invoice_paid(self, invoice_id: str) -> bool:
        """Mark invoice as paid"""
        update_data = {
            "invoice_status": "paid",
            "paid_at": datetime.utcnow()
        }
        return self.update("invoices", invoice_id, update_data)

    # ============= STORE ACCESS CODE OPERATIONS =============

    def get_store_by_access_code(self, access_code: str) -> Optional[dict]:
        """Get store by access code"""
        stores = self.query("stores", filters=[("access_code", "==", access_code)], limit=1)
        return stores[0] if stores else None

    # ============= MULTI-CARD CUSTOMER OPERATIONS =============

    def create_or_add_membership(
        self,
        whatsapp_number: str,
        full_name: str,
        store_id: str,
        owner_id: str,
        email: Optional[str] = None
    ) -> tuple[str, bool]:
        """
        Multi-Card Feature: Create customer or add new merchant membership

        Returns: (customer_id, is_new_customer)
        - If customer exists: adds new membership to existing customer
        - If customer new: creates customer with first membership

        This is the KEY function for multi-tenant loyalty cards!
        """
        # Get store details
        store = self.get("stores", store_id)
        if not store:
            raise ValueError("Store not found")

        # Get owner details
        owner = self.get("users", owner_id)
        if not owner:
            raise ValueError("Owner not found")

        merchant_name = owner.get("full_name", store["name"])
        store_name = store["name"]

        # Check if customer already exists (by WhatsApp number)
        existing_customer = self.get_customer_by_whatsapp(whatsapp_number)

        if existing_customer:
            # Customer exists - check if they already have membership with this merchant
            memberships = existing_customer.get("memberships", [])

            # Check if membership with this merchant already exists
            has_membership = any(m.get("merchant_id") == owner_id for m in memberships)

            if has_membership:
                # Membership already exists - just return customer
                return (existing_customer["id"], False)

            # Add new membership
            new_membership = {
                "merchant_id": owner_id,
                "merchant_name": merchant_name,
                "store_id": store_id,
                "store_name": store_name,
                "points": 0,
                "tier": "bronze",
                "transactions_count": 0,
                "total_spent": 0,
                "joined_date": datetime.utcnow(),
                "last_visit": None
            }

            memberships.append(new_membership)

            # Update customer
            update_data = {
                "memberships": memberships,
                "total_cards": len(memberships)
            }
            self.update("customers", existing_customer["id"], update_data)

            return (existing_customer["id"], False)

        else:
            # New customer - create with first membership
            first_membership = {
                "merchant_id": owner_id,
                "merchant_name": merchant_name,
                "store_id": store_id,
                "store_name": store_name,
                "points": 0,
                "tier": "bronze",
                "transactions_count": 0,
                "total_spent": 0,
                "joined_date": datetime.utcnow(),
                "last_visit": None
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
                "last_visit": None,
                "total_cards": 1,
                "memberships": [first_membership]
            }

            # Use whatsapp_number as document ID for efficient lookup
            customer_id = self.create("customers", customer_data, doc_id=whatsapp_number)

            return (customer_id, True)

    def get_customer_memberships(self, whatsapp_number: str) -> List[dict]:
        """
        Multi-Card Feature: Get all merchant memberships for a customer
        Used for displaying carousel of loyalty cards in WhatsApp
        """
        customer = self.get_customer_by_whatsapp(whatsapp_number)
        if not customer:
            return []

        return customer.get("memberships", [])

    def update_membership_points(
        self,
        whatsapp_number: str,
        merchant_id: str,
        points_to_add: int,
        transaction_amount: int = 0
    ) -> bool:
        """
        Multi-Card Feature: Update points for specific merchant membership
        Called after transaction
        """
        customer = self.get_customer_by_whatsapp(whatsapp_number)
        if not customer:
            return False

        memberships = customer.get("memberships", [])

        # Find the specific membership
        membership_found = False
        for membership in memberships:
            if membership.get("merchant_id") == merchant_id:
                # Update membership points and stats
                membership["points"] = membership.get("points", 0) + points_to_add
                membership["transactions_count"] = membership.get("transactions_count", 0) + 1
                membership["total_spent"] = membership.get("total_spent", 0) + transaction_amount
                membership["last_visit"] = datetime.utcnow()

                # Update tier based on points
                new_tier = self.calculate_customer_tier(membership["points"])
                membership["tier"] = new_tier

                membership_found = True
                break

        if not membership_found:
            return False

        # Calculate total points across all memberships
        total_points = sum(m.get("points", 0) for m in memberships)
        total_visits = sum(m.get("transactions_count", 0) for m in memberships)
        total_spent = sum(m.get("total_spent", 0) for m in memberships)

        # Update customer global stats
        update_data = {
            "memberships": memberships,
            "total_points": total_points,
            "total_visits": total_visits,
            "total_spent": total_spent,
            "last_visit": datetime.utcnow(),
            "tier": self.calculate_customer_tier(total_points)
        }

        self.update("customers", customer["id"], update_data)
        return True

    def get_merchant_membership(self, whatsapp_number: str, merchant_id: str) -> Optional[dict]:
        """
        Multi-Card Feature: Get specific merchant membership for a customer
        """
        customer = self.get_customer_by_whatsapp(whatsapp_number)
        if not customer:
            return None

        memberships = customer.get("memberships", [])
        for membership in memberships:
            if membership.get("merchant_id") == merchant_id:
                return membership

        return None


# Singleton instance - choose based on USE_FIRESTORE setting
if settings.USE_FIRESTORE:
    db = FirestoreDB()
else:
    from .mongodb import MongoDB
    db = MongoDB()
