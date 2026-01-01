# 🎁 GiftuPoint - Multi-Tenant WhatsApp Loyalty Platform

**Version**: 2.0 (Twilio)
**WhatsApp**: +6285123342224
**Provider**: Twilio WhatsApp Business API (Migrated from Meta)
**Architecture**: Multi-Tenant SaaS
**Region**: Indonesia (Jakarta)

---

## 🚀 QUICK START

**Deploy GiftuPoint to production in 3 steps:**

1. **Read Architecture** → [ARCHITECTURE.md](./ARCHITECTURE.md) - Understand how it works
2. **Setup Twilio** → [TWILIO.md](./TWILIO.md) - WhatsApp integration (15 min)
3. **Deploy to GCP** → [GCP.md](./GCP.md) - Cloud infrastructure (20 min)

**📚 Complete Documentation:**
- 🏗️ **[ARCHITECTURE.md](./ARCHITECTURE.md)** - System design, data flow, potential hurdles
- 📱 **[TWILIO.md](./TWILIO.md)** - WhatsApp setup, cost analysis, troubleshooting
- ☁️ **[GCP.md](./GCP.md)** - Cloud deployment, monitoring, optimization

---

## 📖 WHAT IS GIFTUPOINT?

GiftuPoint is a **multi-tenant WhatsApp-based loyalty platform** for Indonesian coffee shops and retail stores.

### **🎯 Core Features:**

**For Business Owners:**
- ✅ Manage customers, points, and rewards
- ✅ Create and send promotional campaigns
- ✅ Track analytics and transactions
- ✅ QR code generation for easy customer onboarding
- ✅ AI-powered content generation (optional)

**For Customers (via WhatsApp):**
- ✅ Receive points automatically after purchase
- ✅ View points balance via interactive menu
- ✅ Browse rewards catalog
- ✅ Redeem rewards instantly
- ✅ Get promotional offers from merchants
- ✅ **🎴 Multi-Card Wallet** - Manage loyalty cards from MULTIPLE merchants in ONE WhatsApp!

**Advanced WhatsApp Features:**
- ✅ **Carousel Messages** - Interactive product showcases
- ✅ **Button Menus** - Quick actions (Check Points, View Rewards)
- ✅ **Interactive Lists** - Browse and select rewards
- ✅ **Template Messages** - Professional notifications
- ✅ **Image Messages** - Promotional posters, QR codes
- ✅ **Promotional Campaigns** - Owner dashboard → Broadcast to customers
- ✅ **🔥 Multi-Card Carousel** - Swipeable loyalty cards (LEFT/RIGHT swipe)

---

## 🏗️ ARCHITECTURE

### **Multi-Tenant Design:**

```
┌─────────────────────────────────────────────────────────┐
│                    GiftuPoint Platform                   │
│            ONE Backend, MANY Business Owners             │
└─────────────────────────────────────────────────────────┘
                          │
         ┌────────────────┼────────────────┐
         │                │                │
    ┌────▼───┐      ┌────▼───┐      ┌────▼───┐
    │Owner 1 │      │Owner 2 │      │Owner N │
    │Coffee A│      │Coffee B│      │Coffee C│
    └────┬───┘      └────┬───┘      └────┬───┘
         │                │                │
    ┌────▼───┐      ┌────▼───┐      ┌────▼───┐
    │ 428    │      │ 428    │      │ 428    │
    │Customers│     │Customers│     │Customers│
    └────────┘      └────────┘      └────────┘

         ALL receive messages from:
         📱 WhatsApp: +6285123342224
         But content is personalized per merchant!
```

### **Tech Stack:**

```yaml
Backend:
  - FastAPI (Python)
  - Firestore (NoSQL database)
  - Cloud Storage (images)
  - Cloud Run (serverless)

WhatsApp:
  - Meta Business API
  - Official BSP
  - Template messages
  - Interactive messages

Infrastructure:
  - GCP (Google Cloud Platform)
  - Docker
  - Cloud Build (CI/CD)
  - Secret Manager

Multi-Tenant Isolation:
  - owner_id in all collections
  - Each owner sees only their data
  - Single WhatsApp number for all
```

---

## 💰 COST BREAKDOWN

### **Small Platform (10 Merchants):**

```yaml
Transactions: 857/month

GCP:
  Cloud Run:     Rp 0 (FREE)
  Firestore:     Rp 0 (FREE)
  Cloud Storage: Rp 0 (FREE)
  Total GCP:     Rp 0/month

WhatsApp (Meta):
  UTILITY messages (receipts): 857 × Rp 367 = Rp 314,519/month

═══════════════════════════════════
TOTAL: Rp 314,519/month (~$20 USD)
Per merchant: Rp 31,452/month
Per transaction: Rp 367
═══════════════════════════════════
```

### **Scaling Economics:**

```
Cost per transaction stays FLAT as you scale:
- 857 txn:    Rp 367/txn
- 4,285 txn:  Rp 367/txn (same!)
- 17,140 txn: Rp 367/txn (same!)

WhatsApp is 99% of total cost.
GCP cost is negligible (<1%).
```

---

## 📚 DOCUMENTATION

> 📖 **[DOCUMENTATION_INDEX.md](./DOCUMENTATION_INDEX.md)** - **INDEX LENGKAP SEMUA DOKUMENTASI** (12 files, 5200+ lines)

### **🚀 Start Here:**
1. **[FINAL_IMPLEMENTATION_STATUS.md](./FINAL_IMPLEMENTATION_STATUS.md)** - 🎉 Status final: 100% selesai!
2. **[GETTING_STARTED.md](./GETTING_STARTED.md)** - Panduan deployment 3 hari
3. **[COMPLETE_FEATURE_SUMMARY.md](./COMPLETE_FEATURE_SUMMARY.md)** - Ringkasan fitur lengkap

### **🎴 Features:**
- **[MULTI_CARD_FEATURE.md](./MULTI_CARD_FEATURE.md)** - Multi-card loyalty wallet
- **[CARD_ACTION_BUTTONS.md](./CARD_ACTION_BUTTONS.md)** - 3 action buttons real-time
- **[WEBHOOK_INTEGRATION.md](./WEBHOOK_INTEGRATION.md)** - Webhook handlers

### **⚙️ Setup:**
- **[META_WHATSAPP_SETUP_AND_DEPLOY.md](./META_WHATSAPP_SETUP_AND_DEPLOY.md)** - Meta WhatsApp
- **[GCP_DEPLOYMENT_AND_COSTS.md](./GCP_DEPLOYMENT_AND_COSTS.md)** - Google Cloud Platform

### **✅ Verification:**
- **[BACKEND_VERIFICATION.md](./BACKEND_VERIFICATION.md)** - Backend verification & bug fixes
- **[ARCHITECTURE_DIAGRAM.md](./ARCHITECTURE_DIAGRAM.md)** - Architecture diagrams

---

## 🚀 QUICK DEPLOY

```bash
# 1. Setup Meta WhatsApp (get credentials)
#    See: META_WHATSAPP_SETUP_AND_DEPLOY.md

# 2. Setup GCP
gcloud projects create giftupoint-prod
gcloud services enable run.googleapis.com firestore.googleapis.com
gcloud firestore databases create --location=asia-southeast2

# Store secrets
echo -n "YOUR_META_TOKEN" | gcloud secrets create META_ACCESS_TOKEN --data-file=-
echo -n "YOUR_PHONE_ID" | gcloud secrets create META_PHONE_NUMBER_ID --data-file=-

# 3. Deploy
gcloud builds submit --config=cloudbuild.yaml

# 4. Done! Get your URL
gcloud run services describe giftupoint-backend --region=asia-southeast2 --format="value(status.url)"
```

---

## 💬 WHATSAPP FEATURES

### **1. Promotional Campaign (Owner Dashboard)**
```python
POST /api/v1/broadcasts
{
  "title": "Flash Sale 50%!",
  "message": "Diskon 50% hari ini!",
  "template_name": "promotional_offer",
  "image_url": "https://..."
}
```
→ All customers receive promotional WhatsApp

### **2. Interactive Menu (Customer POV)**
```
Customer sends: "MENU"
↓
Receives interactive buttons:
┌────────────────────────┐
│ Halo, John! 👋         │
│                        │
│ [💎 Cek Poin]         │
│ [🎁 Lihat Reward]     │
│ [📞 Hubungi Kami]     │
└────────────────────────┘
```

### **3. Automatic Transaction Notification**
```python
# When customer makes purchase:
POST /api/v1/transactions

# System automatically sends:
🎉 Selamat!
Anda mendapatkan 10 poin dari Coffee Shop A!
💎 Total Poin: 50
```

---

## 🎉 FEATURES

### **✅ Multi-Tenant:**
- [x] ONE backend serves MANY business owners
- [x] ONE WhatsApp number (+6285123342224) for ALL merchants
- [x] Data isolated by owner_id
- [x] Messages personalized per merchant
- [x] **🎴 Multi-Card Feature** - ONE customer can have cards from MULTIPLE merchants!

### **✅ WhatsApp Advanced:**
- [x] Carousel messages
- [x] Interactive buttons
- [x] Interactive lists
- [x] Template messages (UTILITY, MARKETING)
- [x] Image messages
- [x] Promotional campaigns from dashboard
- [x] **🔥 Multi-Card Carousel** - Swipeable loyalty cards (horizontal swipe)

### **✅ Core Features:**
- [x] Customer management
- [x] Points calculation
- [x] Reward redemption
- [x] Transaction tracking
- [x] QR code generation
- [x] AI content generation

### **✅ Infrastructure:**
- [x] GCP Cloud Run (serverless, auto-scaling)
- [x] Firestore (NoSQL, real-time)
- [x] Cloud Build (CI/CD)
- [x] Secret Manager
- [x] JWT authentication
- [x] Multi-region ready

---

## 🔐 SECURITY

```yaml
Multi-Tenant Isolation:
  ✅ Every query filters by owner_id
  ✅ JWT tokens contain owner_id
  ✅ No cross-tenant data leakage

Authentication:
  ✅ JWT-based
  ✅ Password hashing (bcrypt)
  ✅ Token expiration

Infrastructure:
  ✅ HTTPS only (Cloud Run)
  ✅ Secrets in Secret Manager
  ✅ Service account minimal permissions
  ✅ Firestore security rules
```

---

## 📊 API ENDPOINTS

### **Authentication:**
```
POST /api/v1/auth/register  - Register owner
POST /api/v1/auth/login     - Login
```

### **Core:**
```
GET  /api/v1/customers          - List customers (owner-specific)
POST /api/v1/transactions       - Create transaction (sends WhatsApp)
GET  /api/v1/rewards            - List rewards (owner-specific)
POST /api/v1/broadcasts         - Send promotional campaign
```

**Full API Docs**: `https://your-service-url/docs`

---

## 🐛 TROUBLESHOOTING

### **Messages Not Sending:**
```
✅ Check META_ACCESS_TOKEN is valid
✅ Verify META_PHONE_NUMBER_ID correct
✅ Ensure templates approved in Meta
✅ Check phone format: 628xxx (no +)
✅ Verify quality rating is GREEN
```

### **Deployment Fails:**
```
✅ Check secrets exist in Secret Manager
✅ Verify service account permissions
✅ Ensure Firestore database created
✅ Check Docker builds successfully
```

---

## 📈 SCALING

```yaml
10 merchants → Rp 315K/month (GCP Free Tier)
50 merchants → Rp 1.5M/month
200 merchants → Rp 6.3M/month

Action items when scaling:
→ Request higher Meta tier limits
→ Optimize GCP usage
→ Consider caching (Redis)
→ Multi-region deployment
```

---

## 🎉 GET STARTED!

1. **Read**: [META_WHATSAPP_SETUP_AND_DEPLOY.md](./META_WHATSAPP_SETUP_AND_DEPLOY.md)
2. **Setup Meta**: Get credentials from Meta Developer Dashboard
3. **Setup GCP**: Enable APIs, create Firestore, store secrets
4. **Deploy**: `gcloud builds submit`
5. **Test**: Send test transaction, verify WhatsApp received
6. **Scale**: Onboard merchants! 🚀

**WhatsApp**: +6285123342224
**Monthly Cost**: From Rp 315K
**Ready**: ✅

---

**Built for Indonesian coffee shops & retail stores** ❤️
