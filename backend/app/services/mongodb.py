"""
MongoDB Database Service for GiftuPoint
Handles all database operations using Motor (async MongoDB driver)
"""

from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import MongoClient
from datetime import datetime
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
            'invoices': 'invoice_id'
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
            'invoices': 'inv_'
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
    
    async def query(self, collection: str, filters: List = None, order_by: str = None, limit: int = 100) -> List[Dict]:
        """Generic query with filters"""
        query = {}
        
        # Convert Firestore-style filters to MongoDB
        if filters:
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
        """Update customer points (increment/decrement)"""
        result = await self.db.customers.update_one(
            {'customer_id': customer_id},
            {
                '$inc': {'total_points': points_delta},
                '$set': {'updated_at': datetime.utcnow()}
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
        customer_total_points: int = 0
    ) -> tuple:
        """
        Calculate points earned from a transaction based on point rules.
        Returns (points_earned, applied_rule_id)
        """
        # Get active point rules for the owner/store
        rules = await self.db.point_rules.find({
            'owner_id': owner_id,
            'is_active': True,
            '$or': [
                {'store_id': store_id},
                {'store_id': None},
                {'store_id': {'$exists': False}}
            ]
        }).sort('priority', -1).to_list(length=10)
        
        if not rules:
            # Default: 1 point per 10,000 Rupiah
            points = int(transaction_amount / 10000)
            return (points, None)
        
        # Use the highest priority rule
        rule = rules[0]
        multiplier = rule.get('multiplier', 1)
        base_points = rule.get('base_points', 0)
        points_per_amount = rule.get('points_per_amount', 10000)  # Default: 1 point per 10k
        
        # Calculate points: (amount / points_per_amount) * multiplier + base_points
        if points_per_amount > 0:
            points = int((transaction_amount / points_per_amount) * multiplier) + base_points
        else:
            points = int(transaction_amount * multiplier / 10000) + base_points
        
        return (max(0, points), rule.get('rule_id'))
    
    async def calculate_transaction_fee(self, transaction_amount: float) -> float:
        """Calculate 2% transaction fee"""
        return round(transaction_amount * 0.02, 2)
    
    async def create_transaction_fee(
        self,
        transaction_id: str,
        transaction_amount: float,
        owner_id: str,
        store_id: str
    ) -> Dict:
        """Create a transaction fee record"""
        fee_amount = await self.calculate_transaction_fee(transaction_amount)
        
        fee_data = {
            'fee_id': self._generate_id('fee_'),
            'transaction_id': transaction_id,
            'transaction_amount': transaction_amount,
            'fee_amount': fee_amount,
            'fee_percentage': 2.0,
            'owner_id': owner_id,
            'store_id': store_id,
            'status': 'pending',
            'created_at': datetime.utcnow()
        }
        
        await self.db.transaction_fees.insert_one(fee_data)
        return fee_data
    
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
        """Get rewards for a store"""
        query = {'store_id': store_id}
        if active_only:
            query['is_active'] = True
        cursor = self.db.rewards.find(query).sort('points_required', 1)
        rewards = await cursor.to_list(length=100)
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
    
    async def create_redemption(self, redemption_data: Dict) -> Dict:
        """Create a new redemption"""
        redemption_data['redemption_id'] = self._generate_id('rdm_')
        redemption_data['created_at'] = datetime.utcnow()
        redemption_data['status'] = redemption_data.get('status', 'pending')
        
        result = await self.db.redemptions.insert_one(redemption_data)
        redemption_data['_id'] = str(result.inserted_id)
        redemption_data['id'] = redemption_data['redemption_id']  # Add id alias
        
        if 'customer_id' in redemption_data and 'points_used' in redemption_data:
            await self.update_customer_points(
                redemption_data['customer_id'],
                -redemption_data['points_used']
            )
        
        return redemption_data
    
    async def get_redemptions_by_store(self, store_id: str, skip: int = 0, limit: int = 20) -> List[Dict]:
        """Get redemptions for a store"""
        cursor = self.db.redemptions.find({'store_id': store_id}).skip(skip).limit(limit).sort('created_at', -1)
        redemptions = await cursor.to_list(length=limit)
        return [self._serialize_doc(r) for r in redemptions]
    
    async def update_redemption_status(self, redemption_id: str, status: str) -> bool:
        """Update redemption status"""
        result = await self.db.redemptions.update_one(
            {'redemption_id': redemption_id},
            {'$set': {'status': status, 'updated_at': datetime.utcnow()}}
        )
        return result.modified_count > 0
    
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


# Create singleton instance
db = MongoDB()
