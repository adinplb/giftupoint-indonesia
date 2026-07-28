"""
MongoDB Database Service for GiftuPoint
Handles all database operations using Motor (async MongoDB driver)
"""

from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import MongoClient
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any
import random
import string

from ..core.config import settings


class MongoDB:
    """MongoDB database service using Motor for async operations"""
    
    def __init__(self):
        self.client: Optional[AsyncIOMotorClient] = None
        self.db = None
        self.sync_client: Optional[MongoClient] = None
        self.sync_db = None
        
    async def connect(self):
        """Connect to MongoDB"""
        try:
            mongodb_url = settings.MONGODB_URL
            database_name = settings.MONGODB_DATABASE
            
            # Async client for FastAPI
            self.client = AsyncIOMotorClient(mongodb_url)
            self.db = self.client[database_name]
            
            # Sync client for startup operations
            self.sync_client = MongoClient(mongodb_url)
            self.sync_db = self.sync_client[database_name]
            
            # Test connection
            await self.client.admin.command('ping')
            
            print("=" * 60)
            print("✅ MONGODB CONNECTED")
            print("=" * 60)
            print(f"Database: {database_name}")
            print("=" * 60)
            
            # Initialize admin user if not exists
            await self._initialize_admin_user()
            
        except Exception as e:
            print("=" * 60)
            print("❌ MONGODB CONNECTION FAILED")
            print("=" * 60)
            print(f"Error: {str(e)}")
            print("=" * 60)
            raise e
    
    async def disconnect(self):
        """Disconnect from MongoDB"""
        if self.client:
            self.client.close()
        if self.sync_client:
            self.sync_client.close()
    
    async def _initialize_admin_user(self):
        """Create admin user if not exists"""
        from ..core.security import get_password_hash
        
        admin_email = "admin@giftupoint.com"
        admin_password = "764S39oBJ9gR9D3Xgdx"
        
        # Check if admin already exists
        existing_admin = await self.db.users.find_one({"email": admin_email})
        if existing_admin:
            print("✅ Admin user already exists")
            return
        
        # Create admin user
        hashed_password = get_password_hash(admin_password)
        admin_data = {
            "user_id": self._generate_id("admin_"),
            "email": admin_email,
            "full_name": "GiftuPoint Admin",
            "role": "admin",
            "hashed_password": hashed_password,
            "is_active": True,
            "email_verified": True,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        
        await self.db.users.insert_one(admin_data)
        print("=" * 60)
        print("✅ ADMIN USER CREATED")
        print("=" * 60)
        print(f"Email: {admin_email}")
        print(f"Password: {admin_password}")
        print("=" * 60)
    
    # ==================== HELPER METHODS ====================
    
    def calculate_tier(self, points: int) -> str:
        """
        Calculate customer tier based on total points.
        
        Tier thresholds:
        - Bronze: 0-119 points
        - Silver: 120-719 points
        - Gold: 720-999 points
        - Platinum: 1000+ points
        
        Returns lowercase tier string: 'bronze', 'silver', 'gold', 'platinum'
        """
        if points >= 1000:
            return 'platinum'
        elif points >= 720:
            return 'gold'
        elif points >= 120:
            return 'silver'
        else:
            return 'bronze'
    
    def _generate_id(self, prefix: str = "") -> str:
        """Generate a unique ID with optional prefix"""
        random_part = ''.join(random.choices(string.ascii_lowercase + string.digits, k=12))
        return f"{prefix}{random_part}" if prefix else random_part
    
    def _serialize_doc(self, doc: Dict, collection: str = None) -> Dict:
        """Convert MongoDB document to JSON-serializable format and add 'id' alias"""
        if doc is None:
            return None
        if '_id' in doc:
            doc['_id'] = str(doc['_id'])
        
        # Add 'id' alias for Pydantic schema compatibility
        if collection:
            id_field = self._get_id_field(collection)
            if id_field in doc:
                doc['id'] = doc[id_field]
        else:
            # Try to infer id field from common patterns
            # IMPORTANT: customer_id must come BEFORE store_id because customer documents
            # have both fields (store_id is a legacy field)
            for field in ['user_id', 'customer_id', 'transaction_id', 
                          'reward_id', 'redemption_id', 'rule_id', 'broadcast_id', 'invoice_id', 'store_id']:
                if field in doc:
                    doc['id'] = doc[field]
                    break
        
        return doc
    
    def _get_id_field(self, collection: str) -> str:
        """Get the ID field name for a collection"""
        id_fields = {
            'users': 'user_id',
            'stores': 'store_id',
            'customers': 'customer_id',
            'transactions': 'transaction_id',
            'rewards': 'reward_id',
            'redemptions': 'redemption_id',
            'point_rules': 'rule_id',
            'broadcasts': 'broadcast_id',
            'invoices': 'invoice_id',
            'quota_balances': 'quota_balance_id',
            'quota_topups': 'topup_id',
            'quota_ledger': 'ledger_id',
            'registration_payments': 'payment_id',
            'export_records': 'export_id'
        }
        return id_fields.get(collection, 'id')

    def _get_prefix(self, collection: str) -> str:
        """Get ID prefix for a collection"""
        prefixes = {
            'users': 'user_',
            'stores': 'store_',
            'customers': 'cust_',
            'transactions': 'txn_',
            'rewards': 'rwd_',
            'redemptions': 'rdm_',
            'point_rules': 'rule_',
            'broadcasts': 'bcast_',
            'invoices': 'inv_',
            'quota_balances': 'qbal_',
            'quota_topups': 'topup_',
            'quota_ledger': 'qledger_',
            'export_records': 'export_'
        }
        return prefixes.get(collection, '')
    
    # ==================== GENERIC CRUD (Firestore-compatible) ====================
    
    async def create(self, collection: str, data: Dict) -> str:
        """Generic create - returns document ID"""
        id_field = self._get_id_field(collection)
        prefix = self._get_prefix(collection)
        
        data[id_field] = self._generate_id(prefix)
        data['created_at'] = datetime.utcnow()
        data['updated_at'] = datetime.utcnow()
        
        await self.db[collection].insert_one(data)
        return data[id_field]
    
    async def get(self, collection: str, doc_id: str) -> Optional[Dict]:
        """Generic get by ID"""
        id_field = self._get_id_field(collection)
        doc = await self.db[collection].find_one({id_field: doc_id})
        if doc:
            doc = self._serialize_doc(doc)
            # Add 'id' alias for compatibility - handle case where id_field might not exist
            if id_field in doc:
                doc['id'] = doc[id_field]
            elif '_id' in doc:
                doc['id'] = str(doc['_id'])
        return doc
    
    async def update(self, collection: str, doc_id: str, update_data: Dict) -> bool:
        """Generic update"""
        id_field = self._get_id_field(collection)
        update_data['updated_at'] = datetime.utcnow()
        result = await self.db[collection].update_one(
            {id_field: doc_id},
            {'$set': update_data}
        )
        return result.modified_count > 0
    
    async def delete(self, collection: str, doc_id: str) -> bool:
        """Generic delete"""
        id_field = self._get_id_field(collection)
        result = await self.db[collection].delete_one({id_field: doc_id})
        return result.deleted_count > 0
    
    async def query(self, collection: str, filters = None, order_by: str = None, limit: int = 100, skip: int = 0) -> List[Dict]:
        """Generic query with filters. Accepts dict or list of tuples."""
        query = {}
        
        # Handle filters - can be dict or list of tuples
        if filters:
            # If filters is a dict, use it directly as MongoDB query
            if isinstance(filters, dict):
                query = filters
            # If filters is a list, convert Firestore-style filters to MongoDB
            elif isinstance(filters, list):
                for f in filters:
                    if isinstance(f, tuple) and len(f) == 3:
                        field, op, value = f
                        if op == "==":
                            query[field] = value
                        elif op == "!=":
                            query[field] = {"$ne": value}
                        elif op == ">":
                            query[field] = {"$gt": value}
                        elif op == ">=":
                            query[field] = {"$gte": value}
                        elif op == "<":
                            query[field] = {"$lt": value}
                        elif op == "<=":
                            query[field] = {"$lte": value}
                        elif op == "in":
                            query[field] = {"$in": value}
        
        cursor = self.db[collection].find(query)
        
        # Handle sorting
        if order_by:
            if order_by.startswith("-"):
                cursor = cursor.sort(order_by[1:], -1)
            else:
                cursor = cursor.sort(order_by, 1)
        
        if skip:
            cursor = cursor.skip(skip)
        cursor = cursor.limit(limit)
        docs = await cursor.to_list(length=limit)
        
        id_field = self._get_id_field(collection)
        result = []
        for doc in docs:
            doc = self._serialize_doc(doc)
            doc['id'] = doc.get(id_field)  # Add 'id' alias
            result.append(doc)
        
        return result
    
    async def get_user_by_email(self, email: str) -> Optional[Dict]:
        """Get user by email"""
        doc = await self.db.users.find_one({'email': email.lower()})
        if doc:
            doc = self._serialize_doc(doc)
            doc['id'] = doc.get('user_id')
        return doc
    
    # ==================== USERS ====================
    
    async def create_user(self, user_data: Dict) -> Dict:
        """Create a new user"""
        user_data['user_id'] = self._generate_id('user_')
        user_data['created_at'] = datetime.utcnow()
        user_data['updated_at'] = datetime.utcnow()
        
        result = await self.db.users.insert_one(user_data)
        user_data['_id'] = str(result.inserted_id)
        user_data['id'] = user_data['user_id']  # Add 'id' alias
        return user_data
    
    async def get_user_by_id(self, user_id: str) -> Optional[Dict]:
        """Get user by ID"""
        doc = await self.db.users.find_one({'user_id': user_id})
        if doc:
            doc = self._serialize_doc(doc)
            doc['id'] = doc.get('user_id')
        return doc
    
    async def update_user(self, user_id: str, update_data: Dict) -> bool:
        """Update user data"""
        update_data['updated_at'] = datetime.utcnow()
        result = await self.db.users.update_one(
            {'user_id': user_id},
            {'$set': update_data}
        )
        return result.modified_count > 0
    
    # ==================== STORES ====================
    
    async def create_store(self, store_data: Dict) -> Dict:
        """Create a new store"""
        store_data['store_id'] = self._generate_id('store_')
        store_data['created_at'] = datetime.utcnow()
        store_data['updated_at'] = datetime.utcnow()
        
        if 'access_code' not in store_data:
            store_data['access_code'] = ''.join(random.choices(string.ascii_uppercase + string.digits, k=8))
        
        result = await self.db.stores.insert_one(store_data)
        store_data['_id'] = str(result.inserted_id)
        store_data['id'] = store_data['store_id']  # Add id alias
        return store_data
    
    async def get_store_by_id(self, store_id: str) -> Optional[Dict]:
        """Get store by ID"""
        doc = await self.db.stores.find_one({'store_id': store_id})
        return self._serialize_doc(doc)
    
    async def get_store_by_access_code(self, access_code: str) -> Optional[Dict]:
        """Get store by access code"""
        doc = await self.db.stores.find_one({'access_code': access_code})
        return self._serialize_doc(doc)
    
    async def get_store_by_name(self, name: str) -> Optional[Dict]:
        """Get store by name (case-insensitive)"""
        doc = await self.db.stores.find_one({'name': {'$regex': f'^{name}$', '$options': 'i'}})
        return self._serialize_doc(doc)
    
    async def get_stores_by_owner(self, owner_id: str) -> List[Dict]:
        """Get all stores owned by a user"""
        cursor = self.db.stores.find({'owner_id': owner_id})
        stores = await cursor.to_list(length=100)
        return [self._serialize_doc(s) for s in stores]
    
    async def update_store(self, store_id: str, update_data: Dict) -> bool:
        """Update store data"""
        update_data['updated_at'] = datetime.utcnow()
        result = await self.db.stores.update_one(
            {'store_id': store_id},
            {'$set': update_data}
        )
        return result.modified_count > 0
    
    async def delete_store(self, store_id: str) -> bool:
        """Delete a store"""
        result = await self.db.stores.delete_one({'store_id': store_id})
        return result.deleted_count > 0
    
    # ==================== CUSTOMERS ====================
    
    async def create_customer(self, customer_data: Dict) -> Dict:
        """Create a new customer"""
        customer_data['customer_id'] = self._generate_id('cust_')
        customer_data['created_at'] = datetime.utcnow()
        customer_data['updated_at'] = datetime.utcnow()
        customer_data['total_points'] = customer_data.get('total_points', 0)
        customer_data['total_transactions'] = customer_data.get('total_transactions', 0)
        
        result = await self.db.customers.insert_one(customer_data)
        customer_data['_id'] = str(result.inserted_id)
        customer_data['id'] = customer_data['customer_id']  # Add id alias
        return customer_data
    
    async def get_customer_by_id(self, customer_id: str) -> Optional[Dict]:
        """Get customer by ID"""
        doc = await self.db.customers.find_one({'customer_id': customer_id})
        return self._serialize_doc(doc)
    
    async def get_customer_by_phone(self, phone: str, store_id: str) -> Optional[Dict]:
        """Get customer by phone number and store"""
        doc = await self.db.customers.find_one({'phone': phone, 'store_id': store_id})
        return self._serialize_doc(doc)
    
    async def get_customers_by_store(self, store_id: str, skip: int = 0, limit: int = 20) -> List[Dict]:
        """Get all customers for a store with pagination (supports multi-card memberships)"""
        # Search in both legacy store_id field AND memberships array
        cursor = self.db.customers.find({
            '$or': [
                {'store_id': store_id},
                {'memberships.store_id': store_id}
            ]
        }).skip(skip).limit(limit).sort('created_at', -1)
        customers = await cursor.to_list(length=limit)
        return [self._serialize_doc(c) for c in customers]
    
    async def count_customers_by_store(self, store_id: str) -> int:
        """Count customers for a store (supports multi-card memberships)"""
        return await self.db.customers.count_documents({
            '$or': [
                {'store_id': store_id},
                {'memberships.store_id': store_id}
            ]
        })
    
    async def update_customer(self, customer_id: str, update_data: Dict) -> bool:
        """Update customer data"""
        update_data['updated_at'] = datetime.utcnow()
        result = await self.db.customers.update_one(
            {'customer_id': customer_id},
            {'$set': update_data}
        )
        return result.modified_count > 0
    
    async def update_customer_points(self, customer_id: str, points_delta: int) -> bool:
        """Update customer points (increment/decrement) - legacy field"""
        result = await self.db.customers.update_one(
            {'customer_id': customer_id},
            {
                '$inc': {'total_points': points_delta},
                '$set': {'updated_at': datetime.utcnow()}
            }
        )
        return result.modified_count > 0
    
    async def update_membership_points(self, customer_id: str, store_id: str, points_delta: int) -> bool:
        """Update customer's membership points for a specific store (multi-card system)
        Also updates the tier based on new point total.
        """
        # First, get the current points to calculate new tier
        customer = await self.db.customers.find_one({
            'customer_id': customer_id,
            'memberships.store_id': store_id
        })
        
        if not customer:
            return False
        
        # Find the specific membership
        membership = next((m for m in customer.get('memberships', []) if m.get('store_id') == store_id), None)
        if not membership:
            return False
        
        current_points = membership.get('total_points', 0)
        new_points = max(0, current_points + points_delta)  # Ensure points don't go negative
        new_tier = self.calculate_tier(new_points)
        
        # Update the specific membership's points and tier
        result = await self.db.customers.update_one(
            {
                'customer_id': customer_id,
                'memberships.store_id': store_id
            },
            {
                '$set': {
                    'memberships.$.total_points': new_points,
                    'memberships.$.tier': new_tier,
                    'updated_at': datetime.utcnow()
                }
            }
        )
        return result.modified_count > 0
    
    async def delete_customer(self, customer_id: str) -> bool:
        """Delete a customer"""
        result = await self.db.customers.delete_one({'customer_id': customer_id})
        return result.deleted_count > 0
    
    async def create_or_add_membership(
        self, 
        whatsapp_number: str, 
        full_name: str, 
        store_id: str, 
        owner_id: str,
        email: Optional[str] = None,
        initial_points: int = 0
    ) -> tuple:
        """
        MULTI-CARD FEATURE: Create customer or add new membership
        
        Flow:
        1. Search for existing customer by whatsapp_number
        2. If exists → Check if already has membership for this store
           - If has membership → raise error (already registered)
           - If no membership → add new membership
        3. If not exists → Create new customer with first membership
        
        Returns: (customer_id, is_new_customer)
        """
        # Search for existing customer by phone
        existing_customer = await self.db.customers.find_one({
            'whatsapp_number': whatsapp_number
        })
        
        if existing_customer:
            # Handle legacy customers without customer_id
            cust_id = existing_customer.get('customer_id') or str(existing_customer.get('_id'))
            
            # Customer exists - check if already has membership for this store
            memberships = existing_customer.get('memberships', [])
            
            # Check for existing membership at this store
            for m in memberships:
                if m.get('store_id') == store_id:
                    # Already a member at this store
                    raise ValueError(f"Customer already registered at this store")
            
            # Add new membership for this store with initial points
            new_membership = {
                'store_id': store_id,
                'owner_id': owner_id,
                'full_name': full_name,  # Store name per membership (can differ per store)
                'total_points': initial_points,
                'total_transactions': 1,  # Registration counts as first transaction
                'joined_at': datetime.utcnow()
            }
            
            # Update using _id for reliability
            await self.db.customers.update_one(
                {'_id': existing_customer['_id']},
                {
                    '$push': {'memberships': new_membership},
                    '$set': {
                        'updated_at': datetime.utcnow(),
                        'customer_id': cust_id  # Ensure customer_id is set
                    }
                }
            )
            
            return (cust_id, False)
        
        else:
            # New customer - create with first membership and initial points
            customer_id = self._generate_id('cust_')
            
            first_membership = {
                'store_id': store_id,
                'owner_id': owner_id,
                'full_name': full_name,  # Store name per membership
                'total_points': initial_points,
                'total_transactions': 1,  # Registration counts as first transaction
                'joined_at': datetime.utcnow()
            }
            
            customer_data = {
                'customer_id': customer_id,
                'whatsapp_number': whatsapp_number,
                'full_name': full_name,
                'email': email,
                'memberships': [first_membership],
                # Legacy fields for backward compatibility
                'store_id': store_id,
                'owner_id': owner_id,
                'total_points': initial_points,
                'total_transactions': 1,  # Registration counts as first transaction
                'created_at': datetime.utcnow(),
                'updated_at': datetime.utcnow()
            }
            
            await self.db.customers.insert_one(customer_data)
            
            return (customer_id, True)
    
    async def get_customer_by_whatsapp(self, whatsapp_number: str) -> Optional[Dict]:
        """Get customer by WhatsApp number (across all stores)"""
        doc = await self.db.customers.find_one({'whatsapp_number': whatsapp_number})
        return self._serialize_doc(doc)
    
    # ==================== TRANSACTIONS ====================
    
    async def create_transaction(self, transaction_data: Dict) -> Dict:
        """Create a new transaction"""
        transaction_data['transaction_id'] = self._generate_id('txn_')
        transaction_data['created_at'] = datetime.utcnow()
        
        result = await self.db.transactions.insert_one(transaction_data)
        transaction_data['_id'] = str(result.inserted_id)
        transaction_data['id'] = transaction_data['transaction_id']  # Add id alias
        
        if 'customer_id' in transaction_data:
            # Update customer-level totals
            await self.db.customers.update_one(
                {'customer_id': transaction_data['customer_id']},
                {
                    '$inc': {
                        'total_points': transaction_data.get('points_earned', 0),
                        'total_transactions': 1
                    },
                    '$set': {'updated_at': datetime.utcnow()}
                }
            )
            
            # Also update the membership-level totals for the specific store
            if 'store_id' in transaction_data:
                await self.db.customers.update_one(
                    {
                        'customer_id': transaction_data['customer_id'],
                        'memberships.store_id': transaction_data['store_id']
                    },
                    {
                        '$inc': {
                            'memberships.$.total_transactions': 1,
                            'memberships.$.total_points': transaction_data.get('points_earned', 0)
                        },
                        '$set': {
                            'memberships.$.last_visit': datetime.utcnow()
                        }
                    }
                )
        
        return transaction_data
    
    async def create_initial_transaction(self, transaction_data: Dict) -> Dict:
        """
        Create a transaction record for initial member registration.
        This is called when a customer is created with initial points.
        Unlike create_transaction, this does NOT update customer points
        because they were already set during create_or_add_membership.
        """
        transaction_data['transaction_id'] = self._generate_id('txn_')
        transaction_data['created_at'] = datetime.utcnow()
        
        result = await self.db.transactions.insert_one(transaction_data)
        transaction_data['_id'] = str(result.inserted_id)
        transaction_data['id'] = transaction_data['transaction_id']
        
        # Note: We do NOT update customer points here because they were
        # already set during create_or_add_membership. This is just to
        # create a transaction record for the owner's dashboard.
        
        return transaction_data
    
    async def get_transaction_by_id(self, transaction_id: str) -> Optional[Dict]:
        """Get transaction by ID"""
        doc = await self.db.transactions.find_one({'transaction_id': transaction_id})
        return self._serialize_doc(doc)
    
    async def get_transactions_by_store(self, store_id: str, skip: int = 0, limit: int = 20) -> List[Dict]:
        """Get transactions for a store"""
        cursor = self.db.transactions.find({'store_id': store_id}).skip(skip).limit(limit).sort('created_at', -1)
        transactions = await cursor.to_list(length=limit)
        return [self._serialize_doc(t) for t in transactions]
    
    async def get_transactions_by_customer(self, customer_id: str, skip: int = 0, limit: int = 20) -> List[Dict]:
        """Get transactions for a customer"""
        cursor = self.db.transactions.find({'customer_id': customer_id}).skip(skip).limit(limit).sort('created_at', -1)
        transactions = await cursor.to_list(length=limit)
        return [self._serialize_doc(t) for t in transactions]
    
    async def get_customer_transactions(self, customer_id: str, store_id: str = None, limit: int = 50) -> List[Dict]:
        """
        Get transaction history for a specific customer
        
        Args:
            customer_id: Customer ID
            store_id: Optional store ID to filter transactions
            limit: Maximum number of transactions to return
            
        Returns:
            List of transaction documents
        """
        query = {'customer_id': customer_id}
        if store_id:
            query['store_id'] = store_id
        
        cursor = self.db.transactions.find(query).sort('created_at', -1).limit(limit)
        transactions = await cursor.to_list(length=limit)
        
        result = []
        for t in transactions:
            doc = self._serialize_doc(t, "transactions")
            # Add id alias
            if 'transaction_id' in doc:
                doc['id'] = doc['transaction_id']
            result.append(doc)
        
        return result
    
    async def count_transactions_by_store(self, store_id: str) -> int:
        """Count transactions for a store"""
        return await self.db.transactions.count_documents({'store_id': store_id})
    
    async def calculate_points_from_transaction(
        self, 
        transaction_amount: float, 
        store_id: str, 
        owner_id: str,
        customer_total_points: int = 0,
        customer_tier: str = 'BRONZE'
    ) -> tuple:
        """
        Calculate points earned from a transaction.
        Simple formula: 1 point per 10,000 Rupiah
        Examples: 24K = 2 points, 45K = 4 points, 65K = 6 points
        Returns (points_earned, applied_rule_id)
        """
        # Simple calculation: floor(amount / 10000)
        points = int(transaction_amount // 10000)
        return (max(0, points), None)
    
    async def get_owner_billing_status(self, owner_id: str) -> str:
        """Get owner's billing status (trial, trial_expired, suspended, active)"""
        owner = await self.get_user_by_id(owner_id)
        if not owner:
            return "trial"  # Default to trial if not found
        return owner.get("billing_status", "trial")
    
    async def calculate_transaction_fee(self, transaction_amount: float, owner_id: str = None) -> float:
        """
        Calculate transaction fee based on billing status
        - TRIAL: 0% fee (free trial)
        - ACTIVE: 5% fee
        - TRIAL_EXPIRED/SUSPENDED: 0% (no fee during suspended state)
        """
        if owner_id:
            billing_status = await self.get_owner_billing_status(owner_id)
            if billing_status != "active":
                return 0  # No fee for trial or suspended accounts
        
        return int(transaction_amount * 0.05)
    
    async def create_transaction_fee(
        self,
        transaction_id: str,
        transaction_amount: float,
        owner_id: str,
        store_id: str
    ) -> Dict:
        """Create a transaction fee record based on billing status"""
        # Get billing status and calculate fee accordingly
        billing_status = await self.get_owner_billing_status(owner_id)
        
        if billing_status == "active":
            fee_amount = int(transaction_amount * 0.05)
            fee_percentage = 5.0
        else:
            # Trial or suspended - no fee
            fee_amount = 0
            fee_percentage = 0.0
        
        fee_data = {
            'fee_id': self._generate_id('fee_'),
            'transaction_id': transaction_id,
            'transaction_amount': transaction_amount,
            'fee_amount': fee_amount,
            'fee_percentage': fee_percentage,
            'billing_status': billing_status,  # Track which status was used
            'owner_id': owner_id,
            'store_id': store_id,
            'status': 'pending',
            'created_at': datetime.utcnow()
        }
        
        await self.db.transaction_fees.insert_one(fee_data)
        return fee_data
    
    # ==================== BILLING STATUS MANAGEMENT ====================
    
    async def activate_merchant_billing(self, owner_id: str, admin_id: str) -> Dict:
        """
        Admin activates merchant billing - changes status from TRIAL/TRIAL_EXPIRED to ACTIVE
        After activation, 5% fee applies to all transactions
        """
        update_data = {
            'billing_status': 'active',
            'activated_at': datetime.utcnow(),
            'activated_by': admin_id,
            'is_suspended': False,
            'suspended_at': None,
            'suspended_by': None,
            'updated_at': datetime.utcnow()
        }
        
        await self.db.users.update_one(
            {'user_id': owner_id},
            {'$set': update_data}
        )
        
        return await self.get_user_by_id(owner_id)
    
    async def suspend_merchant_billing(self, owner_id: str, admin_id: str = None, reason: str = "trial_expired") -> Dict:
        """
        Suspend merchant - can be called by admin or auto-expiry
        """
        update_data = {
            'billing_status': 'suspended',
            'is_suspended': True,
            'suspended_at': datetime.utcnow(),
            'updated_at': datetime.utcnow()
        }
        
        if admin_id:
            update_data['suspended_by'] = admin_id
        if reason:
            update_data['suspension_reason'] = reason
        
        await self.db.users.update_one(
            {'user_id': owner_id},
            {'$set': update_data}
        )
        
        return await self.get_user_by_id(owner_id)
    
    async def expire_trial(self, owner_id: str) -> Dict:
        """Mark trial as expired (auto-called after 14 days)"""
        update_data = {
            'billing_status': 'trial_expired',
            'is_suspended': True,
            'suspended_at': datetime.utcnow(),
            'suspension_reason': 'trial_expired',
            'updated_at': datetime.utcnow()
        }
        
        await self.db.users.update_one(
            {'user_id': owner_id},
            {'$set': update_data}
        )
        
        return await self.get_user_by_id(owner_id)
    
    async def get_expired_trials(self) -> List[Dict]:
        """Get all owners with expired trials that need to be suspended"""
        now = datetime.utcnow()
        cursor = self.db.users.find({
            'role': 'owner',
            'billing_status': 'trial',
            'trial_expires_at': {'$lte': now}
        })
        return await cursor.to_list(length=1000)
    
    async def get_all_owners_with_billing_info(self) -> List[Dict]:
        """Get all owners with their billing status for admin dashboard"""
        cursor = self.db.users.find({'role': 'owner'}).sort('created_at', -1)
        owners = await cursor.to_list(length=1000)
        return [self._serialize_doc(o) for o in owners]

    # ==================== QUOTA / TOKEN BILLING ====================
    # Replaces the legacy 5%-fee model above. 1 quota token = 1 successful transaction cycle.

    def get_quota_status_reason(self, quota_balance: int, quota_expires_at: Optional[datetime] = None) -> str:
        """Map a balance + expiry to a status reason code.
        "kritis" whenever EITHER leg is low — token balance <=10 OR active period <=7 days
        remaining — since each condition independently stops the merchant from operating
        normally (token exhaustion halts WhatsApp notifications; expiry halts everything
        regardless of leftover tokens). The reason code lets callers show the right message:
        - "exhausted": balance is already at/below zero
        - "token_low": only the token leg is low (plenty of active days left)
        - "expiry_soon": only the days-remaining leg is low (plenty of tokens left)
        - "both": both legs are low
        - "aman": neither leg is low
        """
        from ..core.config import QUOTA_STATUS_LOW_THRESHOLD, QUOTA_STATUS_LOW_DAYS
        if quota_balance <= 0:
            return "exhausted"
        token_low = quota_balance <= QUOTA_STATUS_LOW_THRESHOLD
        days_remaining = (
            (quota_expires_at - datetime.utcnow()).total_seconds() / 86400
            if quota_expires_at is not None else None
        )
        days_low = days_remaining is not None and days_remaining <= QUOTA_STATUS_LOW_DAYS
        if token_low and days_low:
            return "both"
        if token_low:
            return "token_low"
        if days_low:
            return "expiry_soon"
        return "aman"

    def get_quota_status_label(self, quota_balance: int, quota_expires_at: Optional[datetime] = None) -> str:
        """Map a balance + expiry to its status band: aman (green) / kritis (red).
        "kritis" when EITHER the token balance is low (<=10) OR the active period is
        about to end (<=7 days remaining) — either condition alone independently warrants
        a top-up prompt (see get_quota_status_reason for which one).
        """
        reason = self.get_quota_status_reason(quota_balance, quota_expires_at)
        return "aman" if reason == "aman" else "kritis"

    async def get_quota_balance(self, owner_id: str) -> Dict:
        """Get (or lazily create) an owner's quota balance document."""
        doc = await self.db.quota_balances.find_one({'owner_id': owner_id})
        if not doc:
            doc = {
                'quota_balance_id': self._generate_id('qbal_'),
                'owner_id': owner_id,
                'quota_balance': 0,
                'quota_plan': None,
                'quota_expires_at': None,
                'last_topup_at': None,
                'created_at': datetime.utcnow(),
                'updated_at': datetime.utcnow()
            }
            await self.db.quota_balances.insert_one(dict(doc))
        doc = self._serialize_doc(doc, 'quota_balances')
        reason = self.get_quota_status_reason(doc.get('quota_balance', 0), doc.get('quota_expires_at'))
        doc['status'] = "aman" if reason == "aman" else "kritis"
        doc['status_reason'] = reason
        return doc

    async def set_preferred_plan(self, owner_id: str, plan_id: Optional[str]) -> Dict:
        """Record the plan an owner selected during registration/survey, without granting quota."""
        await self.get_quota_balance(owner_id)  # ensure doc exists
        await self.db.quota_balances.update_one(
            {'owner_id': owner_id},
            {'$set': {'quota_plan': plan_id, 'updated_at': datetime.utcnow()}}
        )
        return await self.get_quota_balance(owner_id)

    async def _write_quota_ledger(
        self, owner_id: str, delta: int, balance_after: int, reason: str,
        description: str, related_id: Optional[str] = None, created_by: Optional[str] = None
    ) -> Dict:
        entry = {
            'ledger_id': self._generate_id('qledger_'),
            'owner_id': owner_id,
            'delta': delta,
            'balance_after': balance_after,
            'reason': reason,
            'description': description,
            'related_id': related_id,
            'created_by': created_by,
            'created_at': datetime.utcnow()
        }
        await self.db.quota_ledger.insert_one(dict(entry))
        return self._serialize_doc(entry, 'quota_ledger')

    async def deduct_quota(
        self, owner_id: str, amount: int, reason: str, description: str,
        related_id: Optional[str] = None, created_by: Optional[str] = None,
        require_active_period: bool = True
    ) -> Dict:
        """
        Atomically deduct `amount` tokens from an owner's balance.
        Hard-blocks at zero: raises ValueError if the balance is insufficient, so callers
        (transactions.py / rewards.py) can turn that into an HTTP 402/403 without a race window
        between the balance check and the deduction (the $gte guard is enforced by MongoDB itself).

        `require_active_period` (default True) also blocks the deduction once quota_expires_at
        has lapsed, even if tokens remain — a merchant whose active period ended must not keep
        consuming quota. This mirrors require_quota_available's pre-check as a second, atomic
        line of defense against the same race window. Admin manual corrections (quota.py
        admin_adjust_quota) pass require_active_period=False since those must always succeed
        regardless of the merchant's plan state.
        """
        await self.get_quota_balance(owner_id)  # ensure doc exists
        query = {'owner_id': owner_id, 'quota_balance': {'$gte': amount}}
        if require_active_period:
            query['quota_expires_at'] = {'$gt': datetime.utcnow()}
        result = await self.db.quota_balances.find_one_and_update(
            query,
            {'$inc': {'quota_balance': -amount}, '$set': {'updated_at': datetime.utcnow()}},
            return_document=True
        )
        if not result:
            current = await self.get_quota_balance(owner_id)
            if require_active_period and current.get('quota_balance', 0) >= amount:
                raise ValueError("Masa aktif paket Anda telah berakhir. Silakan top-up kuota untuk memperpanjang.")
            raise ValueError(
                f"Kuota tidak cukup. Sisa kuota: {current.get('quota_balance', 0)}, dibutuhkan: {amount}"
            )
        new_balance = result['quota_balance']
        await self._write_quota_ledger(
            owner_id=owner_id, delta=-amount, balance_after=new_balance,
            reason=reason, description=description, related_id=related_id, created_by=created_by
        )
        doc = self._serialize_doc(result, 'quota_balances')
        reason = self.get_quota_status_reason(new_balance, result.get('quota_expires_at'))
        doc['status'] = "aman" if reason == "aman" else "kritis"
        doc['status_reason'] = reason
        return doc

    async def credit_quota(
        self, owner_id: str, amount: int, plan_id: Optional[str] = None,
        active_days: Optional[int] = None, reason: str = "topup",
        description: str = "Top-up kuota", related_id: Optional[str] = None,
        created_by: Optional[str] = None
    ) -> Dict:
        """Credit `amount` tokens to an owner's balance (top-up verification or admin adjustment).
        If `active_days` is given, the new expiry extends from whichever is later — the owner's
        existing (still-active) quota_expires_at, or now — so an unexpired plan's remaining time
        is never shortened or lost by topping up.
        """
        current = await self.get_quota_balance(owner_id)  # ensure doc exists, read existing expiry
        update_data = {'updated_at': datetime.utcnow()}
        if plan_id is not None:
            update_data['quota_plan'] = plan_id
        if active_days is not None:
            existing_expiry = current.get('quota_expires_at')
            now = datetime.utcnow()
            base = existing_expiry if existing_expiry and existing_expiry > now else now
            update_data['quota_expires_at'] = base + timedelta(days=active_days)
        if reason == "topup":
            update_data['last_topup_at'] = datetime.utcnow()

        result = await self.db.quota_balances.find_one_and_update(
            {'owner_id': owner_id},
            {'$inc': {'quota_balance': amount}, '$set': update_data},
            return_document=True
        )
        new_balance = result['quota_balance']
        await self._write_quota_ledger(
            owner_id=owner_id, delta=amount, balance_after=new_balance,
            reason=reason, description=description, related_id=related_id, created_by=created_by
        )
        doc = self._serialize_doc(result, 'quota_balances')
        reason = self.get_quota_status_reason(new_balance, result.get('quota_expires_at'))
        doc['status'] = "aman" if reason == "aman" else "kritis"
        doc['status_reason'] = reason
        return doc

    async def get_quota_ledger(self, owner_id: str, limit: int = 50, skip: int = 0) -> List[Dict]:
        """Paginated quota ledger history for an owner, newest first."""
        cursor = self.db.quota_ledger.find({'owner_id': owner_id}).sort('created_at', -1).skip(skip).limit(limit)
        entries = await cursor.to_list(length=limit)
        return [self._serialize_doc(e, 'quota_ledger') for e in entries]

    async def create_quota_topup(self, owner_id: str, plan: Dict, payment_method: str) -> Dict:
        """Create a pending top-up request for a plan (price/quota resolved server-side from PRICING_PLANS)."""
        topup_data = {
            'topup_id': self._generate_id('topup_'),
            'owner_id': owner_id,
            'plan_id': plan['id'],
            'quota': plan['quota'],
            'amount': plan['price'],
            'active_days': plan.get('active_days'),
            'payment_method': payment_method,
            'status': 'pending',
            'payment_proof': None,
            'rejection_reason': None,
            'verified_at': None,
            'created_at': datetime.utcnow(),
            'updated_at': datetime.utcnow()
        }
        await self.db.quota_topups.insert_one(dict(topup_data))
        return self._serialize_doc(topup_data, 'quota_topups')

    async def get_quota_topup(self, topup_id: str) -> Optional[Dict]:
        return await self.get('quota_topups', topup_id)

    async def upload_quota_topup_proof(self, topup_id: str, file_name: str, file_url: str) -> Optional[Dict]:
        await self.db.quota_topups.update_one(
            {'topup_id': topup_id},
            {'$set': {
                'payment_proof': {'file_name': file_name, 'file_url': file_url, 'uploaded_at': datetime.utcnow()},
                'status': 'paid',
                'updated_at': datetime.utcnow()
            }}
        )
        return await self.get_quota_topup(topup_id)

    async def verify_quota_topup(self, topup_id: str, admin_id: str) -> Optional[Dict]:
        """Admin verifies a top-up payment: marks it verified and credits the owner's quota."""
        topup = await self.get_quota_topup(topup_id)
        if not topup or topup.get('status') == 'verified':
            return topup

        await self.db.quota_topups.update_one(
            {'topup_id': topup_id},
            {'$set': {'status': 'verified', 'verified_at': datetime.utcnow(), 'verified_by': admin_id, 'updated_at': datetime.utcnow()}}
        )

        await self.credit_quota(
            owner_id=topup['owner_id'],
            amount=topup['quota'],
            plan_id=topup['plan_id'],
            active_days=topup.get('active_days'),
            reason='topup',
            description=f"Top-up paket {topup['plan_id']} terverifikasi",
            related_id=topup_id,
            created_by=admin_id
        )
        return await self.get_quota_topup(topup_id)

    async def reject_quota_topup(self, topup_id: str, admin_id: str, reason: str) -> Optional[Dict]:
        await self.db.quota_topups.update_one(
            {'topup_id': topup_id},
            {'$set': {
                'status': 'rejected', 'rejection_reason': reason,
                'rejected_by': admin_id, 'updated_at': datetime.utcnow()
            }}
        )
        return await self.get_quota_topup(topup_id)

    async def get_quota_topups(self, status: Optional[str] = None, owner_id: Optional[str] = None, limit: int = 100) -> List[Dict]:
        query = {}
        if status:
            query['status'] = status
        if owner_id:
            query['owner_id'] = owner_id
        cursor = self.db.quota_topups.find(query).sort('created_at', -1).limit(limit)
        topups = await cursor.to_list(length=limit)
        return [self._serialize_doc(t, 'quota_topups') for t in topups]

    # ==================== REGISTRATION PAYMENTS (first-time paid signup, pre-login) ====================
    # Same pending -> uploaded -> verified/rejected lifecycle as quota_topups above, but for the
    # one-time payment made during owner registration itself (before the account can log in).

    async def create_registration_payment(self, owner_id: str, store_id: str, plan: Dict) -> Dict:
        """Create a pending registration payment for the plan selected during signup."""
        payment_data = {
            'payment_id': self._generate_id('regpay_'),
            'owner_id': owner_id,
            'store_id': store_id,
            'plan_id': plan['id'],
            'quota': plan['quota'],
            'amount': plan['price'],
            'active_days': plan.get('active_days'),
            'payment_method': 'bank_transfer',
            'status': 'pending',
            'payment_proof': None,
            'rejection_reason': None,
            'verified_at': None,
            'created_at': datetime.utcnow(),
            'updated_at': datetime.utcnow()
        }
        await self.db.registration_payments.insert_one(dict(payment_data))
        return self._serialize_doc(payment_data, 'registration_payments')

    async def get_registration_payment(self, payment_id: str) -> Optional[Dict]:
        return await self.get('registration_payments', payment_id)

    async def get_registration_payment_by_owner(self, owner_id: str) -> Optional[Dict]:
        doc = await self.db.registration_payments.find_one({'owner_id': owner_id})
        return self._serialize_doc(doc, 'registration_payments') if doc else None

    async def upload_registration_payment_proof(self, payment_id: str, file_name: str, file_url: str) -> Optional[Dict]:
        await self.db.registration_payments.update_one(
            {'payment_id': payment_id},
            {'$set': {
                'payment_proof': {'file_name': file_name, 'file_url': file_url, 'uploaded_at': datetime.utcnow()},
                'status': 'paid',
                'updated_at': datetime.utcnow()
            }}
        )
        return await self.get_registration_payment(payment_id)

    async def verify_registration_payment(self, payment_id: str, admin_id: str) -> Optional[Dict]:
        """Admin verifies a registration payment: activates the owner's login and credits quota."""
        payment = await self.get_registration_payment(payment_id)
        if not payment or payment.get('status') == 'verified':
            return payment

        await self.db.registration_payments.update_one(
            {'payment_id': payment_id},
            {'$set': {'status': 'verified', 'verified_at': datetime.utcnow(), 'verified_by': admin_id, 'updated_at': datetime.utcnow()}}
        )

        await self.db.users.update_one(
            {'user_id': payment['owner_id']},
            {'$set': {'payment_verified': True}}
        )

        await self.credit_quota(
            owner_id=payment['owner_id'],
            amount=payment['quota'],
            plan_id=payment['plan_id'],
            active_days=payment.get('active_days'),
            reason='topup',
            description=f"Pembayaran registrasi paket {payment['plan_id']} terverifikasi",
            related_id=payment_id,
            created_by=admin_id
        )

        return await self.get_registration_payment(payment_id)

    async def reject_registration_payment(self, payment_id: str, admin_id: str, reason: str) -> Optional[Dict]:
        await self.db.registration_payments.update_one(
            {'payment_id': payment_id},
            {'$set': {
                'status': 'rejected', 'rejection_reason': reason,
                'rejected_by': admin_id, 'updated_at': datetime.utcnow()
            }}
        )
        return await self.get_registration_payment(payment_id)

    async def get_registration_payments(self, status: Optional[str] = None, limit: int = 100) -> List[Dict]:
        query = {}
        if status:
            query['status'] = status
        cursor = self.db.registration_payments.find(query).sort('created_at', -1).limit(limit)
        payments = await cursor.to_list(length=limit)
        return [self._serialize_doc(p, 'registration_payments') for p in payments]

    # ==================== REWARDS ====================
    
    async def create_reward(self, reward_data: Dict) -> Dict:
        """Create a new reward"""
        reward_data['reward_id'] = self._generate_id('rwd_')
        reward_data['created_at'] = datetime.utcnow()
        reward_data['updated_at'] = datetime.utcnow()
        reward_data['is_active'] = reward_data.get('is_active', True)
        
        result = await self.db.rewards.insert_one(reward_data)
        reward_data['_id'] = str(result.inserted_id)
        reward_data['id'] = reward_data['reward_id']  # Add id alias
        return reward_data
    
    async def get_reward_by_id(self, reward_id: str) -> Optional[Dict]:
        """Get reward by ID"""
        doc = await self.db.rewards.find_one({'reward_id': reward_id})
        return self._serialize_doc(doc)
    
    async def get_rewards_by_store(self, store_id: str, active_only: bool = False) -> List[Dict]:
        """Get rewards for a store (including owner-level rewards without store_id)"""
        # First get the store to find owner_id
        store = await self.db.stores.find_one({'store_id': store_id})
        owner_id = store.get('owner_id') if store else None
        
        # Build query to get rewards:
        # 1. Rewards with this specific store_id, OR
        # 2. Rewards with no store_id but matching owner_id (owner-level rewards)
        if owner_id:
            query = {
                '$or': [
                    {'store_id': store_id},
                    {'store_id': None, 'owner_id': owner_id},
                    {'store_id': {'$exists': False}, 'owner_id': owner_id}
                ]
            }
        else:
            query = {'store_id': store_id}
        
        if active_only:
            query['is_active'] = True
        
        print(f"[DEBUG] get_rewards_by_store query: {query}")
        cursor = self.db.rewards.find(query).sort('points_required', 1)
        rewards = await cursor.to_list(length=100)
        print(f"[DEBUG] get_rewards_by_store results: {[r.get('name') for r in rewards]}")
        
        # Filter by date validity if active_only
        if active_only:
            now = datetime.utcnow()
            filtered_rewards = []
            for r in rewards:
                valid_from = r.get("valid_from")
                valid_until = r.get("valid_until")
                
                # Parse valid_from if it's a string
                if valid_from and isinstance(valid_from, str):
                    try:
                        valid_from = valid_from.replace('Z', '').replace('+00:00', '')
                        if 'T' in valid_from:
                            valid_from = datetime.fromisoformat(valid_from)
                        else:
                            valid_from = datetime.strptime(valid_from, '%Y-%m-%d')
                    except:
                        valid_from = None
                
                # Parse valid_until if it's a string
                if valid_until and isinstance(valid_until, str):
                    try:
                        valid_until = valid_until.replace('Z', '').replace('+00:00', '')
                        if 'T' in valid_until:
                            valid_until = datetime.fromisoformat(valid_until)
                        else:
                            valid_until = datetime.strptime(valid_until, '%Y-%m-%d')
                    except:
                        valid_until = None
                
                # Skip if not yet started
                if valid_from and isinstance(valid_from, datetime) and now < valid_from:
                    continue
                
                # Skip if expired (compare to end of day)
                if valid_until and isinstance(valid_until, datetime):
                    end_of_day = valid_until.replace(hour=23, minute=59, second=59)
                    if now > end_of_day:
                        continue
                
                filtered_rewards.append(r)
            
            rewards = filtered_rewards
        
        return [self._serialize_doc(r) for r in rewards]
    
    async def update_reward(self, reward_id: str, update_data: Dict) -> bool:
        """Update reward data"""
        update_data['updated_at'] = datetime.utcnow()
        result = await self.db.rewards.update_one(
            {'reward_id': reward_id},
            {'$set': update_data}
        )
        return result.modified_count > 0
    
    async def delete_reward(self, reward_id: str) -> bool:
        """Delete a reward"""
        result = await self.db.rewards.delete_one({'reward_id': reward_id})
        return result.deleted_count > 0
    
    # ==================== REDEMPTIONS ====================
    
    def _generate_redemption_code(self, length: int = 6) -> str:
        """Generate a unique alphanumeric redemption code"""
        characters = string.ascii_uppercase + string.digits
        return ''.join(random.choices(characters, k=length))
    
    async def create_redemption(self, redemption_data: Dict) -> Dict:
        """Create a new redemption"""
        redemption_data['redemption_id'] = self._generate_id('rdm_')
        redemption_data['redemption_code'] = self._generate_redemption_code()
        redemption_data['created_at'] = datetime.utcnow()
        redemption_data['updated_at'] = datetime.utcnow()
        redemption_data['status'] = redemption_data.get('status', 'pending')
        
        result = await self.db.redemptions.insert_one(redemption_data)
        redemption_data['_id'] = str(result.inserted_id)
        redemption_data['id'] = redemption_data['redemption_id']  # Add id alias
        
        if 'customer_id' in redemption_data and 'points_used' in redemption_data:
            store_id = redemption_data.get('store_id')
            # Deduct points from membership if store_id is provided (multi-card system)
            if store_id:
                await self.update_membership_points(
                    redemption_data['customer_id'],
                    store_id,
                    -redemption_data['points_used']
                )
            else:
                # Fallback to legacy customer-level points
                await self.update_customer_points(
                    redemption_data['customer_id'],
                    -redemption_data['points_used']
                )
        
        return redemption_data
    
    async def get_redemptions_by_store(self, store_id: str, skip: int = 0, limit: int = 20) -> List[Dict]:
        """Get redemptions for a store, auto-expiring old pending ones"""
        # First, expire any old pending redemptions for this store
        await self.expire_pending_redemptions(store_id)
        
        cursor = self.db.redemptions.find({'store_id': store_id}).skip(skip).limit(limit).sort('created_at', -1)
        redemptions = await cursor.to_list(length=limit)
        return [self._serialize_doc(r) for r in redemptions]
    
    async def expire_pending_redemptions(self, store_id: str = None) -> int:
        """
        Expire pending redemptions that are past their expires_at time.
        No refund needed since points are only deducted on completion.
        
        Args:
            store_id: Optional - if provided, only expire for this store
        
        Returns:
            Number of redemptions expired
        """
        import logging
        logger = logging.getLogger(__name__)
        
        now = datetime.utcnow()
        
        # Build query for expired pending redemptions
        query = {
            'status': 'pending',
            'expires_at': {'$lt': now}
        }
        if store_id:
            query['store_id'] = store_id
        
        # Mark all expired pending redemptions as expired
        # No refund needed since points weren't deducted yet
        result = await self.db.redemptions.update_many(
            query,
            {'$set': {
                'status': 'expired',
                'expired_at': now,
                'updated_at': now
            }}
        )
        
        expired_count = result.modified_count
        if expired_count > 0:
            logger.info(f"Expired {expired_count} pending redemptions (no refund needed - points not deducted)")
        
        return expired_count

    async def update_redemption_status(self, redemption_id: str, status: str) -> bool:
        """Update redemption status"""
        result = await self.db.redemptions.update_one(
            {'redemption_id': redemption_id},
            {'$set': {'status': status, 'updated_at': datetime.utcnow()}}
        )
        return result.modified_count > 0
    
    async def validate_redemption_code(self, redemption_code: str, store_id: str) -> Optional[Dict]:
        """
        Validate a redemption code for a specific store.
        Returns the redemption if valid and pending/approved and not expired, None otherwise.
        """
        import logging
        logger = logging.getLogger(__name__)
        
        # First, expire any old pending redemptions
        await self.expire_pending_redemptions(store_id)
        
        # Normalize redemption code to uppercase for case-insensitive matching
        normalized_code = redemption_code.upper().strip()
        
        logger.info(f"Looking for redemption: code={normalized_code}, store_id={store_id}")
        
        now = datetime.utcnow()
        
        # Find redemption with matching code and store, with valid status and not expired
        doc = await self.db.redemptions.find_one({
            'redemption_code': normalized_code,
            'store_id': store_id,
            'status': {'$in': ['pending', 'approved']},  # Not completed, rejected, or expired
            '$or': [
                {'expires_at': {'$gte': now}},  # Not expired
                {'expires_at': {'$exists': False}}  # Legacy redemptions without expires_at
            ]
        })
        
        if doc:
            logger.info(f"Found redemption: {doc.get('redemption_id')}, status={doc.get('status')}")
            doc = self._serialize_doc(doc)
            doc['id'] = doc.get('redemption_id')  # Ensure id alias is set
            return doc
        
        # Debug: Check if code exists but with different status or store
        debug_doc = await self.db.redemptions.find_one({'redemption_code': normalized_code})
        if debug_doc:
            logger.warning(f"Code found but mismatch - store_id={debug_doc.get('store_id')}, status={debug_doc.get('status')}, expected store_id={store_id}")
        else:
            logger.warning(f"No redemption found with code={normalized_code}")
        
        return None
    
    async def complete_redemption(self, redemption_id: str, cashier_id: str) -> bool:
        """
        Mark a redemption as completed by cashier and deduct points.
        Points are only deducted here, not when redemption is created.
        """
        import logging
        logger = logging.getLogger(__name__)
        
        # Get the redemption first
        redemption = await self.db.redemptions.find_one({'redemption_id': redemption_id})
        if not redemption:
            logger.error(f"Redemption not found: {redemption_id}")
            return False
        
        # Check if already completed
        if redemption.get('status') == 'completed':
            logger.warning(f"Redemption already completed: {redemption_id}")
            return True  # Already done
        
        customer_id = redemption.get('customer_id')
        store_id = redemption.get('store_id')
        points_used = redemption.get('points_used', 0)
        points_already_deducted = redemption.get('points_deducted', False)
        
        # Deduct points if not already deducted
        if not points_already_deducted and points_used > 0:
            customer = await self.get('customers', customer_id)
            if customer:
                memberships = customer.get('memberships', [])
                membership = next((m for m in memberships if m.get('store_id') == store_id), None)
                
                # Check if customer still has enough points
                if membership:
                    available_points = membership.get('total_points', 0)
                else:
                    available_points = customer.get('total_points', 0)
                
                if available_points < points_used:
                    logger.error(f"Insufficient points for customer {customer_id}: has {available_points}, needs {points_used}")
                    return False
                
                # Deduct points
                if membership:
                    await self.update_membership_points(customer_id, store_id, -points_used)
                else:
                    await self.update_customer_points(customer_id, -points_used)
                
                logger.info(f"Deducted {points_used} points from customer {customer_id} for redemption {redemption_id}")
        
        # Mark as completed
        result = await self.db.redemptions.update_one(
            {'redemption_id': redemption_id},
            {
                '$set': {
                    'status': 'completed',
                    'points_deducted': True,
                    'redeemed_by': cashier_id,
                    'redeemed_at': datetime.utcnow(),
                    'updated_at': datetime.utcnow()
                }
            }
        )
        return result.modified_count > 0

    async def create_pending_redemption(self, customer_id: str, reward_id: str, store_id: str) -> Optional[Dict]:
        """
        Create a pending redemption (customer-initiated via WhatsApp).
        Points are NOT deducted yet - only deducted when cashier validates/completes the redemption.
        If redemption expires (24 hours), no points are affected.
        """
        import logging
        logger = logging.getLogger(__name__)
        
        # Get customer and check points
        customer = await self.get("customers", customer_id)
        if not customer:
            logger.error(f"create_pending_redemption: Customer not found: {customer_id}")
            return None
        
        # Get reward
        reward = await self.get("rewards", reward_id)
        if not reward:
            logger.error(f"create_pending_redemption: Reward not found: {reward_id}")
            return None
        
        points_required = reward.get("points_required", 0)
        
        # Check membership points for this store
        memberships = customer.get("memberships", [])
        membership = next((m for m in memberships if m.get("store_id") == store_id), None)
        
        if membership:
            available_points = membership.get("total_points", 0)
        else:
            available_points = customer.get("total_points", 0)
        
        logger.info(f"create_pending_redemption: customer={customer_id}, reward={reward_id}, points_required={points_required}, available={available_points}")
        
        if available_points < points_required:
            logger.warning(f"create_pending_redemption: Insufficient points. Required: {points_required}, Available: {available_points}")
            return None  # Insufficient points
        
        # Create pending redemption with 24-hour expiration
        # Points will be deducted when cashier completes the redemption
        now = datetime.utcnow()
        expires_at = now + timedelta(hours=24)
        
        redemption_data = {
            'redemption_id': self._generate_id('rdm_'),
            'redemption_code': self._generate_redemption_code(),
            'customer_id': customer_id,
            'customer_name': customer.get("full_name", ""),
            'reward_id': reward_id,
            'reward_name': reward.get("name", ""),
            'points_used': points_required,
            'store_id': store_id,
            'status': 'pending',
            'points_deducted': False,  # Points not yet deducted
            'expires_at': expires_at,
            'created_at': now,
            'updated_at': now
        }
        
        result = await self.db.redemptions.insert_one(redemption_data)
        redemption_data['_id'] = str(result.inserted_id)
        redemption_data['id'] = redemption_data['redemption_id']
        
        # NOTE: Points are NOT deducted here - only on completion
        logger.info(f"Created pending redemption: {redemption_data['redemption_id']} with code {redemption_data['redemption_code']}")
        
        return redemption_data

    # ==================== POINT RULES ====================
    
    async def create_point_rule(self, rule_data: Dict) -> Dict:
        """Create a new point rule"""
        rule_data['rule_id'] = self._generate_id('rule_')
        rule_data['created_at'] = datetime.utcnow()
        rule_data['updated_at'] = datetime.utcnow()
        rule_data['is_active'] = rule_data.get('is_active', True)
        
        result = await self.db.point_rules.insert_one(rule_data)
        rule_data['_id'] = str(result.inserted_id)
        rule_data['id'] = rule_data['rule_id']  # Add id alias
        return rule_data
    
    async def get_point_rules_by_store(self, store_id: str) -> List[Dict]:
        """Get point rules for a store"""
        cursor = self.db.point_rules.find({'store_id': store_id, 'is_active': True})
        rules = await cursor.to_list(length=100)
        return [self._serialize_doc(r) for r in rules]
    
    async def update_point_rule(self, rule_id: str, update_data: Dict) -> bool:
        """Update point rule"""
        update_data['updated_at'] = datetime.utcnow()
        result = await self.db.point_rules.update_one(
            {'rule_id': rule_id},
            {'$set': update_data}
        )
        return result.modified_count > 0
    
    async def delete_point_rule(self, rule_id: str) -> bool:
        """Delete a point rule"""
        result = await self.db.point_rules.delete_one({'rule_id': rule_id})
        return result.deleted_count > 0
    
    # ==================== BROADCASTS ====================
    
    async def create_broadcast(self, broadcast_data: Dict) -> Dict:
        """Create a new broadcast"""
        broadcast_data['broadcast_id'] = self._generate_id('bcast_')
        broadcast_data['created_at'] = datetime.utcnow()
        broadcast_data['status'] = broadcast_data.get('status', 'pending')
        
        result = await self.db.broadcasts.insert_one(broadcast_data)
        broadcast_data['_id'] = str(result.inserted_id)
        broadcast_data['id'] = broadcast_data['broadcast_id']  # Add id alias
        return broadcast_data
    
    async def get_broadcasts_by_store(self, store_id: str, skip: int = 0, limit: int = 20) -> List[Dict]:
        """Get broadcasts for a store"""
        cursor = self.db.broadcasts.find({'store_id': store_id}).skip(skip).limit(limit).sort('created_at', -1)
        broadcasts = await cursor.to_list(length=limit)
        return [self._serialize_doc(b) for b in broadcasts]
    
    async def update_broadcast(self, broadcast_id: str, update_data: Dict) -> bool:
        """Update broadcast data"""
        update_data['updated_at'] = datetime.utcnow()
        result = await self.db.broadcasts.update_one(
            {'broadcast_id': broadcast_id},
            {'$set': update_data}
        )
        return result.modified_count > 0
    
    # ==================== INVOICES ====================
    
    async def create_invoice(self, invoice_data: Dict) -> Dict:
        """Create a new invoice"""
        invoice_data['invoice_id'] = self._generate_id('inv_')
        invoice_data['created_at'] = datetime.utcnow()
        invoice_data['status'] = invoice_data.get('status', 'pending')
        
        result = await self.db.invoices.insert_one(invoice_data)
        invoice_data['_id'] = str(result.inserted_id)
        invoice_data['id'] = invoice_data['invoice_id']  # Add id alias
        return invoice_data
    
    async def get_invoices_by_store(self, store_id: str, skip: int = 0, limit: int = 20) -> List[Dict]:
        """Get invoices for a store"""
        cursor = self.db.invoices.find({'store_id': store_id}).skip(skip).limit(limit).sort('created_at', -1)
        invoices = await cursor.to_list(length=limit)
        return [self._serialize_doc(i) for i in invoices]
    
    async def update_invoice(self, invoice_id: str, update_data: Dict) -> bool:
        """Update invoice data"""
        update_data['updated_at'] = datetime.utcnow()
        result = await self.db.invoices.update_one(
            {'invoice_id': invoice_id},
            {'$set': update_data}
        )
        return result.modified_count > 0
    
    # ==================== BILLING & INVOICES ====================
    
    async def get_owner_transactions_by_month(self, owner_id: str, month: int, year: int) -> List[Dict]:
        """Get all transactions for an owner in a specific month"""
        from datetime import datetime
        from calendar import monthrange
        
        # Create date range for the month
        start_date = datetime(year, month, 1)
        last_day = monthrange(year, month)[1]
        end_date = datetime(year, month, last_day, 23, 59, 59)
        
        cursor = self.db.transactions.find({
            'owner_id': owner_id,
            'transaction_type': 'earn',  # Only count earning transactions
            'created_at': {'$gte': start_date, '$lte': end_date}
        }).sort('created_at', -1)
        
        transactions = await cursor.to_list(length=None)
        return [self._serialize_doc(t, 'transactions') for t in transactions]
    
    async def get_owner_transactions_with_details(self, owner_id: str, month: int, year: int) -> List[Dict]:
        """Get transactions with customer details for billing page"""
        from datetime import datetime
        from calendar import monthrange
        
        start_date = datetime(year, month, 1)
        last_day = monthrange(year, month)[1]
        end_date = datetime(year, month, last_day, 23, 59, 59)
        
        # Get owner's billing info to check activated_at
        owner = await self.get('users', owner_id)
        billing_status = owner.get('billing_status', 'trial') if owner else 'trial'
        activated_at = owner.get('activated_at') if owner else None
        
        cursor = self.db.transactions.find({
            'owner_id': owner_id,
            'transaction_type': 'earn',
            'created_at': {'$gte': start_date, '$lte': end_date}
        }).sort('created_at', -1)
        
        transactions = await cursor.to_list(length=None)
        result = []
        
        for t in transactions:
            # Get customer details
            customer = await self.get('customers', t['customer_id'])
            
            # Determine if this transaction is billable (after activation)
            t_created_at = t['created_at']
            is_billable = False
            if billing_status == 'active' and activated_at and t_created_at:
                is_billable = t_created_at >= activated_at
            elif billing_status == 'active' and not activated_at:
                is_billable = True  # Legacy: no activated_at means charge all
            
            success_fee = int(t['transaction_amount'] * 0.05) if is_billable else 0
            
            transaction_detail = {
                'id': t.get('transaction_id', t.get('_id')),
                'transaction_id': t.get('transaction_id', t.get('_id')),
                'customer_name': customer.get('full_name', '') if customer else '',
                'customer_phone': customer.get('whatsapp_number', '')[:4] + '...' if customer and customer.get('whatsapp_number') else '',
                'order_date': t['created_at'],
                'order_amount': t['transaction_amount'],
                'success_fee': success_fee,
                'fee_percentage': 5.0 if is_billable else 0.0,
                'is_billable': is_billable,
                'verification_status': 'pending'
            }
            result.append(transaction_detail)
        
        return result
    
    async def _generate_unique_payment_code(self, month: int, year: int) -> int:
        """
        Generate a unique payment code (1-999) for bank transfer identification.
        Ensures no duplicate codes within the same billing period.
        """
        import random
        
        # Get all existing unique codes for this month/year
        existing_invoices = await self.db.invoices.find({
            'month': month,
            'year': year
        }).to_list(length=1000)
        
        used_codes = set()
        for inv in existing_invoices:
            if inv.get('unique_code'):
                used_codes.add(inv['unique_code'])
        
        # Generate a random code that's not already used
        # Range: 1-999 (3 digits max for simplicity)
        available_codes = [i for i in range(1, 1000) if i not in used_codes]
        
        if not available_codes:
            # Fallback: if all codes used (unlikely with 999 options), use random
            return random.randint(1, 999)
        
        return random.choice(available_codes)
    
    async def get_or_create_invoice(self, owner_id: str, month: int, year: int, 
                                     total_transactions: int, total_transaction_amount: int,
                                     total_fee_amount: int) -> Dict:
        """Get existing invoice or create new one for owner/month/year"""
        from datetime import datetime
        from calendar import monthrange
        
        # Check if invoice already exists
        existing_invoice = await self.db.invoices.find_one({
            'owner_id': owner_id,
            'month': month,
            'year': year
        })
        
        if existing_invoice:
            # Calculate billing period dates for legacy invoices
            _, last_day = monthrange(year, month)
            billing_period_start = existing_invoice.get('billing_period_start') or datetime(year, month, 1)
            billing_period_end = existing_invoice.get('billing_period_end') or datetime(year, month, last_day, 23, 59, 59)
            
            # Calculate payment_available_date for legacy invoices
            payment_available_date = existing_invoice.get('payment_available_date')
            if not payment_available_date:
                if month == 12:
                    payment_available_date = datetime(year + 1, 1, 1)
                else:
                    payment_available_date = datetime(year, month + 1, 1)
            
            # Calculate due_date for legacy invoices
            due_date = existing_invoice.get('due_date')
            if not due_date:
                if month == 12:
                    due_date = datetime(year + 1, 1, 10)
                else:
                    due_date = datetime(year, month + 1, 10)
            
            can_pay = datetime.utcnow() >= payment_available_date
            
            # Get existing unique code or generate one for legacy invoices
            unique_code = existing_invoice.get('unique_code')
            if not unique_code:
                unique_code = await self._generate_unique_payment_code(month, year)
            
            # Recalculate total with unique code based on latest fee amount
            total_with_unique_code = total_fee_amount + unique_code
            
            # Update with latest data including legacy field fixes
            update_data = {
                'total_transactions': total_transactions,
                'total_transaction_amount': total_transaction_amount,
                'total_fee_amount': total_fee_amount,
                'unique_code': unique_code,
                'total_with_unique_code': total_with_unique_code,
                'billing_period_start': billing_period_start,
                'billing_period_end': billing_period_end,
                'payment_available_date': payment_available_date,
                'due_date': due_date,
                'can_pay': can_pay,
                'updated_at': datetime.utcnow()
            }
            
            await self.db.invoices.update_one(
                {'invoice_id': existing_invoice['invoice_id']},
                {'$set': update_data}
            )
            
            # Update the existing_invoice dict with all the values
            existing_invoice.update(update_data)
            return self._serialize_doc(existing_invoice, 'invoices')
        
        # Create new invoice
        owner = await self.get('users', owner_id)
        stores = await self.get_stores_by_owner(owner_id)
        store_ids = [s['store_id'] for s in stores]
        
        # Calculate billing period dates
        billing_period_start = datetime(year, month, 1)
        # Last day of the billing month
        _, last_day = monthrange(year, month)
        billing_period_end = datetime(year, month, last_day, 23, 59, 59)
        
        # Payment available date (1st of next month - when billing period ends)
        if month == 12:
            payment_available_date = datetime(year + 1, 1, 1)
            # Due date is 10th of next month (grace period)
            due_date = datetime(year + 1, 1, 10)
        else:
            payment_available_date = datetime(year, month + 1, 1)
            # Due date is 10th of next month (grace period)
            due_date = datetime(year, month + 1, 10)
        
        # Check if payment can be made (current date >= payment_available_date)
        can_pay = datetime.utcnow() >= payment_available_date
        
        # Generate unique payment code (1-999) for bank transfer identification
        unique_code = await self._generate_unique_payment_code(month, year)
        total_with_unique_code = total_fee_amount + unique_code
        
        invoice_data = {
            'invoice_id': self._generate_id('inv_'),
            'owner_id': owner_id,
            'owner_name': owner.get('full_name', 'Unknown'),
            'business_name': owner.get('business_name'),
            'store_ids': store_ids,
            'month': month,
            'year': year,
            'total_transactions': total_transactions,
            'total_transaction_amount': total_transaction_amount,
            'total_fee_amount': total_fee_amount,
            'unique_code': unique_code,
            'total_with_unique_code': total_with_unique_code,
            'invoice_status': 'pending',
            'system_status': 'ACTIVE',
            'billing_period_start': billing_period_start,
            'billing_period_end': billing_period_end,
            'payment_available_date': payment_available_date,
            'can_pay': can_pay,
            'due_date': due_date,
            'created_at': datetime.utcnow()
        }
        
        result = await self.db.invoices.insert_one(invoice_data)
        invoice_data['_id'] = str(result.inserted_id)
        invoice_data['id'] = invoice_data['invoice_id']
        return invoice_data
    
    async def update_invoice_payment_proof(self, invoice_id: str, file_name: str, file_url: str) -> Dict:
        """Update invoice with payment proof"""
        from datetime import datetime
        
        payment_proof = {
            'file_name': file_name,
            'file_url': file_url,
            'uploaded_at': datetime.utcnow()
        }
        
        result = await self.db.invoices.update_one(
            {'invoice_id': invoice_id},
            {'$set': {
                'payment_proof': payment_proof,
                'invoice_status': 'paid',
                'paid_at': datetime.utcnow(),
                'updated_at': datetime.utcnow()
            }}
        )
        
        updated_invoice = await self.db.invoices.find_one({'invoice_id': invoice_id})
        return self._serialize_doc(updated_invoice, 'invoices')
    
    async def verify_invoice_payment(self, invoice_id: str, admin_id: str) -> Dict:
        """Admin verifies payment"""
        from datetime import datetime
        
        result = await self.db.invoices.update_one(
            {'invoice_id': invoice_id},
            {'$set': {
                'invoice_status': 'verified',
                'verified_at': datetime.utcnow(),
                'verified_by': admin_id,
                'updated_at': datetime.utcnow()
            }}
        )
        
        updated_invoice = await self.db.invoices.find_one({'invoice_id': invoice_id})
        return self._serialize_doc(updated_invoice, 'invoices')
    
    async def count_active_merchants(self) -> int:
        """Count active merchants (owners)"""
        count = await self.db.users.count_documents({
            'role': 'owner',
            'is_active': True
        })
        return count
    
    async def get_all_invoices_by_month(self, month: int, year: int) -> List[Dict]:
        """Get all invoices for all merchants in a specific month"""
        cursor = self.db.invoices.find({
            'month': month,
            'year': year
        }).sort('created_at', -1)
        
        invoices = await cursor.to_list(length=None)
        return [self._serialize_doc(i, 'invoices') for i in invoices]
    
    async def get_merchants_billing_info(self, month: int, year: int) -> List[Dict]:
        """Get billing information for all merchants"""
        from datetime import datetime
        from calendar import monthrange
        
        start_date = datetime(year, month, 1)
        last_day = monthrange(year, month)[1]
        end_date = datetime(year, month, last_day, 23, 59, 59)
        
        # Get all owners (including suspended ones for admin view)
        cursor = self.db.users.find({
            'role': 'owner',
            'is_active': True
        })
        owners = await cursor.to_list(length=None)
        
        result = []
        for owner in owners:
            owner_id = owner['user_id']
            
            # Get stores for this owner first
            stores_cursor = self.db.stores.find({
                'owner_id': owner_id,
                'is_active': True
            })
            stores = await stores_cursor.to_list(length=None)
            store_ids = [s['store_id'] for s in stores]
            stores_count = len(stores)
            
            # Get total customers across all owner's stores
            if store_ids:
                # Count customers - don't filter by is_active as some customers might not have this field
                customers_count = await self.db.customers.count_documents({
                    '$or': [
                        {'store_id': {'$in': store_ids}},
                        {'memberships.store_id': {'$in': store_ids}}
                    ]
                })
            else:
                customers_count = 0
            
            # Get billing status and activated_at
            billing_status = owner.get('billing_status', 'trial')
            activated_at = owner.get('activated_at')
            trial_expires_at = owner.get('trial_expires_at')
            
            # Parse activated_at if it's a string
            if activated_at and isinstance(activated_at, str):
                activated_at = datetime.fromisoformat(activated_at.replace("Z", "+00:00"))
            
            # Get transactions for this month
            transactions = await self.get_owner_transactions_by_month(owner_id, month, year)
            month_revenue = sum(t.get('transaction_amount', 0) for t in transactions)
            
            # Calculate fee only for transactions AFTER activation date
            billable_amount = 0
            if billing_status == 'active' and activated_at:
                for t in transactions:
                    t_created_at = t.get('created_at')
                    if t_created_at and isinstance(t_created_at, str):
                        t_created_at = datetime.fromisoformat(t_created_at.replace("Z", "+00:00"))
                    if t_created_at and t_created_at >= activated_at:
                        billable_amount += t.get('transaction_amount', 0)
            elif billing_status == 'active' and not activated_at:
                # Legacy: no activated_at means charge all (shouldn't happen for new accounts)
                billable_amount = month_revenue
            
            actual_month_fee_due = int(billable_amount * 0.05)
            
            # Get invoice
            invoice = await self.db.invoices.find_one({
                'owner_id': owner_id,
                'month': month,
                'year': year
            })
            
            # Calculate trial days remaining
            trial_days_remaining = None
            if billing_status == 'trial' and trial_expires_at:
                if isinstance(trial_expires_at, str):
                    from datetime import datetime as dt
                    trial_expires_at = dt.fromisoformat(trial_expires_at.replace("Z", "+00:00"))
                remaining = (trial_expires_at - datetime.utcnow()).days
                trial_days_remaining = max(0, remaining)
            
            # Get unique code from invoice or default to 0
            unique_code = invoice.get('unique_code', 0) if invoice else 0
            total_with_unique_code = actual_month_fee_due + unique_code
            
            merchant_info = {
                'merchant_id': owner_id,
                'merchant_name': owner.get('full_name', 'Unknown'),
                'business_name': owner.get('business_name'),
                'email': owner.get('email', ''),
                'total_customers': customers_count,
                'total_stores': stores_count,
                'store_category': stores[0].get('category') if stores else None,  # Primary store category
                'month_revenue': month_revenue,
                'month_fee_due': actual_month_fee_due,
                'unique_code': unique_code,
                'total_with_unique_code': total_with_unique_code,
                'billing_status': billing_status,
                'trial_expires_at': trial_expires_at,
                'trial_days_remaining': trial_days_remaining,
                'activated_at': owner.get('activated_at'),
                'invoice_status': invoice.get('invoice_status', 'pending') if invoice else 'pending',
                'payment_proof': invoice.get('payment_proof') if invoice else None,
                'invoice_id': invoice.get('invoice_id') if invoice else None,
                'rejection_reason': invoice.get('rejection_reason') if invoice else None,
                'is_suspended': owner.get('is_suspended', False),
                'suspended_at': owner.get('suspended_at'),
                'created_at': owner.get('created_at')
            }
            result.append(merchant_info)
        
        return result
    
    async def get_merchants_quota_info(self) -> List[Dict]:
        """Get quota/token info for all merchants — the current-model replacement for
        get_merchants_billing_info() above, which is keyed on the deprecated trial/5%-fee/
        monthly-invoice fields. No month/year filter: quota is a prepaid balance, not a
        billing cycle."""
        cursor = self.db.users.find({
            'role': 'owner',
            'is_active': True
        })
        owners = await cursor.to_list(length=None)

        result = []
        for owner in owners:
            owner_id = owner['user_id']

            stores_cursor = self.db.stores.find({
                'owner_id': owner_id,
                'is_active': True
            })
            stores = await stores_cursor.to_list(length=None)
            store_ids = [s['store_id'] for s in stores]
            stores_count = len(stores)

            if store_ids:
                customers_count = await self.db.customers.count_documents({
                    '$or': [
                        {'store_id': {'$in': store_ids}},
                        {'memberships.store_id': {'$in': store_ids}}
                    ]
                })
            else:
                customers_count = 0

            balance = await self.get_quota_balance(owner_id)

            merchant_info = {
                'merchant_id': owner_id,
                'merchant_name': owner.get('full_name', 'Unknown'),
                'business_name': owner.get('business_name'),
                'email': owner.get('email', ''),
                'whatsapp_number': owner.get('whatsapp_number', ''),
                'total_customers': customers_count,
                'total_stores': stores_count,
                'store_category': stores[0].get('category') if stores else None,
                'quota_balance': balance.get('quota_balance', 0),
                'quota_plan': balance.get('quota_plan'),
                'quota_expires_at': balance.get('quota_expires_at'),
                'quota_status': balance.get('status', 'kritis'),
                'is_suspended': owner.get('is_suspended', False),
                'suspended_at': owner.get('suspended_at'),
                'created_at': owner.get('created_at')
            }
            result.append(merchant_info)

        return result

    async def calculate_business_health_score(self, owner_id: str) -> Dict:
        """
        Business Health Score (Primadona/Enterprise feature) — a 0-100 score computed
        entirely from transaction/customer data already flowing through the system, not
        self-reported by the merchant. This is the foundation for the "GiftuPoint as UMKM
        credit-scoring validator" roadmap: the score only means something if it's derived
        independently and consistently, so every component below reads from data the
        merchant did not directly enter (transactions, customer records), not a form.

        Components (see references/proposal — weights sum to 100):
          - Konsistensi Omset (30%): low month-to-month revenue variance over the last 6
            months scores higher than a volatile one.
          - Repeat-Order Ratio (30%): share of transactions from customers who had already
            transacted before (not their first visit).
          - Retensi Pelanggan (25%): share of customers active in the last 90 days who are
            still transacting in the last 30 days.
          - Umur & Kelengkapan Data (15%): how long the account has been active, and whether
            the store profile is filled in (category, address) — a verifiable track record.

        Returns a dict with the overall score, band (kritis/berkembang/sehat), each
        component's raw score, and a `data_sufficient` flag — a merchant with under 60 days
        of transaction history gets an explicit "not enough data yet" result instead of a
        misleadingly low number (cold-start case flagged in the proposal's risk section).
        """
        now = datetime.utcnow()

        owner = await self.get('users', owner_id)
        stores = await self.get_stores_by_owner(owner_id)
        store_ids = [s.get('store_id') or s.get('id') for s in stores]

        account_created_at = owner.get('created_at') if owner else None
        account_age_days = (now - account_created_at).days if account_created_at else 0

        if account_age_days < 60 or not store_ids:
            return {
                'owner_id': owner_id,
                'score': None,
                'band': 'belum_cukup_data',
                'data_sufficient': False,
                'account_age_days': account_age_days,
                'components': {},
                'calculated_at': now,
            }

        # ---- Pull all "earn" transactions for this owner, last 6 months ----
        six_months_ago = now - timedelta(days=180)
        cursor = self.db.transactions.find({
            'owner_id': owner_id,
            'transaction_type': 'earn',
            'created_at': {'$gte': six_months_ago}
        })
        transactions = await cursor.to_list(length=None)

        # ---- Component 1: Konsistensi Omset (30%) ----
        monthly_revenue: Dict[str, float] = {}
        for t in transactions:
            created = t.get('created_at')
            if isinstance(created, str):
                created = datetime.fromisoformat(created.replace("Z", "+00:00"))
            if not created:
                continue
            key = f"{created.year}-{created.month:02d}"
            monthly_revenue[key] = monthly_revenue.get(key, 0) + t.get('transaction_amount', 0)

        revenue_values = list(monthly_revenue.values())
        if len(revenue_values) >= 2 and sum(revenue_values) > 0:
            mean_rev = sum(revenue_values) / len(revenue_values)
            variance = sum((v - mean_rev) ** 2 for v in revenue_values) / len(revenue_values)
            std_dev = variance ** 0.5
            coefficient_of_variation = (std_dev / mean_rev) if mean_rev > 0 else 1.0
            # CV of 0 -> perfectly stable (100). CV >= 1.0 -> very volatile (0). Linear between.
            consistency_score = max(0.0, min(100.0, (1 - coefficient_of_variation) * 100))
        else:
            consistency_score = 0.0

        # ---- Component 2: Repeat-Order Ratio (30%) ----
        # A transaction counts as "repeat" if the customer already had a transaction
        # before it (i.e. it isn't their first-ever recorded purchase).
        first_tx_by_customer: Dict[str, datetime] = {}
        for t in sorted(transactions, key=lambda x: x.get('created_at') or now):
            cust_id = t.get('customer_id')
            created = t.get('created_at')
            if isinstance(created, str):
                created = datetime.fromisoformat(created.replace("Z", "+00:00"))
            if cust_id and cust_id not in first_tx_by_customer:
                first_tx_by_customer[cust_id] = created

        repeat_count = 0
        for t in transactions:
            cust_id = t.get('customer_id')
            created = t.get('created_at')
            if isinstance(created, str):
                created = datetime.fromisoformat(created.replace("Z", "+00:00"))
            if cust_id and created and first_tx_by_customer.get(cust_id) != created:
                repeat_count += 1

        repeat_order_ratio = (repeat_count / len(transactions)) if transactions else 0.0
        repeat_order_score = min(100.0, repeat_order_ratio * 100)

        # ---- Component 3: Retensi Pelanggan (25%) ----
        ninety_days_ago = now - timedelta(days=90)
        thirty_days_ago = now - timedelta(days=30)

        active_90d_customer_ids = set()
        active_30d_customer_ids = set()
        for t in transactions:
            created = t.get('created_at')
            if isinstance(created, str):
                created = datetime.fromisoformat(created.replace("Z", "+00:00"))
            if not created or not t.get('customer_id'):
                continue
            if created >= ninety_days_ago:
                active_90d_customer_ids.add(t['customer_id'])
            if created >= thirty_days_ago:
                active_30d_customer_ids.add(t['customer_id'])

        retention_ratio = (
            len(active_90d_customer_ids & active_30d_customer_ids) / len(active_90d_customer_ids)
            if active_90d_customer_ids else 0.0
        )
        retention_score = min(100.0, retention_ratio * 100)

        # ---- Component 4: Umur & Kelengkapan Data (15%) ----
        # Account age maxes out its own sub-score at 365 days (a year of track record is
        # already a strong signal; older doesn't need to keep climbing).
        age_score = min(100.0, (account_age_days / 365) * 100)
        profile_fields = [stores[0].get('category') if stores else None, stores[0].get('address') if stores else None]
        completeness_score = (sum(1 for f in profile_fields if f) / len(profile_fields)) * 100 if profile_fields else 0.0
        data_quality_score = (age_score * 0.7) + (completeness_score * 0.3)

        overall = (
            consistency_score * 0.30
            + repeat_order_score * 0.30
            + retention_score * 0.25
            + data_quality_score * 0.15
        )
        overall = round(max(0.0, min(100.0, overall)))

        if overall >= 75:
            band = 'sehat'
        elif overall >= 50:
            band = 'berkembang'
        else:
            band = 'perlu_perhatian'

        return {
            'owner_id': owner_id,
            'score': overall,
            'band': band,
            'data_sufficient': True,
            'account_age_days': account_age_days,
            'components': {
                'consistency_score': round(consistency_score, 1),
                'repeat_order_score': round(repeat_order_score, 1),
                'retention_score': round(retention_score, 1),
                'data_quality_score': round(data_quality_score, 1),
            },
            'calculated_at': now,
        }

    async def create_export_record(self, owner_id: str, snapshot: Dict) -> Dict:
        """
        Store a snapshot of the data that went into a generated Business Summary PDF, so
        the public /verify/{export_id} page can show exactly what was issued — independent
        of whatever the merchant's live numbers have become since. This is what makes the
        exported PDF a *verifiable* document rather than an unverifiable claim.
        """
        record = {
            'export_id': self._generate_id('export_'),
            'owner_id': owner_id,
            'snapshot': snapshot,
            'created_at': datetime.utcnow(),
        }
        await self.db.export_records.insert_one(dict(record))
        return self._serialize_doc(record, 'export_records')

    async def get_export_record(self, export_id: str) -> Optional[Dict]:
        return await self.get('export_records', export_id)

    async def reject_invoice_payment(self, invoice_id: str, admin_id: str, reason: str) -> Dict:
        """Admin rejects payment with reason"""
        from datetime import datetime
        
        result = await self.db.invoices.update_one(
            {'invoice_id': invoice_id},
            {'$set': {
                'invoice_status': 'rejected',
                'rejected_at': datetime.utcnow(),
                'rejected_by': admin_id,
                'rejection_reason': reason,
                'payment_proof': None,  # Clear the payment proof so owner can re-upload
                'paid_at': None,
                'updated_at': datetime.utcnow()
            }}
        )
        
        updated_invoice = await self.db.invoices.find_one({'invoice_id': invoice_id})
        return self._serialize_doc(updated_invoice, 'invoices')
    
    async def check_and_update_overdue_status(self, invoice: Dict) -> Dict:
        """Check if invoice is overdue and update status"""
        from datetime import datetime
        
        if not invoice:
            return invoice
        
        # Only mark as overdue if status is pending (not paid, verified, or rejected)
        current_status = invoice.get('invoice_status', 'pending')
        if current_status not in ['pending']:
            return invoice
        
        # Check if past due date
        due_date = invoice.get('due_date')
        if due_date and datetime.utcnow() > due_date:
            # Update to overdue
            await self.db.invoices.update_one(
                {'invoice_id': invoice.get('invoice_id')},
                {'$set': {
                    'invoice_status': 'overdue',
                    'updated_at': datetime.utcnow()
                }}
            )
            invoice['invoice_status'] = 'overdue'
        
        return invoice
    
    async def mark_overdue_invoices(self) -> int:
        """Batch job to mark all overdue invoices - can be run via cron/scheduler"""
        from datetime import datetime
        
        result = await self.db.invoices.update_many(
            {
                'invoice_status': 'pending',
                'due_date': {'$lt': datetime.utcnow()}
            },
            {'$set': {
                'invoice_status': 'overdue',
                'updated_at': datetime.utcnow()
            }}
        )
        
        return result.modified_count
    
    # ==================== TEMP SESSIONS ====================
    
    async def store_temp_rewards_session(self, phone_number: str, rewards: List[Dict]) -> bool:
        """Store temporary rewards session for WhatsApp redemption flow"""
        await self.db.temp_sessions.update_one(
            {'phone_number': phone_number, 'type': 'rewards'},
            {
                '$set': {
                    'phone_number': phone_number,
                    'type': 'rewards',
                    'rewards': rewards,
                    'created_at': datetime.utcnow(),
                    'expires_at': datetime.utcnow() + timedelta(hours=1)  # 1 hour expiry
                }
            },
            upsert=True
        )
        return True
    
    async def get_temp_rewards_session(self, phone_number: str) -> Optional[List[Dict]]:
        """Get temporary rewards session for a phone number"""
        session = await self.db.temp_sessions.find_one({
            'phone_number': phone_number,
            'type': 'rewards'
        })
        if session and session.get('rewards'):
            return session['rewards']
        return None
    
    async def clear_temp_rewards_session(self, phone_number: str) -> bool:
        """Clear temporary rewards session"""
        result = await self.db.temp_sessions.delete_one({
            'phone_number': phone_number,
            'type': 'rewards'
        })
        return result.deleted_count > 0
    
    # ==================== WHATSAPP MESSAGE LOGS ====================
    
    async def log_whatsapp_message(self, log_data: Dict) -> bool:
        """
        Log a WhatsApp message for tracking and analytics
        
        Args:
            log_data: Dictionary containing message_sid, to, message_type, status, created_at
            
        Returns:
            bool: True if logged successfully
        """
        try:
            log_data['_id'] = self._generate_id('walog_')
            await self.db.whatsapp_logs.insert_one(log_data)
            return True
        except Exception as e:
            import logging
            logging.getLogger(__name__).error(f"Failed to log WhatsApp message: {e}")
            return False
    
    async def get_whatsapp_message_logs(
        self, 
        phone_number: Optional[str] = None,
        message_type: Optional[str] = None,
        limit: int = 100
    ) -> List[Dict]:
        """
        Get WhatsApp message logs with optional filters
        
        Args:
            phone_number: Filter by recipient phone number
            message_type: Filter by message type (notification, redemption, promo, etc.)
            limit: Maximum number of logs to return
            
        Returns:
            List of message log dictionaries
        """
        query = {}
        if phone_number:
            query['to'] = {'$regex': phone_number}
        if message_type:
            query['message_type'] = message_type
        
        cursor = self.db.whatsapp_logs.find(query).sort('created_at', -1).limit(limit)
        logs = await cursor.to_list(length=limit)
        return [self._serialize_doc(log) for log in logs]
    
    async def update_whatsapp_message_status(self, message_sid: str, status: str) -> bool:
        """
        Update the status of a WhatsApp message (for webhook status callbacks)
        
        Args:
            message_sid: Twilio message SID
            status: New status (delivered, read, failed, etc.)
            
        Returns:
            bool: True if updated successfully
        """
        result = await self.db.whatsapp_logs.update_one(
            {'message_sid': message_sid},
            {'$set': {'status': status, 'updated_at': datetime.utcnow()}}
        )
        return result.modified_count > 0


# Create singleton instance
db = MongoDB()
