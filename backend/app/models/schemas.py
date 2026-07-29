from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Any
from datetime import datetime
from enum import Enum


class UserRole(str, Enum):
    OWNER = "owner"
    CASHIER = "cashier"
    ADMIN = "admin"  # Admin GiftuPoint (Founder, Co-Founder, Others)


class TransactionType(str, Enum):
    EARN = "earn"  # Customer earns points
    REDEEM = "redeem"  # Customer redeems points
    EXPIRE = "expire"  # Points expired
    ADJUST = "adjust"  # Manual adjustment by owner


class BillingStatus(str, Enum):
    """DEPRECATED: legacy 5%-fee billing model, replaced by the token/quota system (see QuotaPlanId below).
    Kept only so old fields on existing documents don't break deserialization; no longer referenced by active endpoints."""
    TRIAL = "trial"  # 14-day free trial, 0% fee
    TRIAL_EXPIRED = "trial_expired"  # Trial ended, awaiting activation
    SUSPENDED = "suspended"  # Account suspended (trial expired or manual)
    ACTIVE = "active"  # Fully activated by admin, 5% fee applies


class QuotaPlanId(str, Enum):
    PEMIKAT = "pemikat"        # 25 token / Rp35.000 / 28 hari
    PENGLARIS = "penglaris"    # 50 token / Rp55.000 / 30 hari
    PRIMADONA = "primadona"    # 300 token / Rp184.000 / 180 hari
    ENTERPRISE = "enterprise"  # custom quote


class QuotaLedgerReason(str, Enum):
    TOPUP = "topup"
    TX_NOTIFICATION = "tx_notification"
    REWARD_REDEMPTION = "reward_redemption"
    ADMIN_ADJUSTMENT = "admin_adjustment"


class TopupStatus(str, Enum):
    PENDING = "pending"
    PAID = "paid"
    VERIFIED = "verified"
    REJECTED = "rejected"


# ============= USER SCHEMAS =============

class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    role: UserRole
    whatsapp_number: Optional[str] = None
    is_active: bool = True
    email_verified: bool = False


class UserCreate(UserBase):
    password: str
    owner_id: Optional[str] = None  # For cashiers, this is the owner they belong to
    store_id: Optional[str] = None  # For cashiers, this is the store they're assigned to


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    whatsapp_number: Optional[str] = None
    is_active: Optional[bool] = None
    store_id: Optional[str] = None  # Allow updating store assignment


class UserResponse(UserBase):
    id: str
    owner_id: Optional[str] = None
    store_id: Optional[str] = None
    business_name: Optional[str] = None
    billing_status: Optional[str] = None  # trial, trial_expired, suspended, active
    trial_expires_at: Optional[datetime] = None  # When trial ends
    activated_at: Optional[datetime] = None  # When admin activated billing
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
    access_code: Optional[str] = None


# ============= PASSWORD RESET SCHEMAS =============

class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(..., min_length=6, description="Minimum 6 characters")


class MessageResponse(BaseModel):
    message: str
    success: bool = True


class ResendVerificationRequest(BaseModel):
    email: EmailStr


# ============= STORE SCHEMAS =============

class StoreCategory(str, Enum):
    COFFEE_BAKERY = "coffee_bakery"
    GENERAL_RETAIL = "general_retail"
    SALON_BARBERSHOP = "salon_barbershop"
    LAUNDRY_GARMENT = "laundry_garment"
    BOOKSTORE = "bookstore"
    BEAUTY_PERSONAL = "beauty_personal"
    MEAT_GROCERY = "meat_grocery"
    RESTAURANT = "restaurant"
    OTHER = "other"


# Category labels for display
STORE_CATEGORY_LABELS = {
    "coffee_bakery": "Coffee & Bakery Shops",
    "general_retail": "General Retail",
    "salon_barbershop": "Salon & Barbershop",
    "laundry_garment": "Laundry & Garment Care",
    "bookstore": "Bookstore",
    "beauty_personal": "Beauty & Personal Care",
    "meat_grocery": "Meat & Grocery Shops",
    "restaurant": "Restaurant",
    "other": "Other",
}


class StoreBase(BaseModel):
    name: str
    address: Optional[str] = ""
    phone_number: Optional[str] = ""
    category: Optional[StoreCategory] = StoreCategory.OTHER
    image_url: Optional[str] = None  # Store/merchant image for WhatsApp carousel
    is_active: bool = True


class StoreCreate(StoreBase):
    pass


class StoreUpdate(BaseModel):
    name: Optional[str] = None
    address: Optional[str] = None
    phone_number: Optional[str] = None
    category: Optional[StoreCategory] = None
    image_url: Optional[str] = None
    is_active: Optional[bool] = None


class StoreResponse(StoreBase):
    id: str
    owner_id: str
    access_code: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ============= CUSTOMER SCHEMAS =============

class CustomerTier(str, Enum):
    BRONZE = "bronze"    # 0-119 points
    SILVER = "silver"    # 120-719 points
    GOLD = "gold"        # 720-999 points
    PLATINUM = "platinum"  # 1000+ points


class CustomerSegment(str, Enum):
    NEW = "new"  # Registered < 30 days
    ACTIVE = "active"  # Last visit < 30 days
    INACTIVE = "inactive"  # Last visit > 30 days
    LOYAL = "loyal"  # > 5 visits


class MerchantMembership(BaseModel):
    """
    Multi-Card Feature: Customer membership in a specific merchant
    One customer can have multiple memberships (one per merchant)
    """
    store_id: str  # Store ID
    owner_id: str  # Owner/Merchant ID
    full_name: Optional[str] = None  # Customer name for THIS specific merchant (can differ per store)
    points: int = 0  # Points with this merchant (legacy)
    total_points: int = 0  # Total points with this merchant
    tier: CustomerTier = CustomerTier.BRONZE
    total_transactions: int = 0  # Number of transactions/visits at this store
    total_spent: int = 0
    joined_at: Optional[datetime] = None

    # Optional fields (populated when needed)
    merchant_id: Optional[str] = None  # Alias for owner_id
    merchant_name: Optional[str] = None  # Business name (populated from store/owner)
    store_name: Optional[str] = None  # Store name (populated from store)
    transactions_count: Optional[int] = 0
    joined_date: Optional[datetime] = None  # Alias for joined_at
    last_visit: Optional[datetime] = None

    class Config:
        from_attributes = True


class CustomerBase(BaseModel):
    whatsapp_number: str = Field(
        ..., 
        pattern=r'^62[0-9]{9,12}$',
        description="Indonesian WhatsApp number starting with 62, e.g., 6281234567890 (62 + 9-12 digits)"
    )
    full_name: str
    email: Optional[EmailStr] = None
    is_active: bool = True


class CustomerCreate(CustomerBase):
    store_id: str  # First store where customer registered
    initial_points: Optional[int] = None  # Welcome bonus points
    initial_transaction_amount: Optional[int] = None  # Initial purchase amount (for transaction record)
    points_description: Optional[str] = None  # Description for the points transaction


class CustomerUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None
    whatsapp_number: Optional[str] = None
    is_active: Optional[bool] = None


class CustomerResponse(CustomerBase):
    id: str
    total_points: int = 0  # Total points across all stores
    tier: CustomerTier = CustomerTier.BRONZE  # Auto-calculated based on points
    total_visits: int = 0  # Total number of transactions
    total_spent: int = 0  # Total amount spent (IDR)
    last_visit: Optional[datetime] = None  # Last transaction date
    segment: CustomerSegment = CustomerSegment.NEW  # Auto-calculated
    total_cards: int = 1  # Number of merchant cards (memberships), default 1 for backward compatibility
    memberships: List[MerchantMembership] = []  # Multi-card feature: All merchant cards
    created_at: Optional[datetime] = None  # Made optional for backward compatibility
    updated_at: Optional[datetime] = None  # Made optional for backward compatibility

    class Config:
        from_attributes = True


class CustomerCardsResponse(BaseModel):
    """
    Multi-Card Feature: View all customer's loyalty cards
    Used for WhatsApp carousel display
    """
    whatsapp_number: str
    customer_name: str
    total_cards: int
    memberships: List[MerchantMembership]


class CustomerPointsPerStore(BaseModel):
    customer_id: str
    store_id: str
    store_name: str
    points: int


# ============= POINT RULES SCHEMAS (Read-Only) =============

class PointRuleType(str, Enum):
    FIXED = "fixed"  # Fixed points per transaction (e.g., 10 points per transaction)
    PERCENTAGE = "percentage"  # Percentage of amount (e.g., 1% of transaction)
    TIERED = "tiered"  # Minimum amount threshold (e.g., spend 30k = 30 points)


class PointRuleResponse(BaseModel):
    """Point rule response schema (read-only, platform-controlled)"""
    id: str
    name: str
    rule_type: PointRuleType
    min_transaction_amount: int = Field(0, description="Minimum transaction amount in IDR")
    points_awarded: int = Field(..., gt=0, description="Points awarded when rule applies")
    is_active: bool = True
    priority: int = Field(1, description="Rule priority (higher number = higher priority)")
    valid_from: Optional[datetime] = None
    valid_until: Optional[datetime] = None
    store_id: Optional[str] = None
    owner_id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ============= TRANSACTION SCHEMAS =============

class TransactionBase(BaseModel):
    transaction_amount: int = Field(..., ge=0, description="Transaction amount in IDR (0 for manual adjustments)")
    points_earned: int = Field(..., description="Points earned from this transaction")
    transaction_type: TransactionType
    description: Optional[str] = None
    reference_id: Optional[str] = None  # Reference to order, redemption, etc.
    applied_rule_id: Optional[str] = None  # Which rule was applied


class TransactionCreate(BaseModel):
    customer_id: str
    store_id: str
    transaction_amount: int = Field(..., gt=0, description="Transaction amount in IDR")
    description: Optional[str] = None


class TransactionCreateManual(BaseModel):
    """For owner manual adjustments only"""
    customer_id: str
    store_id: str
    points_earned: int
    transaction_type: TransactionType
    description: Optional[str] = None


class TransactionResponse(TransactionBase):
    id: str
    customer_id: str
    customer_name: Optional[str] = None
    customer_whatsapp: Optional[str] = None
    store_id: str
    created_by: str  # User ID who created the transaction
    fee_amount: Optional[int] = None  # 5% fee calculated (only for "earn" transactions)
    created_at: datetime

    class Config:
        from_attributes = True


# ============= REWARD SCHEMAS =============

class RewardBase(BaseModel):
    name: str
    description: Optional[str] = None
    points_required: int = Field(..., gt=0)
    image_url: Optional[str] = None
    is_active: bool = True
    stock: Optional[int] = None  # None means unlimited
    valid_from: Optional[datetime] = None  # Reward validity start date
    valid_until: Optional[datetime] = None  # Reward expiry date


class RewardCreate(RewardBase):
    store_id: Optional[str] = None  # None means available for all stores


class RewardUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    points_required: Optional[int] = None
    image_url: Optional[str] = None
    is_active: Optional[bool] = None
    stock: Optional[int] = None
    valid_from: Optional[datetime] = None
    valid_until: Optional[datetime] = None


class RewardResponse(RewardBase):
    id: str
    store_id: Optional[str] = None  # None means global reward
    owner_id: str
    created_at: datetime
    updated_at: datetime
    redeemed_count: int = 0  # Number of completed redemptions

    class Config:
        from_attributes = True


# ============= REDEMPTION SCHEMAS =============

class RedemptionStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    COMPLETED = "completed"
    EXPIRED = "expired"


class RedemptionCreate(BaseModel):
    customer_id: str
    reward_id: str
    store_id: str


class RedemptionUpdate(BaseModel):
    status: RedemptionStatus
    notes: Optional[str] = None


class RedemptionResponse(BaseModel):
    id: str
    customer_id: str
    customer_name: Optional[str] = ""  # Empty for deleted customers
    reward_id: str
    reward_name: Optional[str] = "Unknown Reward"
    points_used: int
    store_id: str
    status: RedemptionStatus
    redemption_code: Optional[str] = None  # Unique code for redemption (6-digit alphanumeric)
    qr_code_data_url: Optional[str] = None  # Base64 encoded QR code image for easy display
    notes: Optional[str] = None
    points_deducted: Optional[bool] = False  # Whether points have been deducted (only on completion)
    expires_at: Optional[datetime] = None  # When redemption expires if not claimed
    expired_at: Optional[datetime] = None  # When redemption was marked as expired
    points_refunded: Optional[bool] = None  # Whether points were refunded on expiration (legacy)
    created_at: datetime
    updated_at: Optional[datetime] = None  # Made optional for backward compatibility
    approved_by: Optional[str] = None
    approved_at: Optional[datetime] = None
    redeemed_by: Optional[str] = None  # Cashier who scanned/validated the code
    redeemed_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class RedemptionValidate(BaseModel):
    redemption_code: str = Field(..., description="6-digit redemption code to validate")
    store_id: str


class RedemptionValidateResponse(BaseModel):
    """Response for redemption validation - always returns 200 to avoid browser console errors"""
    success: bool
    error: Optional[str] = None
    data: Optional[RedemptionResponse] = None


# ============= PAGINATION =============

class PaginationParams(BaseModel):
    page: int = Field(1, ge=1)
    page_size: int = Field(20, ge=1, le=100)


class PaginatedResponse(BaseModel):
    items: List[Any]
    total: int
    page: int
    page_size: int
    total_pages: int


# ============= SMART REWARD CONVERTER SCHEMAS =============

class BusinessContext(str, Enum):
    EXCESS_STOCK = "excess_stock"  # Stok bahan baku menumpuk
    SLOW_WEEKDAY = "slow_weekday"  # Sepi di hari kerja
    NEW_MENU = "new_menu"  # Promo menu baru
    CUSTOMER_RETENTION = "customer_retention"  # Retensi pelanggan menurun
    SEASONAL_PROMO = "seasonal_promo"  # Promo musiman


class SmartConverterRequest(BaseModel):
    context: BusinessContext
    target_store_id: Optional[str] = None  # Specific store or all stores
    custom_notes: Optional[str] = None  # Additional context from owner


class SmartConverterResponse(BaseModel):
    context: BusinessContext
    generated_rules: List[dict]  # Point rules created
    generated_rewards: List[dict]  # Rewards created
    strategy_explanation: str  # AI explanation of the strategy
    estimated_impact: str  # Expected business impact


# ============= PERSONALIZED NOTIFICATION SCHEMAS =============

class AIMessageGenerateRequest(BaseModel):
    customer_id: str
    context: str = Field(
        "general",
        description="Message context: general, birthday, milestone, promotion, thank_you"
    )
    additional_info: Optional[str] = None  # Extra context for AI


class AIMessageGenerateResponse(BaseModel):
    message: str
    customer_name: str
    customer_tier: str
    ai_generated: bool


class NotificationCreate(BaseModel):
    customer_id: str
    message: Optional[str] = None  # If None, AI generates
    use_ai_generation: bool = True  # Use AI to generate based on customer history
    image_url: Optional[str] = None


class NotificationResponse(BaseModel):
    id: str
    customer_id: str
    customer_name: str
    message: str
    ai_generated: bool
    sent_at: datetime
    status: str  # sent, failed

    class Config:
        from_attributes = True


# ============= SUPPORT TICKET SCHEMAS =============

class TicketStatus(str, Enum):
    NEW = "new"
    IN_PROGRESS = "in_progress"
    RESOLVED = "resolved"
    CLOSED = "closed"


class TicketPriority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"


class TicketCreate(BaseModel):
    subject: str
    message: str
    priority: TicketPriority = TicketPriority.MEDIUM
    attachments: Optional[List[str]] = None  # URLs to uploaded files


class TicketResponse(BaseModel):
    id: str
    ticket_number: str  # e.g., TKT-001234
    subject: str
    message: str
    status: TicketStatus
    priority: TicketPriority
    created_by: str
    owner_id: str
    assigned_to: Optional[str] = None  # Support admin ID
    attachments: Optional[List[str]] = None
    created_at: datetime
    updated_at: datetime
    resolved_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class TicketMessageCreate(BaseModel):
    ticket_id: str
    message: str
    attachments: Optional[List[str]] = None


class TicketMessageResponse(BaseModel):
    id: str
    ticket_id: str
    message: str
    sender_id: str
    sender_name: str
    sender_role: str  # owner, admin
    attachments: Optional[List[str]] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ============= ANALYTICS SCHEMAS =============

class SentimentCategory(str, Enum):
    SERVICE = "service"  # Pelayanan
    PRODUCT = "product"  # Produk
    AMBIANCE = "ambiance"  # Tempat
    PRICE = "price"  # Harga
    GENERAL = "general"  # Umum


class SentimentType(str, Enum):
    POSITIVE = "positive"
    NEUTRAL = "neutral"
    NEGATIVE = "negative"


class ReviewCreate(BaseModel):
    customer_id: str
    store_id: str
    rating: int = Field(..., ge=1, le=5)
    review_text: Optional[str] = None
    order_id: Optional[str] = None


class ReviewResponse(BaseModel):
    id: str
    customer_id: str
    customer_name: str
    store_id: str
    rating: int
    review_text: Optional[str] = None
    sentiment_category: SentimentCategory = SentimentCategory.GENERAL
    sentiment_type: SentimentType = SentimentType.NEUTRAL
    ai_analysis: Optional[str] = None  # AI-generated insights
    created_at: datetime

    class Config:
        from_attributes = True


class SentimentAnalysisResponse(BaseModel):
    total_reviews: int
    sentiment_breakdown: dict  # { "service": {"positive": 10, "neutral": 5, "negative": 2}, ... }
    overall_sentiment: dict  # { "positive": 50, "neutral": 30, "negative": 20 }
    top_keywords: List[str]  # Most mentioned words


class BehaviorAnalysisResponse(BaseModel):
    busiest_days: dict  # { "Monday": 45, "Tuesday": 30, ... }
    busiest_hours: dict  # { "08:00": 20, "12:00": 50, ... }
    peak_day: str
    peak_hour: str
    average_transaction_value: int


# ============= AI CHATBOT SCHEMAS =============

class ChatbotQuery(BaseModel):
    query: str  # User's question
    context: Optional[str] = None  # Additional context


class ChatbotResponse(BaseModel):
    answer: str  # AI's answer
    data_summary: Optional[dict] = None  # Structured data if applicable
    chart_data: Optional[dict] = None  # Data for visualization
    file_attachments: Optional[List[str]] = None  # Generated reports (CSV/PDF)


# ============= CUSTOMER SEGMENTATION SCHEMAS =============

class CustomerSegmentResponse(BaseModel):
    segment: CustomerSegment
    count: int
    customers: List[CustomerResponse]


class CampaignCreate(BaseModel):
    name: str
    target_segment: CustomerSegment  # NEW, ACTIVE, INACTIVE, LOYAL
    message_template: str
    target_store_ids: Optional[List[str]] = None
    scheduled_at: Optional[datetime] = None  # Schedule for later


class CampaignResponse(BaseModel):
    id: str
    name: str
    target_segment: CustomerSegment
    message_template: str
    target_count: int
    sent_count: int
    status: str  # scheduled, sending, completed
    created_by: str
    created_at: datetime
    sent_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ============= NEW REGISTRATION FLOW SCHEMAS =============

class OwnerRegistration(BaseModel):
    """Owner registration - no login required, instant access"""
    full_name: str = Field(..., min_length=2, description="Owner's full name")
    coffee_shop_name: str = Field(..., min_length=2, description="Coffee shop name")
    store_category: Optional[str] = Field("other", description="Store category (coffee_shop, restaurant, etc.)")
    whatsapp_number: str = Field(..., pattern=r'^\+?[0-9]{10,15}$', description="Active WhatsApp number")
    email: EmailStr = Field(..., description="Active email address")
    password: Optional[str] = Field(None, min_length=6, description="Password for login (optional, defaults to WhatsApp number)")
    survey_response_id: Optional[str] = Field(None, description="ID of the pre-registration survey response to link to this account")
    selected_plan_id: Optional[QuotaPlanId] = Field(None, description="Quota plan selected during the survey/registration flow (preference only — quota starts at 0 until a real top-up is paid)")


class OwnerRegistrationResponse(BaseModel):
    """Response after successful owner registration.

    If the owner selected a paid quota plan, payment_verification_required is True:
    access_token is omitted (login is blocked until an admin verifies the uploaded
    payment proof — see POST /registration/owner/{user_id}/payment-proof and the
    admin pending-payments endpoints). Otherwise access_token is issued immediately.
    """
    user_id: str
    store_id: str
    access_code: str  # Unique code for cashiers to use
    payment_verification_required: bool = False
    access_token: Optional[str] = None
    token_type: str = "bearer"


class RegistrationPaymentProofUpload(BaseModel):
    file_name: str
    file_url: str


# NOTE: RegistrationPaymentResponse is defined further below, after PaymentProof,
# since it references that type.


class CashierRegistration(BaseModel):
    """Cashier registration - requires owner's access code"""
    full_name: str = Field(..., min_length=2, description="Cashier's full name")
    coffee_shop_name: str = Field(..., min_length=2, description="Coffee shop name (must match owner's)")
    access_code: str = Field(..., min_length=6, max_length=10, description="Access code from owner")


class CashierRegistrationResponse(BaseModel):
    """Response after successful cashier registration"""
    user_id: str
    store_id: str
    owner_id: str
    access_token: str
    token_type: str = "bearer"


class AdminLogin(BaseModel):
    """Admin GiftuPoint login - Founder/Co-Founder/Others"""
    email: EmailStr = Field(..., description="Admin email (must be @nexaops.com or whitelisted)")
    access_code: str = Field(..., description="Admin access code")


class AdminLoginResponse(BaseModel):
    """Response after successful admin login"""
    user_id: str
    role: UserRole
    full_name: str
    access_token: str
    token_type: str = "bearer"


# ============= STORE UPDATE WITH ACCESS CODE =============

class StoreWithAccessCode(StoreResponse):
    """Store response with access code for owner"""
    access_code: str


# ============= TRANSACTION FEE SCHEMAS =============

class TransactionFee(BaseModel):
    """5% fee calculation for each transaction"""
    transaction_id: str
    transaction_amount: int
    fee_percentage: float = 5.0  # 5% fee
    fee_amount: int  # Calculated: transaction_amount * 0.05
    owner_id: str
    store_id: str
    created_at: datetime


class PaymentProof(BaseModel):
    """Payment proof uploaded by merchant"""
    file_name: str
    file_url: str
    uploaded_at: datetime


class RegistrationPaymentResponse(BaseModel):
    id: str
    owner_id: str
    store_id: str
    plan_id: QuotaPlanId
    quota: int
    amount: int
    payment_method: str
    status: TopupStatus
    payment_proof: Optional[PaymentProof] = None
    rejection_reason: Optional[str] = None
    verified_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


class InvoiceStatus(str, Enum):
    PENDING = "pending"
    PAID = "paid"
    VERIFIED = "verified"
    REJECTED = "rejected"
    OVERDUE = "overdue"


class MonthlyInvoice(BaseModel):
    """Monthly invoice for owner showing all fees"""
    id: str
    owner_id: str
    owner_name: str
    business_name: Optional[str] = None
    store_ids: List[str]
    month: int  # 1-12
    year: int
    total_transactions: int
    total_transaction_amount: int  # Total IDR processed (gross revenue)
    total_fee_amount: int  # Total 5% fee
    unique_code: int = 0  # Unique payment code (1-999) for bank transfer identification
    total_with_unique_code: int = 0  # Total fee + unique code (amount to transfer)
    invoice_status: InvoiceStatus  # pending, paid, verified, rejected, overdue
    system_status: str = "ACTIVE"
    billing_period_start: datetime  # 1st of billing month
    billing_period_end: datetime  # Last day of billing month
    payment_available_date: datetime  # When payment can be made (1st of next month)
    can_pay: bool = False  # True if current date >= payment_available_date
    due_date: datetime  # Payment deadline (e.g., 10th of next month)
    payment_proof: Optional[PaymentProof] = None
    verified_at: Optional[datetime] = None
    verified_by: Optional[str] = None  # Admin user ID who verified
    rejected_at: Optional[datetime] = None
    rejected_by: Optional[str] = None  # Admin user ID who rejected
    rejection_reason: Optional[str] = None  # Reason for rejection
    paid_at: Optional[datetime] = None
    created_at: datetime


class MonthlyInvoiceResponse(BaseModel):
    """Monthly invoice with detailed breakdown"""
    invoice: MonthlyInvoice
    transactions_breakdown: List[TransactionFee]  # All transactions for this month


class PaymentProofUpload(BaseModel):
    """Upload payment proof for invoice"""
    invoice_id: str
    file_name: str
    file_url: str  # URL where file is stored


class InvoiceVerification(BaseModel):
    """Admin verifies payment"""
    invoice_id: str
    verified: bool = True


class InvoiceRejection(BaseModel):
    """Admin rejects payment with reason"""
    invoice_id: str
    reason: str  # Reason for rejection


# ============= ADMIN DASHBOARD SCHEMAS =============

class MerchantBillingInfo(BaseModel):
    """Merchant billing information for admin dashboard"""
    merchant_id: str
    merchant_name: str
    business_name: Optional[str] = None
    email: str
    total_customers: int
    total_stores: int
    store_category: Optional[str] = None  # Primary store category
    month_revenue: int  # Gross revenue for the month
    month_fee_due: int  # 5% fee due
    unique_code: int = 0  # Unique payment code for bank transfer identification
    total_with_unique_code: int = 0  # Fee + unique code (what owner actually pays)
    billing_status: str = "trial"  # trial, trial_expired, active, suspended
    trial_expires_at: Optional[datetime] = None
    trial_days_remaining: Optional[int] = None
    activated_at: Optional[datetime] = None
    invoice_status: InvoiceStatus
    payment_proof: Optional[PaymentProof] = None
    invoice_id: Optional[str] = None
    rejection_reason: Optional[str] = None
    is_suspended: bool = False
    suspended_at: Optional[datetime] = None
    created_at: Optional[datetime] = None


class AdminDashboardSummary(BaseModel):
    """Summary statistics for admin dashboard"""
    total_active_merchants: int
    total_revenue: int  # 5% of all merchant revenues
    system_status: str = "ACTIVE"
    current_month: int
    current_year: int
    merchants_paid: int
    merchants_pending: int


class MerchantQuotaInfo(BaseModel):
    """Merchant quota/token information for admin dashboard — current-model replacement
    for MerchantBillingInfo above (trial/5%-fee/monthly-invoice)."""
    merchant_id: str
    merchant_name: str
    business_name: Optional[str] = None
    email: str
    whatsapp_number: Optional[str] = None
    total_customers: int
    total_stores: int
    store_category: Optional[str] = None
    quota_balance: int = 0
    quota_plan: Optional[QuotaPlanId] = None
    quota_expires_at: Optional[datetime] = None
    quota_status: str = "kritis"  # aman / kritis
    is_suspended: bool = False
    suspended_at: Optional[datetime] = None
    created_at: Optional[datetime] = None


class AdminDashboardQuotaSummary(BaseModel):
    """Current-model replacement for AdminDashboardSummary — no monthly billing cycle,
    revenue is total verified top-up/registration-payment income instead of a 5% cut."""
    total_active_merchants: int
    total_quota_revenue: int  # sum of verified registration_payments + quota_topups amounts
    merchants_aman: int
    merchants_perlu_top_up: int
    merchants_kritis: int
    pending_payment_verifications: int  # registration_payments + quota_topups awaiting admin action


# ============= SURVEY SCHEMAS =============

class SurveyResponseCreate(BaseModel):
    submitted_at: Optional[datetime] = None
    whatsapp_number: Optional[str] = None
    email: Optional[EmailStr] = None
    business_name: str
    business_category: str
    business_age: str
    monthly_revenue: str
    avg_transaction_value: str
    peak_hours: str
    customer_segment: str
    previous_loyalty: str
    pos_system: str
    promotion_activity: str
    goals: List[str]
    loyalty_target: str
    revenue_expectation: str
    referral_source: str
    additional_notes: Optional[str] = ""


class SurveyResponseOut(SurveyResponseCreate):
    id: str
    created_at: datetime
    owner_id: Optional[str] = None
    store_id: Optional[str] = None
    address: Optional[str] = None
    # whatsapp_number/address above reflect LIVE users/stores data when owner_id/store_id are
    # set (i.e. the survey was linked to a completed registration) — see GET /survey/admin.
    # Falls back to the original survey-submission snapshot when not yet linked.

    class Config:
        from_attributes = True


# ============= QUOTA / TOKEN BILLING SCHEMAS =============
# Replaces the legacy 5%-fee model (BillingStatus, MonthlyInvoice, TransactionFee above).
# 1 quota token = 1 successful transaction cycle (WA point notification OR reward redemption).

class QuotaPlan(BaseModel):
    """A purchasable quota package. Server-side source of truth for price/quota validation."""
    id: QuotaPlanId
    name: str
    quota: int
    price: int  # IDR, 0 for Enterprise (custom quote)
    original_price: Optional[int] = None
    active_days: Optional[int] = None  # None for Enterprise (custom)
    description: str
    features: List[str]
    is_popular: bool = False
    badge: Optional[str] = None


class QuotaBalanceResponse(BaseModel):
    owner_id: str
    quota_balance: int = 0
    quota_plan: Optional[QuotaPlanId] = None
    quota_expires_at: Optional[datetime] = None
    last_topup_at: Optional[datetime] = None
    status: str = "kritis"  # "aman", atau "kritis" (token <=10 ATAU sisa aktif <=7 hari)
    status_reason: str = "exhausted"  # "aman" / "token_low" / "expiry_soon" / "both" / "exhausted"
    updated_at: Optional[datetime] = None


class QuotaLedgerEntry(BaseModel):
    id: str
    owner_id: str
    delta: int  # negative = consumption, positive = top-up/adjustment
    balance_after: int
    reason: QuotaLedgerReason
    description: str
    related_id: Optional[str] = None  # transaction_id / redemption_id / topup_id
    created_by: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class QuotaTopupRequest(BaseModel):
    plan_id: QuotaPlanId
    payment_method: str = Field("bank_transfer", description="'qris' | 'va' | 'bank_transfer'")


class QuotaTopupResponse(BaseModel):
    id: str
    owner_id: str
    plan_id: QuotaPlanId
    quota: int
    amount: int
    payment_method: str
    status: TopupStatus
    payment_proof: Optional[PaymentProof] = None
    rejection_reason: Optional[str] = None
    verified_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


class QuotaTopupPaymentProofUpload(BaseModel):
    file_name: str
    file_url: str


class QuotaAdminAdjustment(BaseModel):
    delta: int = Field(..., description="Positive to credit, negative to debit")
    reason: str = Field(..., description="Explanation for manual adjustment, shown in the owner's ledger")


# ============= BUSINESS HEALTH SCORE (Primadona / Enterprise) =============

class HealthScoreComponents(BaseModel):
    consistency_score: float
    repeat_order_score: float
    retention_score: float
    data_quality_score: float


class HealthScoreResponse(BaseModel):
    owner_id: str
    score: Optional[int] = None  # 0-100, None if data_sufficient is False
    band: str  # "sehat" | "berkembang" | "perlu_perhatian" | "belum_cukup_data"
    data_sufficient: bool
    account_age_days: int
    components: HealthScoreComponents | dict = {}
    calculated_at: datetime


class ExportVerificationResponse(BaseModel):
    """Public, no-auth response for /verify/{export_id} — lets a bank/dinas confirm a
    Business Summary PDF is genuine without needing GiftuPoint credentials."""
    export_id: str
    business_name: str
    score: Optional[int] = None
    band: str
    issued_at: datetime
    valid: bool = True
