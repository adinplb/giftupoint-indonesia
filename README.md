# 🎁 GiftuPoint - Multi-Tenant WhatsApp Loyalty Platform!

**Version**: 2.0 (Twilio)
**WhatsApp**: +6285123342224
**Provider**: Twilio WhatsApp Business API (Migrated from Meta)
**Architecture**: Multi-Tenant SaaS
**Deployment**: Docker Swarm on Ubuntu Server 24
**Region**: Indonesia (Jakarta)

---

## 🚀 QUICK START

**Deploy GiftuPoint to production in 3 steps:**

1. **Read Architecture** → [ARCHITECTURE.md](./ARCHITECTURE.md) - Understand how it works
2. **Setup Twilio** → [TWILIO.md](./TWILIO.md) - WhatsApp integration (15 min)
3. **Deploy to Server** → [DEPLOYMENT.md](./DEPLOYMENT.md) - Docker Swarm deployment (20 min)

**📚 Complete Documentation:**
- 🏗️ **[ARCHITECTURE.md](./ARCHITECTURE.md)** - System design, data flow, potential hurdles
- 📱 **[TWILIO.md](./TWILIO.md)** - WhatsApp setup, cost analysis, troubleshooting
- 🐳 **[DEPLOYMENT.md](./DEPLOYMENT.md)** - Docker Swarm deployment on Ubuntu Server 24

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
  - MongoDB (NoSQL database)
  - Local Storage (images)
  - Docker Swarm (orchestration)

WhatsApp:
  - Twilio Business API
  - Template messages
  - Interactive messages

Infrastructure:
  - Ubuntu Server 24.04 LTS
  - Docker Swarm
  - Traefik (reverse proxy + SSL)
  - MongoDB (self-hosted)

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

VPS (4GB/2CPU):
  DigitalOcean:    ~$24/month
  OR IDCloudHost:  ~Rp 300,000/month

WhatsApp (Twilio):
  UTILITY messages (receipts): 857 × Rp 367 = Rp 314,519/month

═══════════════════════════════════
TOTAL: ~$44/month (~Rp 700,000)
Per merchant: ~Rp 70,000/month
Per transaction: Rp 367
═══════════════════════════════════
```

### **Scaling Economics:**

```
Cost per transaction stays FLAT as you scale:
- 857 txn:    Rp 367/txn
- 4,285 txn:  Rp 367/txn (same!)
- 17,140 txn: Rp 367/txn (same!)

WhatsApp is 90% of total cost.
VPS cost is fixed regardless of transactions.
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
# 1. Setup Twilio WhatsApp (get credentials)
#    See: TWILIO.md

# 2. Clone and configure
git clone https://github.com/yourusername/giftupoint-indonesia.git
cd giftupoint-indonesia

# 3. Create .env file
cp .env.example .env
# Edit .env with your credentials

# 4. Initialize Docker Swarm
docker swarm init
docker network create --driver=overlay --attachable traefik-public

# 5. Deploy stack
docker stack deploy -c docker-stack.yml giftupoint

# 6. Done! Check services
docker service ls
```

---

## 🐳 LOCAL DEVELOPMENT

```bash
# Start all services (MongoDB + Backend + Frontend)
docker compose up -d

# View logs
docker compose logs -f backend

# Access:
# - Frontend: http://localhost
# - Backend API: http://localhost:8000
# - API Docs: http://localhost:8000/docs
# - MongoDB Admin: http://localhost:8081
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
- [x] Docker Swarm (container orchestration)
- [x] MongoDB (NoSQL, self-hosted)
- [x] Traefik (reverse proxy, auto SSL)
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
  ✅ HTTPS only (Traefik + Let's Encrypt)
  ✅ Secrets in environment variables
  ✅ Docker network isolation
  ✅ MongoDB authentication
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
✅ Check Docker services are running
✅ Verify environment variables set correctly
✅ Ensure MongoDB is accessible
✅ Check Traefik logs for SSL issues
✅ Verify DNS records point to server
```

---

## 📈 SCALING

```yaml
10 merchants → ~Rp 700K/month (VPS + Twilio)
50 merchants → ~Rp 2M/month
200 merchants → ~Rp 7M/month

Action items when scaling:
→ Request higher Twilio tier limits
→ Scale Docker Swarm replicas
→ Consider adding worker nodes
→ Add Redis for caching
→ Multi-region deployment
```

---

## 🎉 GET STARTED!

1. **Read**: [DEPLOYMENT.md](./DEPLOYMENT.md)
2. **Setup Twilio**: Get credentials from Twilio Console
3. **Setup Server**: Ubuntu 24 VPS with Docker
4. **Deploy**: `docker stack deploy -c docker-stack.yml giftupoint`
5. **Test**: Send test transaction, verify WhatsApp received
6. **Scale**: Onboard merchants! 🚀

**WhatsApp**: +6285123342224
**Monthly Cost**: From ~Rp 700K
**Ready**: ✅

---

**Built for Indonesian coffee shops & retail stores** ❤️
