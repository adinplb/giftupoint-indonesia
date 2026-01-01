# GiftuPoint - System Architecture Documentation

**Version**: 2.0 (Twilio)
**Last Updated**: December 2025
**Status**: Production-Ready

---

## Table of Contents
1. [Overview](#overview)
2. [How It Works](#how-it-works)
3. [Requirements](#requirements)
4. [Data Flow](#data-flow)
5. [Potential Hurdles](#potential-hurdles)

---

## Overview

### What is GiftuPoint?

GiftuPoint adalah **multi-tenant SaaS loyalty platform** yang memungkinkan multiple merchants (coffee shops, bakeries, retail stores) menjalankan program loyalitas pelanggan melalui WhatsApp dengan biaya terjangkau.

**Key Innovation:**
- **ONE WhatsApp number** (+6285123342224) melayani **MANY merchants**
- **ONE customer** bisa punya **MANY loyalty cards** dari berbagai merchant
- **ZERO app install** required - semua via WhatsApp

### Business Model

```
GiftuPoint (Platform)
    ↓
1 WhatsApp Number
    ↓
┌─────────────┬─────────────┬─────────────┐
│  Merchant A │  Merchant B │  Merchant C │
│ Coffee Shop │   Bakery    │ Restaurant  │
└─────────────┴─────────────┴─────────────┘
    ↓            ↓            ↓
┌──────────────────────────────────────────┐
│         Shared Customers Pool            │
│  Customer 1: Cards from A, B             │
│  Customer 2: Cards from B, C             │
│  Customer 3: Cards from A, B, C          │
└──────────────────────────────────────────┘
```

**Revenue Model:**
- Monthly subscription per merchant
- Transaction-based pricing
- WhatsApp message costs (pass-through + margin)

---

## How It Works

### Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    OWNER LAYER                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  React Dashboard (TypeScript + Tailwind)             │  │
│  │  - Manage customers, rewards, transactions           │  │
│  │  - Send broadcasts, view analytics                   │  │
│  │  - Real-time updates via React Query                 │  │
│  └────────────────────┬─────────────────────────────────┘  │
└─────────────────────────┼─────────────────────────────────┘
                          │ HTTPS REST API (JWT Auth)
                          ↓
┌─────────────────────────────────────────────────────────────┐
│                   BACKEND LAYER                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  FastAPI Backend (Python 3.11)                       │  │
│  │  - Cloud Run (Serverless, Auto-scaling)              │  │
│  │  - JWT Authentication + Multi-tenant Isolation       │  │
│  │  - Business Logic: Points, Rewards, Redemptions      │  │
│  └──────┬────────────────────────────────────┬──────────┘  │
└─────────┼────────────────────────────────────┼─────────────┘
          │                                    │
          │ Firestore API                      │ Twilio API
          ↓                                    ↓
┌──────────────────────────┐      ┌──────────────────────────┐
│  Google Firestore        │      │  Twilio WhatsApp API     │
│  (NoSQL Real-time DB)    │      │  (Business API)          │
│  - customers             │      │  - Send messages         │
│  - rewards               │      │  - Receive webhooks      │
│  - transactions          │      │  - Template messages     │
│  - broadcasts            │      │  - Interactive buttons   │
│  - memberships           │      │  - Media messages        │
└──────────────────────────┘      └───────────┬──────────────┘
                                              │ WhatsApp
                                              ↓
                          ┌─────────────────────────────────┐
                          │    CUSTOMER LAYER               │
                          │  WhatsApp on Mobile             │
                          │  - View loyalty cards           │
                          │  - Check points                 │
                          │  - Redeem rewards               │
                          │  - Receive notifications        │
                          └─────────────────────────────────┘
```

### Technology Stack

#### Backend
| Component | Technology | Purpose |
|-----------|------------|---------|
| **Framework** | FastAPI 0.109.0 | Async REST API server |
| **Language** | Python 3.11 | Type-safe, modern Python |
| **Database** | Google Firestore | NoSQL real-time database |
| **Storage** | Cloud Storage | Images, QR codes |
| **Hosting** | Cloud Run | Serverless container platform |
| **Authentication** | JWT (python-jose) | Stateless auth tokens |
| **WhatsApp** | Twilio API | WhatsApp Business integration |
| **AI** | OpenAI GPT-3.5 | Content generation (optional) |

#### Frontend
| Component | Technology | Purpose |
|-----------|------------|---------|
| **Framework** | React 18.2.0 | UI library |
| **Language** | TypeScript | Type-safe JavaScript |
| **State** | Zustand 4.4.7 | Lightweight state management |
| **Data Fetching** | TanStack Query 5.17.0 | Server state caching |
| **Forms** | React Hook Form | Form validation |
| **Styling** | Tailwind CSS 3.4.1 | Utility-first CSS |
| **Build** | Vite 5.0.11 | Fast build tool |
| **Router** | React Router v6 | Client-side routing |

#### Infrastructure
| Component | Technology | Purpose |
|-----------|------------|---------|
| **Cloud Platform** | Google Cloud Platform | Infrastructure |
| **Region** | asia-southeast2 (Jakarta) | Low latency for Indonesia |
| **CI/CD** | Cloud Build | Automated deployment |
| **Secrets** | Secret Manager | Secure credential storage |
| **Monitoring** | Cloud Logging | Application logs |

### Multi-Tenant Architecture

**Critical Design:** ONE codebase, ONE database, MANY isolated tenants

#### Data Isolation Strategy

```python
# Every Firestore document has owner_id
rewards_collection = {
    "reward_123": {
        "id": "reward_123",
        "owner_id": "owner_abc",  # ← Tenant identifier
        "name": "Gratis 1 Donat",
        "points_required": 50
    }
}

# Every API query MUST filter by owner_id
def get_rewards(current_user):
    return db.query(
        "rewards",
        filters=[
            ("owner_id", "==", current_user.owner_id)  # ← Isolation
        ]
    )
```

#### JWT Token Structure

```json
{
  "sub": "user_123",
  "owner_id": "owner_abc",  // ← Injected into all queries
  "email": "owner@coffee.com",
  "exp": 1735430400
}
```

**Middleware auto-injects `owner_id` into request context** → Zero chance of cross-tenant data access.

#### Multi-Card Membership Model

```javascript
// Customer document structure
{
  "id": "628123456789",  // WhatsApp number
  "name": "John Doe",
  "memberships": [
    {
      "merchant_id": "owner_abc",
      "merchant_name": "Coffee Shop A",
      "points": 125,
      "tier": "silver",
      "transactions_count": 15,
      "last_visit": "2025-12-15"
    },
    {
      "merchant_id": "owner_xyz",
      "merchant_name": "Bakery B",
      "points": 200,
      "tier": "gold",
      "transactions_count": 23,
      "last_visit": "2025-12-18"
    }
  ]
}
```

**ONE customer, MANY merchants** - unique to GiftuPoint!

---

## Requirements

### Functional Requirements

#### For Merchants (Owner Dashboard)
- ✅ **Customer Management**: Add, view, search customers by WhatsApp number
- ✅ **Reward Management**: Create, edit, activate/deactivate rewards
- ✅ **Transaction Recording**: Record purchases → auto-calculate points
- ✅ **Broadcast Campaigns**: Send promotional messages to all customers
- ✅ **Analytics Dashboard**: View customer count, transaction stats, top customers
- ✅ **QR Code Generation**: Generate QR code for customer onboarding
- ✅ **Point Rules Configuration**: Set conversion rate (Rp → Points)
- ✅ **Store Management**: Manage store details, operating hours

#### For Customers (WhatsApp Interface)
- ✅ **Multi-Card Wallet**: View all loyalty cards in one carousel
- ✅ **Check Points**: Real-time points balance per merchant
- ✅ **Browse Rewards**: Interactive list of available/locked rewards
- ✅ **Redeem Rewards**: Exchange points for vouchers
- ✅ **Transaction History**: View past purchases and points earned
- ✅ **Receive Notifications**: Auto-notification when points earned
- ✅ **View Promotions**: See latest offers from merchants
- ✅ **Interactive Buttons**: Quick actions (Check Points, View Rewards, etc.)

### Non-Functional Requirements

#### Performance
- **API Response Time**: < 500ms (p95)
- **Database Query Time**: < 100ms (indexed queries)
- **WhatsApp Message Delivery**: < 2 seconds end-to-end
- **Dashboard Load Time**: < 2 seconds (first contentful paint)

#### Scalability
- **Concurrent Users**: 100-1000 simultaneous API requests
- **Database**: Handle 1M+ documents
- **WhatsApp**: 80 messages/second (Twilio limit)
- **Auto-scaling**: 0 → 100 Cloud Run instances

#### Security
- **Authentication**: JWT with 24-hour expiration
- **Authorization**: Row-level multi-tenant isolation
- **Webhook Security**: Twilio signature verification
- **HTTPS**: All traffic encrypted
- **Data Privacy**: GDPR-compliant data handling

#### Availability
- **Uptime SLA**: 99.9% (Cloud Run SLA: 99.95%)
- **Backup**: Firestore automatic backups
- **Disaster Recovery**: Multi-region failover (optional)

#### Cost Efficiency
- **Target**: < Rp 500K/month for 10 merchants
- **Variable Cost**: Rp 367/transaction
- **Fixed Cost**: GCP free tier + WhatsApp API

---

## Data Flow

### Flow 1: Owner Creates Reward

```
┌─────────────┐
│ Owner       │
│ Dashboard   │
└──────┬──────┘
       │ 1. POST /api/v1/rewards
       │    {name: "Free Coffee", points: 100}
       ↓
┌─────────────────────┐
│ FastAPI Backend     │
│ - Validate input    │
│ - Extract owner_id  │
│   from JWT token    │
└──────┬──────────────┘
       │ 2. db.create("rewards", {...})
       ↓
┌─────────────────────┐
│ Firestore           │
│ rewards/reward_123  │
│ {                   │
│   id: "reward_123", │
│   owner_id: "abc",  │
│   name: "Free Coffee"│
│   points: 100       │
│ }                   │
└─────────────────────┘

Result: Reward created, immediately available for customer redemption
```

### Flow 2: Customer Checks Loyalty Cards

```
┌─────────────┐
│ Customer    │
│ WhatsApp    │
└──────┬──────┘
       │ 1. Sends "KARTU"
       ↓
┌─────────────────────┐
│ Twilio WhatsApp API │
│ - Receives message  │
└──────┬──────────────┘
       │ 2. POST /whatsapp/twilio/webhook
       │    From=whatsapp:+628123456789
       │    Body=KARTU
       ↓
┌─────────────────────────────────────┐
│ FastAPI Webhook Handler             │
│ 1. Extract phone: 628123456789      │
│ 2. Query customer by WhatsApp       │
│ 3. Get all memberships              │
└──────┬──────────────────────────────┘
       │ 3. db.query("customers", ...)
       ↓
┌─────────────────────┐
│ Firestore           │
│ Returns:            │
│ {                   │
│   memberships: [    │
│     {merchant_id: A,│
│      points: 125},  │
│     {merchant_id: B,│
│      points: 200}   │
│   ]                 │
│ }                   │
└──────┬──────────────┘
       │ 4. Build carousel message
       ↓
┌─────────────────────┐
│ FastAPI             │
│ twilio_service.     │
│ send_loyalty_cards_ │
│ carousel()          │
└──────┬──────────────┘
       │ 5. POST to Twilio API
       │    content_type: interactive_list
       ↓
┌─────────────────────┐
│ Twilio WhatsApp API │
│ - Sends message     │
└──────┬──────────────┘
       │ 6. WhatsApp message delivered
       ↓
┌─────────────┐
│ Customer    │
│ Sees:       │
│ ┌─────────┐│
│ │ Card A  ││
│ │ 125 pts ││
│ ├─────────┤│
│ │ Card B  ││
│ │ 200 pts ││
│ └─────────┘│
└─────────────┘

Total time: < 2 seconds (real-time!)
```

### Flow 3: Customer Redeems Reward

```
┌─────────────┐
│ Customer    │
│ WhatsApp    │
└──────┬──────┘
       │ 1. Clicks "🎁 Lihat Reward"
       │    (ButtonPayload=rewards_owner_abc)
       ↓
┌─────────────────────┐
│ Twilio Webhook      │
└──────┬──────────────┘
       │ 2. POST /whatsapp/twilio/webhook
       │    ButtonPayload=rewards_owner_abc
       ↓
┌─────────────────────────────────────┐
│ FastAPI                             │
│ 1. Extract merchant_id from payload │
│ 2. Query rewards for this merchant  │
│ 3. Query customer points            │
│ 4. Separate available/locked        │
└──────┬──────────────────────────────┘
       │ 3. db.query("rewards", owner_id="abc")
       ↓
┌─────────────────────┐
│ Firestore           │
│ Returns 5 rewards   │
│ - 2 available       │
│ - 3 locked          │
└──────┬──────────────┘
       │ 4. Send interactive list
       ↓
┌─────────────┐
│ Customer    │
│ Sees list:  │
│ ✅ Available│
│  • Reward A │
│  • Reward B │
│ 🔒 Locked   │
│  • Reward C │
└──────┬──────┘
       │ 5. Selects "Reward A"
       │    (ListReplyId=reward_123)
       ↓
┌─────────────────────┐
│ Twilio Webhook      │
└──────┬──────────────┘
       │ 6. POST /whatsapp/twilio/webhook
       │    ListReplyId=reward_123
       ↓
┌─────────────────────────────────────┐
│ FastAPI Redemption Logic            │
│ 1. Get reward details               │
│ 2. Check customer points >= required│
│ 3. FIRESTORE TRANSACTION:           │
│    - Deduct points                  │
│    - Create redemption record       │
│    - Generate voucher code          │
└──────┬──────────────────────────────┘
       │ 7. Atomic Firestore transaction
       ↓
┌─────────────────────┐
│ Firestore           │
│ Updated:            │
│ - points: 125→75    │
│ - redemptions +1    │
│ - voucher: ABC12345 │
└──────┬──────────────┘
       │ 8. Send voucher via template
       ↓
┌─────────────────────┐
│ Twilio Template API │
│ content_sid: HXxxxx │
│ variables: {        │
│   1: "Merchant A",  │
│   2: "Free Coffee", │
│   3: "ABC12345",    │
│   4: "30 hari"      │
│ }                   │
└──────┬──────────────┘
       │ 9. WhatsApp message sent
       ↓
┌─────────────┐
│ Customer    │
│ Receives:   │
│ 🎁 Voucher! │
│ Code:       │
│ ABC12345    │
└─────────────┘

Total time: < 3 seconds
Points deducted atomically (race condition safe!)
```

### Flow 4: Owner Sends Broadcast

```
┌─────────────┐
│ Owner       │
│ Dashboard   │
└──────┬──────┘
       │ 1. POST /api/v1/broadcasts
       │    {
       │      title: "Flash Sale 50%",
       │      message: "...",
       │      target: "all_customers"
       │    }
       ↓
┌─────────────────────────────────────┐
│ FastAPI Backend                     │
│ 1. Validate broadcast data          │
│ 2. Get all customers for this owner │
│ 3. Create broadcast record          │
└──────┬──────────────────────────────┘
       │ 2. db.query("customers", owner_id="abc")
       ↓
┌─────────────────────┐
│ Firestore           │
│ Returns: 100        │
│ customers with      │
│ membership to       │
│ this owner          │
└──────┬──────────────┘
       │ 3. Loop & send to each customer
       ↓
┌─────────────────────┐
│ FastAPI             │
│ for customer in     │
│ customers:          │
│   twilio_service.   │
│   send_text()       │
└──────┬──────────────┘
       │ 4. POST to Twilio (100 requests)
       │    Rate limit: 80 msg/sec
       │    Time: ~1.25 seconds
       ↓
┌─────────────────────┐
│ Twilio WhatsApp API │
│ - Queues 100 msgs   │
│ - Delivers gradually│
└──────┬──────────────┘
       │ 5. WhatsApp messages delivered
       ↓
┌─────────────┐
│ 100         │
│ Customers   │
│ receive     │
│ broadcast   │
└─────────────┘

Total time: 2-10 seconds for 100 customers
Cost: 100 messages × Rp 1,000 = Rp 100,000
```

---

## Potential Hurdles

### 1. Firestore Query Limitations ⚠️ HIGH SEVERITY

**Problem:**
Firestore is NoSQL → **NO JOINs**, **NO complex aggregations**

**Cannot do:**
```sql
-- This is IMPOSSIBLE in Firestore:
SELECT
  customers.name,
  SUM(transactions.amount) as total_spent
FROM customers
JOIN transactions ON customers.id = transactions.customer_id
WHERE transactions.created_at > '2025-01-01'
  AND transactions.owner_id = 'abc'
GROUP BY customers.name
HAVING total_spent > 100000
ORDER BY total_spent DESC
LIMIT 10
```

**Current workaround:**
```python
# Fetch ALL transactions
transactions = db.query("transactions",
                       filters=[("owner_id", "==", "abc")])

# Client-side aggregation (SLOW!)
customer_totals = {}
for txn in transactions:
    if txn.customer_id not in customer_totals:
        customer_totals[txn.customer_id] = 0
    customer_totals[txn.customer_id] += txn.amount

# Sort and limit in Python
top_customers = sorted(customer_totals.items(),
                      key=lambda x: x[1],
                      reverse=True)[:10]
```

**Impact:**
- ❌ Advanced analytics **very difficult**
- ❌ Business intelligence queries **slow**
- ❌ Owner dashboard "Top Customers" feature **limited**

**Mitigation:**
1. **Short-term**: Denormalize data (store aggregates in separate collections)
2. **Long-term**: Migrate to PostgreSQL for analytics workload
3. **Alternative**: Use BigQuery for OLAP queries (export Firestore → BigQuery)

**Cost to fix:** High (redesign DB schema + migration)

---

### 2. Firestore Cost at Scale ⚠️ MEDIUM SEVERITY

**Current pricing:**
- **Free tier**: 50K reads/day
- **After that**: $0.06 per 100K reads

**Scenario:**
```
Customer opens WhatsApp → Checks 3 cards
  = 3 membership reads

Customer clicks "🎁 Lihat Reward"
  = 1 membership read + 50 reward reads = 51 reads

Customer clicks "📊 Riwayat"
  = 1 membership read + 100 transaction reads = 101 reads

TOTAL per active session: ~155 reads
```

**At scale:**
| Daily Active Users | Reads/Day | Cost/Month |
|-------------------|-----------|------------|
| 100 | 15,500 | $0 (free tier) |
| 1,000 | 155,000 | ~$3 |
| 10,000 | 1,550,000 | ~$30 |
| 100,000 | 15,500,000 | ~$300 |

**Mitigation:**
1. Add **Redis caching** for frequently accessed data (rewards, point rules)
2. **Optimize queries** (fetch only needed fields)
3. **Batch reads** where possible
4. Monitor with **budget alerts**

**Cost to fix:** Medium (add Redis ~$10/month + dev time)

---

### 3. WhatsApp Template Approval Bottleneck ⚠️ MEDIUM SEVERITY

**Problem:**
- Marketing messages **MUST use pre-approved templates**
- Approval time: **1-48 hours** (sometimes longer)
- Cannot send custom messages outside 24h window

**Real scenario:**
```
Owner: "Besok Lebaran! Mau blast promo spesial custom message!"
You: "Harus submit template dulu ke WhatsApp, tunggu 1-2 hari approval"
Owner: "Tapi besok sudah Lebaran, too late!"
You: "Sorry, WhatsApp policy 🤷"
```

**Impact:**
- ❌ **Low flexibility** for spontaneous marketing
- ❌ Owner frustration
- ❌ Lost revenue opportunities

**Workaround:**
- Create **10-20 template variations** upfront
- Educate owners to **plan campaigns ahead**
- Use **session window** (24h after customer replies) for custom messages

**Mitigation:**
- Impossible to bypass (WhatsApp platform limitation)
- Accept as constraint
- Build feature to request template creation via dashboard (auto-submit to Twilio)

**Cost to fix:** Low (UX improvement only)

---

### 4. Single Point of Failure: Cloud Run ⚠️ LOW SEVERITY

**Current architecture:**
```
Twilio Webhook → Cloud Run → Firestore
                    ↓
                 (SPOF!)
```

**Risk:**
- Cloud Run downtime = No webhook processing
- Customer messages lost (Twilio retries for 24h, but UX bad)

**GCP SLA:**
- Cloud Run: **99.95% uptime**
- = **22 minutes downtime/month** allowed

**Mitigation:**
1. **Multi-region deployment** (asia-southeast2 + us-central1)
   - Problem: Firestore single-region writes → data consistency issues
   - Cost: 2x infrastructure

2. **Fallback webhook** (secondary Cloud Run instance)
   - Simpler, lower cost
   - Twilio can retry to fallback URL

3. **Accept SLA** (99.95% is industry standard)
   - Most cost-effective
   - 22 min/month acceptable for MVP

**Recommendation:** Accept SLA for now, implement multi-region if SLA becomes issue.

**Cost to fix:** High (multi-region) or Low (accept SLA)

---

### 5. No Caching Layer ⚠️ LOW SEVERITY

**Current flow:**
```
Customer clicks button → Firestore query (10-50ms)
Customer clicks SAME button → Firestore query AGAIN (10-50ms)
```

**Data that could be cached:**
- Rewards list (rarely changes)
- Point rules (almost never changes)
- Customer memberships (changes only on transaction)

**Impact:**
- Higher Firestore read costs
- Slightly slower queries

**Why no cache?**
- **Requirement**: Owner dashboard updates → instant in WhatsApp (real-time)
- Adding Redis → more complexity (1 more service)
- Design decision: **Simplicity > Optimization**

**Mitigation:**
- Add Redis when cost becomes issue (>$50/month Firestore)
- Use in-memory cache for rarely changing data (point rules)

**Cost to fix:** Medium (Redis $10/month + cache invalidation logic)

---

### 6. WhatsApp Rate Limits ⚠️ MEDIUM SEVERITY

**Hard limits:**
- **80 messages/second** (default)
- **400 messages/second** (text-only, after request to Twilio)
- **Cannot exceed** even with higher payment

**Scenario:**
```
Owner has 10,000 customers
Sends broadcast "Flash Sale!"

System sends 10,000 messages
= 10,000 / 80 = 125 seconds = 2+ minutes

During peak (5 owners blast simultaneously):
= 50,000 messages / 80 = 10+ minutes delay
```

**Impact:**
- ❌ Large broadcasts are **slow**
- ❌ Cannot do "instant" time-sensitive notifications
- ❌ Bottleneck is WhatsApp API, not infrastructure

**Mitigation:**
1. **Queue system** (Celery + Redis) for broadcast scheduling
2. **Batch sending** with intelligent delay
3. **Prioritize** transactional messages over marketing
4. **Request higher limit** from Twilio (400 MPS)

**Cost to fix:** Medium (queue system + Redis)

---

### 7. Multi-Tenant Security Risk ⚠️ HIGH SEVERITY

**Current isolation:**
```python
# Application-layer filtering
rewards = db.query("rewards",
                   filters=[("owner_id", "==", current_user.owner_id)])
```

**Risk:**
- If developer **forgets to filter** → data leak
- If JWT **compromised** → impersonate owner
- No database-level security rules

**Potential exploit:**
```python
# DANGEROUS CODE (if developer makes mistake):
def get_reward(reward_id):
    return db.get("rewards", reward_id)  # ← NO OWNER CHECK!

# Attacker can access ANY reward by guessing ID
```

**Mitigation:**
1. **Code review** mandatory for all PRs
2. **Unit tests** for multi-tenant isolation
3. **Firestore Security Rules** (database-level enforcement):
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /rewards/{rewardId} {
      allow read, write: if request.auth.token.owner_id == resource.data.owner_id;
    }
  }
}
```

4. **Automated security scans** (SonarQube, Snyk)

**Recommendation:** Implement Firestore Security Rules ASAP (high priority)

**Cost to fix:** Low (1-2 days implementation)

---

### 8. No Background Jobs / Scheduled Tasks ⚠️ MEDIUM SEVERITY

**Cloud Run is request-driven:**
- No native cron jobs
- No long-running background workers

**Use cases that are difficult:**
```
❌ Send daily summary report at 9 AM
❌ Auto-expire vouchers after 30 days
❌ Clean up old transactions monthly
❌ Send "inactive customer" reminder after 7 days
❌ Generate monthly analytics report
```

**Workaround:**
- **Cloud Scheduler** → triggers Cloud Run endpoint
- Example:
```yaml
# Cloud Scheduler job
schedule: "0 9 * * *"  # Every day at 9 AM
target: https://your-app.run.app/api/v1/cron/daily-summary
```

**Mitigation:**
- Cloud Scheduler: $0.10/job/month (very cheap)
- Cloud Functions for simple tasks
- For complex workflows: Cloud Tasks + queues

**Cost to fix:** Low (Cloud Scheduler setup)

---

### 9. Testing Complexity ⚠️ LOW SEVERITY

**Challenge:**
```
Testing webhook flow requires:
1. Mock Twilio webhook request
2. Mock Firestore database
3. Mock Twilio API response
4. Verify WhatsApp message sent

= 4 layers of mocking per test!
```

**Current approach:**
- Heavy unit tests with mocks
- Limited integration tests
- Manual testing via Postman

**Risk:**
- Production bugs not caught in tests
- Regression bugs when refactoring

**Mitigation:**
1. **Firestore Emulator** for local testing
2. **Twilio Test Credentials** for sandbox
3. **Contract testing** (Pact) for API boundaries
4. **E2E tests** (Playwright) for critical flows

**Cost to fix:** Medium (test infrastructure setup)

---

### 10. No Real-Time Monitoring ⚠️ MEDIUM SEVERITY

**Currently missing:**
- ❌ Error tracking (Sentry, Rollbar)
- ❌ Performance monitoring (New Relic, DataDog)
- ❌ Custom business metrics (redemption rate, engagement)
- ❌ Alerting (PagerDuty, Slack alerts)

**Impact:**
```
Production bug occurs
→ Customer complains to owner
→ Owner emails support
→ Check Cloud Logs manually
→ Find error
→ Fix and deploy
= 30 min - 2 hours response time
```

**With monitoring:**
```
Production error
→ Sentry catches exception
→ Slack alert sent
→ Developer fixes immediately
= 5-15 minutes response time
```

**Mitigation:**
1. **Sentry** for error tracking ($29/month)
2. **Cloud Monitoring** dashboards (free with GCP)
3. **Uptime checks** (Google Cloud Monitoring)
4. **Custom metrics** exported to Prometheus/Grafana

**Cost to fix:** Low (Sentry + setup time)

---

## Summary: Risk Matrix

| Hurdle | Severity | Likelihood | Impact on Scale | Mitigation Cost |
|--------|----------|------------|-----------------|-----------------|
| Firestore query limits | 🔴 High | High | Blocks analytics | High |
| Firestore cost | 🟡 Medium | Medium | Linear growth | Medium |
| Template approval | 🟡 Medium | High | Marketing friction | Low |
| Cloud Run SPOF | 🟢 Low | Low | Rare downtime | High |
| No caching | 🟢 Low | Medium | Cost increase | Medium |
| WhatsApp rate limits | 🟡 Medium | High | Slow broadcasts | Medium |
| Security risk | 🔴 High | Low | Data breach | Low |
| No background jobs | 🟡 Medium | Medium | Feature limits | Low |
| Testing complexity | 🟢 Low | Medium | Dev velocity | Medium |
| No monitoring | 🟡 Medium | High | Slow incidents | Low |

**Priority fixes:**
1. 🔴 Firestore Security Rules (1-2 days)
2. 🔴 Error monitoring (Sentry) (1 day)
3. 🟡 Cloud Scheduler for cron jobs (2 days)
4. 🟡 Redis caching (1 week)

---

## Conclusion

**Architecture ini optimal untuk:**
- ✅ MVP to 1,000 merchants
- ✅ Fast iteration & deployment
- ✅ Cost-effective ($300-500/month for 10 merchants)
- ✅ Proven tech stack (GCP + Twilio)

**Requires rearchitecture when:**
- ❌ Need complex analytics (migrate to PostgreSQL)
- ❌ Scale beyond 10K merchants (multi-region, caching)
- ❌ Firestore cost > $100/month (add Redis)

**Trade-offs accepted:**
- Firestore limitations for simplicity
- No caching for real-time guarantee
- Twilio vendor lock-in for better DX

This is a **conscious engineering decision** for speed-to-market.

