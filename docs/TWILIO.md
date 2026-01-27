# GiftuPoint - Twilio WhatsApp Integration Guide

**Provider**: Twilio WhatsApp Business API
**Migration Date**: December 2025
**Status**: Production-Ready
**Phone Number**: +6285123342224

---

## Table of Contents
1. [Overview](#overview)
2. [Setup Guide](#setup-guide)
3. [Cost Analysis](#cost-analysis)
4. [Code Configuration](#code-configuration)
5. [Hurdles & Solutions](#hurdles--solutions)

---

## Overview

### Why Twilio?

**Migrated from Meta WhatsApp** to Twilio for better developer experience.

| Aspect | Meta | Twilio | Winner |
|--------|------|--------|--------|
| **Setup Complexity** | Complex (FB Business Manager) | Simple (Direct signup) | 🏆 Twilio |
| **Python SDK** | ❌ No official | ✅ Official `twilio` package | 🏆 Twilio |
| **Documentation** | Good | Excellent | 🏆 Twilio |
| **BYON Support** | Limited | Full support | 🏆 Twilio |
| **Carousel Support** | 10 cards | 30 cards | 🏆 Twilio |
| **Support** | Community forum | 24/7 tickets | 🏆 Twilio |
| **Pricing** | ~Rp 500-1000/msg | ~Rp 500-1000/msg | 🟰 Tie |

**Result**: Twilio wins 6/7 categories, same pricing.

### What Twilio Provides

1. **WhatsApp Business API Access**
   - Official WhatsApp integration
   - Compliant with WhatsApp policies
   - Business verification handled by Twilio

2. **Message Types Supported**
   - ✅ Text messages
   - ✅ Template messages (pre-approved)
   - ✅ Interactive buttons (max 3)
   - ✅ Interactive lists / List-Picker (max 10 items)
   - ✅ Media messages (images, videos, documents)
   - ✅ Location messages
   - ✅ Dynamic Content Templates (via Content API)

3. **Developer Tools**
   - Python SDK (`twilio` package)
   - Content API for dynamic templates
   - Webhook infrastructure
   - Message delivery tracking
   - Signature verification
   - Sandbox for testing

---

## Setup Guide

### Step 1: Create Twilio Account (15 minutes)

1. **Sign Up**
   - Go to [https://www.twilio.com/try-twilio](https://www.twilio.com/try-twilio)
   - Enter email, password, phone number
   - Verify email and SMS code
   - You get **free trial credits** (~$15 USD)

2. **Get Credentials**
   - Navigate to **Console → Account → Settings**
   - Copy **Account SID**: `ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`
   - Copy **Auth Token**: `your_auth_token_here`
   - **Save securely** (never commit to git!)

3. **Access WhatsApp**
   - Go to **Console → Messaging → Try it out → Send a WhatsApp message**
   - This opens the WhatsApp Sandbox

### Step 2: WhatsApp Sandbox Setup (5 minutes)

**For Development/Testing:**

1. **Activate Sandbox**
   - Console → Messaging → WhatsApp → Sandbox
   - You'll see: `join <code-word>` (e.g., `join orange-tiger`)

2. **Connect Your Phone**
   - Open WhatsApp on your phone
   - Send message to `+1 415 523 8886` (Twilio sandbox number)
   - Send: `join orange-tiger` (your specific code)
   - You'll receive: "You are all set!"

3. **Test Sending**
   ```python
   from twilio.rest import Client

   client = Client(account_sid, auth_token)
   message = client.messages.create(
       from_='whatsapp:+14155238886',  # Sandbox number
       to='whatsapp:+6281234567890',   # Your phone
       body='Hello from GiftuPoint!'
   )
   print(message.sid)
   ```

**Sandbox Limitations:**
- ❌ Only for testing
- ❌ Pre-joined users only (must send "join" first)
- ❌ Twilio branding in messages
- ✅ Free (no message charges)

### Step 3: Request Production WhatsApp Number (3-5 days wait)

**For Production:**

1. **Request Access**
   - Console → Messaging → WhatsApp → Senders
   - Click "Request to access WhatsApp"

2. **Choose Number Type**
   - **Option A**: Use Twilio number (free, US/UK numbers)
   - **Option B**: BYON (Bring Your Own Number) - Indonesian number ✅

3. **Submit Indonesian Number** (BYON)
   - Enter: `+6285123342224`
   - Verify ownership (receive SMS code)
   - Submit business details:
     - Business Name: `PT. NEXAOPS SOLUSI LOYALITAS DIGITAL`
     - Category: `Software/Technology` or `Marketing/Loyalty Platform`
     - Website: Your website URL
     - Business Address: Indonesian address

4. **Wait for Approval**
   - WhatsApp reviews: **1-3 business days**
   - You'll receive email notification
   - Status: Pending → Approved

5. **Display Name Setup**
   - After approval, set display name: `GiftuPoint`
   - This is what customers see in WhatsApp

### Step 4: Create Message Templates (1 hour + 24-48h approval)

**Why Templates?**
- Marketing messages **outside 24h window** require pre-approved templates
- WhatsApp reviews templates to prevent spam

**Template Types:**
1. **UTILITY** - Transaction confirmations, receipts (low cost)
2. **MARKETING** - Promotions, offers (higher cost)
3. **AUTHENTICATION** - OTP, verification (lowest cost)

**How to Create:**

1. **Go to Content Editor**
   - Console → Messaging → Content Editor
   - Click "Create new Content"

2. **Template 1: Transaction Confirmation (UTILITY)**
   ```
   Name: transaction_confirmation
   Category: UTILITY
   Language: Indonesian (id)

   Body:
   ✅ Transaksi Berhasil!

   Anda mendapatkan {{1}} poin dari {{2}}.
   Total poin Anda sekarang: {{3}}

   Footer: GiftuPoint - Your Loyalty Wallet
   ```

3. **Template 2: Voucher Delivery (MARKETING)**
   ```
   Name: voucher_delivery
   Category: MARKETING
   Language: Indonesian (id)

   Header: Image (upload sample image)

   Body:
   🎁 Selamat! Voucher Anda dari {{1}}

   Reward: {{2}}
   Kode Voucher: {{3}}
   Berlaku hingga: {{4}}

   Tunjukkan kode ini ke kasir untuk menukarkan reward Anda!

   Footer: GiftuPoint
   ```

4. **Template 3: Promotional Offer (MARKETING)**
   ```
   Name: promotional_offer
   Category: MARKETING
   Language: Indonesian (id)

   Header: Image (optional)

   Body:
   📢 Promo Spesial dari {{1}}!

   {{2}}

   {{3}}

   Berlaku hingga: {{4}}

   Jangan lewatkan kesempatan ini!

   Footer: Powered by GiftuPoint
   ```

5. **Template 4: Welcome Message (MARKETING)**
   ```
   Name: welcome_category_carousel
   Category: MARKETING
   Language: Indonesian (id)

   Body:
   Halo {{1}}! 👋

   Selamat datang di program loyalitas {{2}}!

   Mulai kumpulkan poin dan tukarkan dengan reward menarik.

   Footer: Powered by GiftuPoint
   ```

6. **Submit for Approval**
   - Click "Submit for WhatsApp Approval"
   - **UTILITY templates**: 1-2 hours approval
   - **MARKETING templates**: 24-48 hours approval
   - Check status in Content Editor

7. **Copy Content SIDs**
   - After approval, each template gets a **Content SID**: `HXxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`
   - Copy all 4 Content SIDs for configuration

### Step 5: Configure Webhook (5 minutes)

1. **Get Your Backend URL**
   ```
   https://your-app-xyz.run.app/api/v1/whatsapp/twilio/webhook
   ```

2. **Set Webhook in Twilio**
   - Console → Messaging → WhatsApp → Sandbox Settings (or Production Settings)
   - **When a message comes in**:
     - URL: `https://your-app.run.app/api/v1/whatsapp/twilio/webhook`
     - Method: `HTTP POST`
   - **Status callback URL** (optional):
     - URL: Same as above
     - Method: `HTTP POST`

3. **Save Configuration**

4. **Test Webhook**
   - Send message to WhatsApp
   - Check Cloud Run logs:
   ```bash
   gcloud logging read "resource.type=cloud_run_revision" --limit 10
   ```
   - Should see: "Twilio webhook received from..."

---

## Cost Analysis

### Pricing Structure (Indonesia)

**Conversation-Based Pricing:**

| Conversation Type | Price (IDR) | Description |
|------------------|-------------|-------------|
| **Service** | FREE | User-initiated, 24h window |
| **Utility** | ~500 | Transactional (receipts, confirmations) |
| **Marketing** | ~1,000 | Promotional messages |
| **Authentication** | ~200 | OTP, verification codes |

**Session Window:**
- Customer sends message → **24-hour service window** opens
- Within 24h, you can send free messages
- After 24h, must use paid templates

### Cost Calculation Examples

**Scenario 1: Small Setup (10 Merchants)**

```
Monthly Transactions: 857
Breakdown:
- 857 transaction confirmations (UTILITY) = 857 × Rp 500 = Rp 428,500
- 100 reward redemptions (MARKETING) = 100 × Rp 1,000 = Rp 100,000
- 200 promotional broadcasts (MARKETING) = 200 × Rp 1,000 = Rp 200,000
- 500 service messages (FREE in 24h window) = Rp 0

TOTAL: Rp 728,500/month
Per merchant: Rp 72,850/month
Per transaction: Rp 850
```

**Scenario 2: Medium Setup (50 Merchants)**

```
Monthly Transactions: 4,285
Breakdown:
- 4,285 transaction confirmations = 4,285 × Rp 500 = Rp 2,142,500
- 500 reward redemptions = 500 × Rp 1,000 = Rp 500,000
- 1,000 promotional broadcasts = 1,000 × Rp 1,000 = Rp 1,000,000
- 2,500 service messages = Rp 0

TOTAL: Rp 3,642,500/month
Per merchant: Rp 72,850/month
Per transaction: Rp 850
```

**Scenario 3: Large Setup (500 Merchants)**

```
Monthly Transactions: 42,850
Breakdown:
- 42,850 transaction confirmations = Rp 21,425,000
- 5,000 reward redemptions = Rp 5,000,000
- 10,000 promotional broadcasts = Rp 10,000,000
- 25,000 service messages = Rp 0

TOTAL: Rp 36,425,000/month
Per merchant: Rp 72,850/month
Per transaction: Rp 850
```

**Key Insight:** Cost scales **linearly** with merchant count.

### Cost Optimization Strategies

1. **Use Service Window Wisely**
   ```python
   # If customer messaged within 24h, send free messages
   if within_24h_window:
       await send_text(message)  # FREE
   else:
       await send_template(content_sid)  # PAID
   ```

2. **Use UTILITY Templates**
   - UTILITY (Rp 500) vs MARKETING (Rp 1,000)
   - Transaction confirmations → UTILITY
   - Promotional offers → MARKETING

3. **Batch Broadcasts**
   - Send broadcasts once/week instead of daily
   - Reduce marketing conversation count

4. **Encourage User Initiation**
   - Prompt customers to send "POIN" to check points (opens free window)
   - Send QR code for easy WhatsApp initiation

### Monthly Budget Planning

| Merchants | Transactions/Month | WhatsApp Cost | GCP Cost | Total Cost |
|-----------|-------------------|---------------|----------|------------|
| 10 | 857 | Rp 728K | Rp 0* | Rp 728K |
| 50 | 4,285 | Rp 3.6M | Rp 50K | Rp 3.65M |
| 100 | 8,570 | Rp 7.3M | Rp 150K | Rp 7.45M |
| 500 | 42,850 | Rp 36M | Rp 500K | Rp 36.5M |

*GCP Free Tier: Cloud Run (2M requests/month), Firestore (50K reads/day)

---

## Code Configuration

### 1. Install Twilio SDK

**requirements.txt:**
```txt
# WhatsApp Integration - Twilio
twilio==9.0.4
httpx==0.26.0  # For Meta legacy support
requests==2.31.0
```

**Install:**
```bash
cd backend
pip install -r requirements.txt
```

### 2. Environment Variables

**Create `.env` file:**
```env
# ==================== TWILIO WHATSAPP ====================
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_WHATSAPP_NUMBER=+6285123342224

# Twilio Template Content SIDs (after approval)
TWILIO_TEMPLATE_WELCOME_CAROUSEL=HXxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_TEMPLATE_TRANSACTION_CONFIRMATION=HXxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_TEMPLATE_VOUCHER_DELIVERY=HXxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_TEMPLATE_PROMOTIONAL_OFFER=HXxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# Provider Selection
WHATSAPP_PROVIDER=twilio
```

**For Cloud Run (production):**
```bash
gcloud run services update giftupoint-backend \
  --region=asia-southeast2 \
  --update-env-vars \
  TWILIO_ACCOUNT_SID=ACxxxxxx,\
  TWILIO_AUTH_TOKEN=your_token,\
  TWILIO_WHATSAPP_NUMBER=+6285123342224,\
  WHATSAPP_PROVIDER=twilio,\
  TWILIO_TEMPLATE_WELCOME_CAROUSEL=HXxxxxxx,\
  TWILIO_TEMPLATE_TRANSACTION_CONFIRMATION=HXxxxxxx,\
  TWILIO_TEMPLATE_VOUCHER_DELIVERY=HXxxxxxx,\
  TWILIO_TEMPLATE_PROMOTIONAL_OFFER=HXxxxxxx
```

### 3. Update Config File

**backend/app/core/config.py:**
```python
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # Twilio WhatsApp
    TWILIO_ACCOUNT_SID: str
    TWILIO_AUTH_TOKEN: str
    TWILIO_WHATSAPP_NUMBER: str  # +6285123342224

    # Template Content SIDs
    TWILIO_TEMPLATE_WELCOME_CAROUSEL: str | None = None
    TWILIO_TEMPLATE_TRANSACTION_CONFIRMATION: str | None = None
    TWILIO_TEMPLATE_VOUCHER_DELIVERY: str | None = None
    TWILIO_TEMPLATE_PROMOTIONAL_OFFER: str | None = None

    # Provider toggle
    WHATSAPP_PROVIDER: str = "twilio"  # or "meta"

    class Config:
        env_file = ".env"

settings = Settings()
```

### 4. Initialize Twilio Client

**backend/app/services/whatsapp_twilio.py:**
```python
from twilio.rest import Client
from twilio.base.exceptions import TwilioRestException
from ..core.config import settings

class WhatsAppTwilioService:
    def __init__(self):
        self.account_sid = settings.TWILIO_ACCOUNT_SID
        self.auth_token = settings.TWILIO_AUTH_TOKEN
        self.from_number = f"whatsapp:{settings.TWILIO_WHATSAPP_NUMBER}"

        # Initialize Twilio client
        self.client = Client(self.account_sid, self.auth_token)

    async def send_text(self, to: str, message: str):
        """Send text message"""
        try:
            message = self.client.messages.create(
                from_=self.from_number,
                to=f"whatsapp:+{to}",
                body=message
            )
            return {"success": True, "message_id": message.sid}
        except TwilioRestException as e:
            return {"success": False, "error": e.msg}

    async def send_template(self, to: str, content_sid: str, variables: dict):
        """Send template message"""
        message = self.client.messages.create(
            from_=self.from_number,
            to=f"whatsapp:+{to}",
            content_sid=content_sid,
            content_variables=variables
        )
        return {"success": True, "message_id": message.sid}

# Singleton
twilio_service = WhatsAppTwilioService()
```

### 5. Webhook Handler

**backend/app/api/whatsapp_webhook_twilio.py:**
```python
from fastapi import APIRouter, Request, Form
from twilio.request_validator import RequestValidator
from ..core.config import settings
from ..services.whatsapp_twilio import twilio_service

router = APIRouter(prefix="/whatsapp/twilio", tags=["Twilio Webhook"])

@router.post("/webhook")
async def receive_twilio_webhook(
    request: Request,
    MessageSid: str = Form(...),
    From: str = Form(...),
    Body: str = Form(None),
    ButtonPayload: str = Form(None)
):
    """Receive webhooks from Twilio"""

    # Verify signature
    if not await verify_signature(request):
        raise HTTPException(403, "Invalid signature")

    # Extract phone number
    sender = From.replace("whatsapp:", "").replace("+", "")

    # Handle text message
    if Body:
        await handle_text_message(sender, Body)

    # Handle button click
    if ButtonPayload:
        await handle_button_click(sender, ButtonPayload)

    return {"status": "received"}

async def verify_signature(request: Request) -> bool:
    """Verify Twilio signature"""
    signature = request.headers.get("X-Twilio-Signature", "")
    url = str(request.url)
    params = await request.form()

    validator = RequestValidator(settings.TWILIO_AUTH_TOKEN)
    return validator.validate(url, dict(params), signature)
```

### 6. Main App Integration

**backend/app/main.py:**
```python
from fastapi import FastAPI
from app.api import whatsapp_webhook_twilio

app = FastAPI()

# Include Twilio webhook router
app.include_router(whatsapp_webhook_twilio.router, prefix="/api/v1")
```

### 7. Sending Messages Example

**Transaction notification:**
```python
from app.services.whatsapp_twilio import twilio_service

# Send transaction confirmation
await twilio_service.send_template(
    to="628123456789",
    content_sid=settings.TWILIO_TEMPLATE_TRANSACTION_CONFIRMATION,
    variables={
        "1": "50",  # points earned
        "2": "Coffee Shop A",  # merchant name
        "3": "125"  # total points
    }
)
```

**Interactive buttons:**
```python
await twilio_service.send_interactive_buttons(
    to="628123456789",
    body_text="Pilih menu:",
    buttons=[
        {"id": "btn_points", "title": "💎 Cek Poin"},
        {"id": "btn_rewards", "title": "🎁 Lihat Reward"}
    ]
)
```

**Interactive List-Picker (NEW!):**
```python
# Dynamic list-picker for Cek Poin feature
# Creates content template via Content API, sends, then cleans up
await whatsapp_service.send_points_list_picker(
    customer_phone="628123456789",
    customer_name="Budi",
    memberships_data=[
        {
            "store_id": "store_123",
            "store_name": "Kopi Kenangan",
            "points": 120,
            "tier": "Gold",
            "tier_emoji": "🥇"
        },
        {
            "store_id": "store_456", 
            "store_name": "Starbucks",
            "points": 50,
            "tier": "Bronze",
            "tier_emoji": "🥉"
        }
    ]
)
```

The list-picker creates a dynamic `twilio/list-picker` content template showing:
- Header with customer name and total points
- Selectable list items for each merchant
- Each item shows tier emoji + tier name + points
- When selected, triggers reward display for that store

---

## Hurdles & Solutions

### 1. Template Approval Delays ⚠️

**Problem:**
- Templates take 1-48 hours for approval
- Cannot send custom marketing messages without templates

**Solution:**
- ✅ Create 10-20 template variations upfront
- ✅ Plan campaigns ahead (educate owners)
- ✅ Use service window (24h) for custom messages
- ✅ Build template request feature in dashboard

**Workaround:**
```python
# Within 24h of customer message
if last_message_time < 24_hours_ago:
    # Can send any message (free!)
    await send_text(to, "Custom message here")
else:
    # Must use template (paid)
    await send_template(to, content_sid, variables)
```

### 2. Rate Limits (80 MPS) ⚠️

**Problem:**
- 80 messages/second hard limit
- Large broadcasts are slow

**Example:**
```
10,000 customers broadcast
= 10,000 / 80 = 125 seconds = 2+ minutes
```

**Solution:**
- ✅ Implement queue system (Celery + Redis)
- ✅ Batch sends with intelligent delay
- ✅ Request higher limit (400 MPS for text-only)
- ✅ Prioritize transactional over marketing messages

**Code:**
```python
import asyncio

async def send_broadcast(customers, message):
    """Send with rate limiting"""
    semaphore = asyncio.Semaphore(80)  # 80 concurrent

    async def send_with_limit(customer):
        async with semaphore:
            await twilio_service.send_text(customer.phone, message)
            await asyncio.sleep(0.0125)  # 80/sec = 0.0125s delay

    tasks = [send_with_limit(c) for c in customers]
    await asyncio.gather(*tasks)
```

### 3. Webhook Signature Verification Failures ⚠️

**Problem:**
- Signature validation fails randomly
- Causes webhook rejections

**Common causes:**
- URL mismatch (http vs https)
- Query parameters in URL
- Incorrect auth token

**Solution:**
```python
async def verify_signature(request: Request) -> bool:
    # Skip in development
    if settings.ENVIRONMENT == "development":
        return True

    signature = request.headers.get("X-Twilio-Signature", "")

    # MUST use exact URL Twilio called
    url = str(request.url)  # Including query params!

    # Get form params as dict
    form_data = await request.form()
    params = {k: v for k, v in form_data.items()}

    validator = RequestValidator(settings.TWILIO_AUTH_TOKEN)
    is_valid = validator.validate(url, params, signature)

    if not is_valid:
        logger.error(f"Invalid signature for URL: {url}")

    return is_valid
```

### 4. Phone Number Format Issues ⚠️

**Problem:**
- Twilio requires `whatsapp:+` prefix
- Customer numbers stored without prefix

**Solution:**
```python
def format_whatsapp_number(phone: str) -> str:
    """Format phone for Twilio"""
    # Remove existing prefix
    clean = phone.replace("whatsapp:", "").replace("+", "")

    # Add prefix
    return f"whatsapp:+{clean}"

# Usage
to_number = format_whatsapp_number("628123456789")
# Result: "whatsapp:+628123456789"
```

### 5. Template Variable Errors ⚠️

**Problem:**
- Wrong variable count or order
- Template send fails

**Example error:**
```
Template expects 3 variables, got 2
```

**Solution:**
```python
# Document template variables clearly
TEMPLATE_VARIABLES = {
    "transaction_confirmation": {
        "1": "points_earned",
        "2": "merchant_name",
        "3": "total_points"
    },
    "voucher_delivery": {
        "1": "merchant_name",
        "2": "reward_name",
        "3": "voucher_code",
        "4": "expiry_date"
    }
}

# Validate before sending
def send_transaction_notification(points, merchant, total):
    variables = {
        "1": str(points),  # Always string!
        "2": merchant,
        "3": str(total)
    }

    # Validate count
    expected = TEMPLATE_VARIABLES["transaction_confirmation"]
    if len(variables) != len(expected):
        raise ValueError(f"Expected {len(expected)} vars, got {len(variables)}")

    await send_template(content_sid, variables)
```

### 6. Sandbox vs Production Confusion ⚠️

**Problem:**
- Code works in sandbox, fails in production
- Different numbers (`+14155238886` vs `+6285123342224`)

**Solution:**
```python
# Use environment-based configuration
class Settings(BaseSettings):
    ENVIRONMENT: str = "development"

    @property
    def whatsapp_from_number(self) -> str:
        if self.ENVIRONMENT == "development":
            return "whatsapp:+14155238886"  # Sandbox
        else:
            return f"whatsapp:{self.TWILIO_WHATSAPP_NUMBER}"  # Production

# Usage
await client.messages.create(
    from_=settings.whatsapp_from_number,  # Auto-switch!
    to=to,
    body=message
)
```

---

## Testing Checklist

### Sandbox Testing
- [ ] Send text message
- [ ] Receive text message (webhook)
- [ ] Send template message
- [ ] Send interactive buttons
- [ ] Receive button click (webhook)
- [ ] Send media (image)

### Production Testing
- [ ] Phone number approved
- [ ] All templates approved
- [ ] Webhook configured
- [ ] Send transaction notification
- [ ] Send voucher delivery
- [ ] Send broadcast to 10 customers
- [ ] Monitor delivery rates
- [ ] Check costs in Twilio Console

### Security Testing
- [ ] Signature verification works
- [ ] Invalid signature rejected
- [ ] HTTPS only (no HTTP)
- [ ] Auth token not exposed in logs

---

## Monitoring & Debugging

### Check Message Status

```python
from twilio.rest import Client

client = Client(account_sid, auth_token)

# Get message status
message = client.messages('SMxxxxx').fetch()
print(message.status)  # queued, sent, delivered, failed

# Get error if failed
if message.error_code:
    print(f"Error {message.error_code}: {message.error_message}")
```

### Common Error Codes

| Code | Meaning | Solution |
|------|---------|----------|
| 63007 | Message blocked (spam) | Contact Twilio support |
| 63016 | Message too long | Split into multiple messages |
| 21211 | Invalid 'To' number | Check phone format |
| 21606 | Phone not on WhatsApp | Verify customer has WhatsApp |
| 63033 | Template not approved | Wait for approval or resubmit |

### Twilio Console Monitoring

1. **Message Logs**
   - Console → Monitor → Logs → Errors & Warnings
   - Filter by date, error code, phone number

2. **Usage Statistics**
   - Console → Monitor → Usage → WhatsApp
   - See message counts, costs, delivery rates

3. **Billing**
   - Console → Billing → Transactions
   - Track costs per message type

---

## Production Deployment Checklist

- [ ] **Twilio Account**
  - [ ] Created and verified
  - [ ] Payment method added
  - [ ] Account SID and Auth Token saved

- [ ] **WhatsApp Number**
  - [ ] Indonesian number requested (+6285123342224)
  - [ ] WhatsApp approved number
  - [ ] Display name set to "GiftuPoint"

- [ ] **Templates**
  - [ ] 4 templates created and approved
  - [ ] Content SIDs copied to `.env`
  - [ ] Templates tested in sandbox

- [ ] **Code**
  - [ ] Twilio SDK installed
  - [ ] Environment variables configured
  - [ ] Webhook handler deployed
  - [ ] Signature verification enabled

- [ ] **Webhook**
  - [ ] URL configured in Twilio Console
  - [ ] HTTPS endpoint (not HTTP)
  - [ ] Test message received successfully

- [ ] **Monitoring**
  - [ ] Cloud Logging configured
  - [ ] Error alerting set up
  - [ ] Cost alerts enabled in Twilio

---

## Cost Optimization Tips

1. **Use UTILITY templates** for transactional messages (cheaper)
2. **Leverage 24h service window** for free messages
3. **Batch broadcasts** weekly instead of daily
4. **Monitor usage** in Twilio Console
5. **Set budget alerts** to avoid surprise costs
6. **Request volume discounts** from Twilio for >100K messages/month

---

## Support Resources

- **Twilio Docs**: [twilio.com/docs/whatsapp](https://www.twilio.com/docs/whatsapp)
- **Python SDK**: [twilio.com/docs/libraries/python](https://www.twilio.com/docs/libraries/python)
- **Support**: Console → Help → Support (24/7 tickets)
- **Pricing**: [twilio.com/whatsapp/pricing](https://www.twilio.com/whatsapp/pricing)

---

**Last Updated**: December 2025
**Status**: ✅ Production-Ready
