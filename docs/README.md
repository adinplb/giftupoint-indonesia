# 🎁 GiftuPoint - Multi-Tenant Loyalty Platform

**Version**: 2.0 (Twilio + Docker + MongoDB)
**WhatsApp**: +6285123342224
**Provider**: Twilio WhatsApp Business API
**Architecture**: Multi-Tenant SaaS (Dockerized)
**Region**: Indonesia

---

## 📚 DOCUMENTATION

Semua dokumentasi sudah digabung menjadi 3 file utama:

### **1. 📱 [TWILIO_WHATSAPP_COMPLETE_GUIDE.md](./TWILIO_WHATSAPP_COMPLETE_GUIDE.md)**
Complete guide untuk Twilio WhatsApp integration:
- Why Twilio vs Meta
- Step-by-step setup (detail!)
- Template configuration
- Multi-card carousel feature
- API endpoints
- Testing & troubleshooting
- Cost analysis

### **2. 🔐 [LOGIN_AND_SETUP.md](./LOGIN_AND_SETUP.md)**
Login scenarios & initial setup:
- User roles (Owner, Cashier, Customer)
- Registration flow
- Login scenarios (4 methods)
- Initial setup checklist
- Dashboard overview

### **3. 📖 README.md** (This file)
Quick start & overview

---

## 🚀 QUICK START

**3 Steps to Deploy:**

1. **Setup Twilio WhatsApp**
   - Read: [TWILIO_WHATSAPP_COMPLETE_GUIDE.md](./TWILIO_WHATSAPP_COMPLETE_GUIDE.md)
   - Create Twilio account
   - Setup templates (1-3 hari approval)
   - Update `.env` configuration

2. **Deploy with Docker**
   - See "Docker Deployment" section below
   - Setup MongoDB & environment variables
   - Run docker-compose up
   - Access application

3. **Initial Setup**
   - Read: [LOGIN_AND_SETUP.md](./LOGIN_AND_SETUP.md)
   - Register as Owner
   - Create rewards & point rules
   - Add cashiers
   - Test WhatsApp integration

---

## 📖 WHAT IS GIFTUPOINT?

GiftuPoint is a **multi-tenant WhatsApp-based loyalty platform** for Indonesian coffee shops and retail stores.

### **🎯 Core Features:**

**For Business Owners:**
- ✅ Manage customers, points, and rewards via web dashboard
- ✅ Create point rules with multipliers (e.g., 2x points weekend)
- ✅ Send WhatsApp broadcasts to all customers
- ✅ Track analytics and transactions
- ✅ Invoice generation for transactions
- ✅ Multi-tenant architecture (each owner isolated)

**For Cashiers:**
- ✅ Add new customers quickly
- ✅ Add points via manual input or receipt scanning
- ✅ Redeem rewards with QR code
- ✅ Send individual promos to customers
- ✅ View point rules from owner

**For Customers (via WhatsApp):**
- ✅ Receive welcome message when registered
- ✅ Get notified of new rewards automatically
- ✅ Get notified of new point rules
- ✅ Receive individual promo from cashier

---

## 🏗️ ARCHITECTURE

### **Multi-Tenant Design:**

```
┌─────────────────────────────────────────────────────────┐
│                    GiftuPoint Platform                   │
│         Docker + Traefik + MongoDB + Twilio              │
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
    │Customers│     │Customers│     │Customers│
    └────────┘      └────────┘      └────────┘

         ALL receive messages from:
         📱 WhatsApp: +6285123342224 (Twilio)
         Content is personalized per merchant!
```

### **Tech Stack:**

```yaml
Backend:
  - FastAPI (Python 3.11)
  - MongoDB (NoSQL database)
  - PyMongo / Motor (async MongoDB driver)
  - JWT Authentication
  - Twilio SDK for WhatsApp

Frontend:
  - React + Vite
  - TailwindCSS
  - Zustand (state management)
  - Axios

WhatsApp:
  - Twilio WhatsApp Business API
  - UTILITY Templates (cost-effective)
  - Template messages
  - Simple text messages

Infrastructure:
  - Docker + Docker Compose (containerization)
  - Traefik (reverse proxy & load balancer)
  - MongoDB (database container)
  - SSL/TLS (automatic via Traefik/Let's Encrypt)

Multi-Tenant Isolation:
  - owner_id in all MongoDB collections
  - Each owner sees only their data
  - Single WhatsApp number for all merchants
```

---

## 💰 COST BREAKDOWN

### **Small Platform (10 Merchants, 100 Customers Each):**

```yaml
Infrastructure (VPS/Cloud):
  - VPS 2GB RAM (Docker host): Rp 100,000/month
  - Domain .id:               Rp 150,000/year (~Rp 12,500/month)
  - SSL (Let's Encrypt):      Rp 0 (FREE)
  - MongoDB (self-hosted):    Rp 0 (included in VPS)
  Total Infrastructure:       Rp 112,500/month

Twilio WhatsApp (UTILITY Category):
  - Welcome messages:     100 × Rp 75 = Rp 7,500
  - Rewards broadcast:    2×/month × 1000 × Rp 75 = Rp 150,000
  - Point rules:          1×/month × 1000 × Rp 75 = Rp 75,000
  - Individual promos:    50 × Rp 75 = Rp 3,750
  Total WhatsApp:         Rp 236,250/month

═══════════════════════════════════
TOTAL: Rp 348,750/month (~$22 USD)
Per merchant: Rp 34,875/month
Per customer message: ~Rp 75
═══════════════════════════════════
```

**vs Marketing Category**: Would cost ~Rp 1,181,250/month (5x more expensive!)

### **Cost Comparison: Twilio vs Meta WhatsApp**

```
Aspect                  Twilio          Meta
────────────────────────────────────────────────
Setup Complexity:       Simple          Complex
Python SDK:             ✅ Official     ❌ No official
Documentation:          Excellent       Good
Cost (UTILITY):         ~Rp 75/msg      ~Rp 367/msg
Cost (MARKETING):       ~Rp 375/msg     ~Rp 1000/msg
Support:                24/7 tickets    Community

Winner: 🏆 TWILIO (5x cheaper for UTILITY!)
```

---

## 🚀 DOCKER DEPLOYMENT (PRODUCTION-READY)

### **Prerequisites:**
- Server/VPS with Ubuntu 20.04+ (2GB RAM minimum)
- Docker & Docker Compose installed
- Domain name pointing to server (optional for SSL)
- SSH access to server

### **Step 1: Install Docker**

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Verify installation
docker --version
docker-compose --version
```

### **Step 2: Clone & Configure**

```bash
# Clone repository
git clone <your-repo-url> /opt/giftupoint
cd /opt/giftupoint

# Create .env file with production credentials
cat > .env << EOF
# MongoDB Configuration
MONGODB_URI=mongodb://mongodb:27017/giftupoint
MONGODB_DATABASE=giftupoint

# Twilio WhatsApp Configuration
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_WHATSAPP_NUMBER=whatsapp:+6285123342224

# JWT Secret (CHANGE THIS!)
SECRET_KEY=$(openssl rand -hex 32)
JWT_ALGORITHM=HS256

# App Configuration
APP_NAME=GiftuPoint
ENVIRONMENT=production
DEBUG=False
API_V1_PREFIX=/api/v1

# Frontend API URL (change to your domain)
VITE_API_URL=https://api.yourdomain.com/api/v1
EOF
```

### **Step 3: Update docker-compose.yml**

Edit `docker-compose.yml` to add MongoDB and Traefik:

```yaml
version: '3.8'

services:
  # MongoDB Database
  mongodb:
    image: mongo:7.0
    container_name: giftupoint-mongodb
    restart: unless-stopped
    environment:
      MONGO_INITDB_DATABASE: giftupoint
    volumes:
      - mongodb_data:/data/db
      - mongodb_config:/data/configdb
    networks:
      - giftupoint-network

  # Backend API
  backend:
    build: ./backend
    container_name: giftupoint-backend
    restart: unless-stopped
    env_file:
      - .env
    depends_on:
      - mongodb
    networks:
      - giftupoint-network
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.backend.rule=Host(`api.yourdomain.com`)"
      - "traefik.http.routers.backend.entrypoints=websecure"
      - "traefik.http.routers.backend.tls.certresolver=letsencrypt"

  # Frontend
  frontend:
    build: ./frontend
    container_name: giftupoint-frontend
    restart: unless-stopped
    depends_on:
      - backend
    networks:
      - giftupoint-network
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.frontend.rule=Host(`yourdomain.com`)"
      - "traefik.http.routers.frontend.entrypoints=websecure"
      - "traefik.http.routers.frontend.tls.certresolver=letsencrypt"

  # Traefik Reverse Proxy
  traefik:
    image: traefik:v2.10
    container_name: giftupoint-traefik
    restart: unless-stopped
    command:
      - "--api.dashboard=true"
      - "--providers.docker=true"
      - "--providers.docker.exposedbydefault=false"
      - "--entrypoints.web.address=:80"
      - "--entrypoints.websecure.address=:443"
      - "--certificatesresolvers.letsencrypt.acme.tlschallenge=true"
      - "--certificatesresolvers.letsencrypt.acme.email=your-email@domain.com"
      - "--certificatesresolvers.letsencrypt.acme.storage=/letsencrypt/acme.json"
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
      - traefik_letsencrypt:/letsencrypt
    networks:
      - giftupoint-network

volumes:
  mongodb_data:
  mongodb_config:
  traefik_letsencrypt:

networks:
  giftupoint-network:
    driver: bridge
```

### **Step 4: Deploy**

```bash
# Build and start all services
docker-compose up -d --build

# Check logs
docker-compose logs -f

# Verify services are running
docker-compose ps
```

### **Step 5: Access Application**

```
Frontend:  https://yourdomain.com
Backend:   https://api.yourdomain.com
API Docs:  https://api.yourdomain.com/docs
Traefik:   https://yourdomain.com:8080 (if dashboard enabled)
```

### **Step 6: MongoDB Setup (First Time)**

```bash
# Enter MongoDB container
docker exec -it giftupoint-mongodb mongosh

# Create indexes for better performance
use giftupoint

db.customers.createIndex({ "whatsapp_number": 1 }, { unique: true })
db.customers.createIndex({ "owner_id": 1 })
db.stores.createIndex({ "owner_id": 1 })
db.stores.createIndex({ "access_code": 1 }, { unique: true })
db.transactions.createIndex({ "customer_id": 1, "created_at": -1 })
db.rewards.createIndex({ "store_id": 1, "is_active": 1 })

exit
```

### **Production Management**

```bash
# Stop all services
docker-compose down

# View logs
docker-compose logs -f backend
docker-compose logs -f mongodb

# Restart specific service
docker-compose restart backend

# Update application (after git pull)
docker-compose up -d --build --no-deps backend frontend

# Backup MongoDB
docker exec giftupoint-mongodb mongodump --out=/backup
docker cp giftupoint-mongodb:/backup ./mongodb-backup-$(date +%Y%m%d)

# Restore MongoDB
docker cp ./mongodb-backup giftupoint-mongodb:/restore
docker exec giftupoint-mongodb mongorestore /restore
```

---

## 💬 WHATSAPP FEATURES

### **1. Welcome Message (Auto-triggered)**
```
New customer registered → WhatsApp welcome message sent
```

### **2. Rewards Broadcast (Owner adds reward)**
```
Owner creates reward → All customers get WhatsApp notification
```

### **3. Point Rules Broadcast (Owner adds rule)**
```
Owner creates point rule → All customers get WhatsApp notification
```

### **4. Individual Promo (Cashier sends)**
```
Cashier clicks "Send Promo" → Customer gets personalized WhatsApp promo
```

### **5. Interactive List-Picker - Cek Poin (NEW!)**
```
Customer taps "Cek Poin" button
    ↓
Receives interactive list-picker with ALL merchants
    ↓
Taps on a store to see available rewards
    ↓
Can redeem rewards at the store
```

**Example List-Picker:**
```
💳 CEK POIN MEMBER

Halo Budi 👋

🎯 Total: 1,000 poin

Pilih toko untuk lihat reward:

[Pilih Toko ▼]
  ├─ Kopi Kenangan (🥈 Silver • 150 poin)
  ├─ Starbucks (🥉 Bronze • 50 poin)
  └─ Fore Coffee (🥇 Gold • 800 poin)
```

---

## 🎉 FEATURES

### **✅ Multi-Tenant:**
- [x] ONE backend serves MANY business owners
- [x] ONE WhatsApp number (+6285123342224) for ALL merchants
- [x] Data isolated by owner_id
- [x] Messages personalized per merchant

### **✅ WhatsApp (Twilio):**
- [x] Welcome messages (UTILITY)
- [x] Transaction notifications with Quick Reply buttons
- [x] Rewards catalog broadcast (UTILITY)
- [x] Point rules notification (UTILITY)
- [x] Individual promo messages (UTILITY)
- [x] **Interactive List-Picker** for "Cek Poin" (NEW!)
- [x] Multi-merchant points summary
- [x] Cost-effective (~Rp 75/message)
- [x] Session messages FREE (button responses)

### **✅ Core Features:**
- [x] Customer management
- [x] Points calculation with multiplier rules
- [x] Reward redemption
- [x] Transaction tracking
- [x] Invoice generation
- [x] Owner dashboard
- [x] Cashier dashboard

### **✅ Infrastructure:**
- [x] VPS deployment
- [x] Custom domain
- [x] SSL/TLS encryption
- [x] JWT authentication
- [x] Multi-tenant isolation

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
  ✅ HTTPS only (SSL/TLS)
  ✅ Environment variables for secrets
  ✅ Nginx reverse proxy
  ✅ Rate limiting (optional)
```

---

## 📊 API ENDPOINTS

### **Authentication:**
```
POST /api/v1/registration/owner     - Register owner
POST /api/v1/registration/cashier   - Register cashier
POST /api/v1/auth/login             - Login
```

### **Core:**
```
GET  /api/v1/customers              - List customers (owner-specific)
POST /api/v1/customers              - Create customer (triggers welcome message)
POST /api/v1/transactions           - Create transaction
GET  /api/v1/rewards                - List rewards
POST /api/v1/rewards                - Create reward (triggers broadcast)
```

### **WhatsApp (UTILITY only):**
```
POST /api/v1/whatsapp/broadcast-rewards      - Broadcast rewards to all customers
POST /api/v1/whatsapp/send-multi-merchant    - Send multi-merchant info (interactive list)
POST /api/v1/whatsapp/send-deactivation      - Send deactivation notice
```

**Full API Docs**: `https://your-domain.com/docs`

---

## 🐛 TROUBLESHOOTING

### **WhatsApp Messages Not Sending:**
```
✅ Check TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN in .env
✅ Verify templates approved in Twilio Console
✅ Check phone format: +62xxx
✅ Ensure WhatsApp number active in Twilio
✅ Check backend logs: tail -f /var/log/giftupoint.log
```

### **Frontend Not Loading:**
```
✅ Check Nginx configuration
✅ Verify frontend build: cd frontend && npm run build
✅ Check SSL certificate: sudo certbot certificates
✅ Verify domain DNS points to VPS IP
```

### **Backend Errors:**
```
✅ Check PM2 status: pm2 status
✅ View logs: pm2 logs giftupoint-backend
✅ Restart: pm2 restart giftupoint-backend
✅ Check .env file exists and has correct values
```

---

## 📈 SCALING

```yaml
Current (10 merchants):  Rp 349K/month
Medium (50 merchants):   Rp 1.2M/month
Large (200 merchants):   Rp 4.8M/month

Action items when scaling:
→ Upgrade VPS (4GB+ RAM)
→ Add database (PostgreSQL)
→ Add caching (Redis)
→ Consider load balancer
→ Monitor Twilio usage limits
```

---

## 🎉 GET STARTED!

1. **Setup Twilio**: [TWILIO_WHATSAPP_COMPLETE_GUIDE.md](./TWILIO_WHATSAPP_COMPLETE_GUIDE.md)
2. **Deploy with Docker**: Follow "DOCKER DEPLOYMENT" section above
3. **Login Setup**: [LOGIN_AND_SETUP.md](./LOGIN_AND_SETUP.md)
4. **Test**: Register owner → Add customer → Check WhatsApp
5. **Scale**: Onboard merchants! 🚀

**WhatsApp**: +6285123342224
**Monthly Cost**: From Rp 349K
**Ready**: ✅

---

**Built for Indonesian coffee shops & retail stores** ❤️
