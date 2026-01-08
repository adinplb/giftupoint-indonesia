# 🔐 Login & Setup Guide

**GiftuPoint Multi-Tenant Loyalty Platform**

---

## 📋 Table of Contents

1. [User Roles](#user-roles)
2. [Registration Flow](#registration-flow)
3. [Login Scenarios](#login-scenarios)
4. [Initial Setup](#initial-setup)
5. [Dashboard Overview](#dashboard-overview)

---

## 👥 User Roles

GiftuPoint memiliki 3 role utama:

### 1. **Owner** (Pemilik Usaha)
**Access**:
- ✅ Full dashboard access
- ✅ Manage rewards & point rules
- ✅ View analytics & reports
- ✅ Manage cashiers
- ✅ Broadcast WhatsApp to customers
- ✅ Invoice management

**Restrictions**:
- ❌ Cannot access other owner's data (multi-tenant isolation)

---

### 2. **Cashier** (Kasir)
**Access**:
- ✅ Add new customers
- ✅ Add points (manual input or scan receipt)
- ✅ Redeem rewards (QR code scan)
- ✅ Send individual promos
- ✅ View point rules from owner

**Restrictions**:
- ❌ Cannot create/edit rewards
- ❌ Cannot create/edit point rules
- ❌ Cannot view analytics
- ❌ Limited to their assigned store

---

### 3. **Customer**
**Access**:
- ✅ Receive WhatsApp notifications
- ✅ View points via WhatsApp (future: chatbot)
- ✅ Redeem rewards at store

**Restrictions**:
- ❌ No dashboard access
- ❌ WhatsApp-only interaction

---

## 📝 Registration Flow

### **Owner Registration**

**Step 1: Access Registration Page**
```
URL: https://your-domain.com/get-started
atau
Homepage → Click "Get Started"
```

**Step 2: Fill Registration Form**
```
┌─────────────────────────────────────────┐
│ 📝 Daftar Sebagai Owner                 │
├─────────────────────────────────────────┤
│ Nama Lengkap:    [________________]     │
│ Email:           [________________]     │
│ Password:        [________________]     │
│ Nama Coffee Shop:[________________]     │
│ No. WhatsApp:    [________________]     │
│                                         │
│            [  DAFTAR  ]                 │
└─────────────────────────────────────────┘
```

**Fields**:
- **Nama Lengkap**: Your full name
- **Email**: Valid email (for login)
- **Password**: Min 8 characters
- **Nama Coffee Shop**: Your business name
- **No. WhatsApp**: Business WhatsApp (optional)

**Step 3: System Creates**:
1. ✅ User account (role: owner)
2. ✅ Store entity
3. ✅ Access code for cashier
4. ✅ JWT token for authentication

**Step 4: Redirect to Dashboard**
```
→ Auto-login
→ Dashboard Owner displayed
→ Access code shown (save this!)
```

**Access Code Example**:
```
┌─────────────────────────────────────────┐
│ ✅ Registrasi Berhasil!                 │
├─────────────────────────────────────────┤
│ Access Code Kasir:                      │
│                                         │
│     ┌─────────────────┐                │
│     │  KOPI-KENANGAN  │                │
│     └─────────────────┘                │
│                                         │
│ Berikan code ini ke kasir untuk login  │
└─────────────────────────────────────────┘
```

---

### **Cashier Registration**

**Method 1: Via Access Code** (RECOMMENDED)

**Step 1: Access Cashier Login**
```
URL: https://your-domain.com/login
Select: "Login Sebagai Kasir"
```

**Step 2: Enter Access Code**
```
┌─────────────────────────────────────────┐
│ 🔐 Login Kasir                          │
├─────────────────────────────────────────┤
│ Access Code:  [________________]        │
│                                         │
│            [  LOGIN  ]                  │
└─────────────────────────────────────────┘
```

**Step 3: Auto-Login**
- ✅ No password needed
- ✅ Direct access to cashier dashboard
- ✅ Linked to owner's store

---

**Method 2: Manual Registration** (if owner adds cashier)

**Owner Dashboard** → **Settings** → **Add Cashier**:
```
┌─────────────────────────────────────────┐
│ 👤 Tambah Kasir                         │
├─────────────────────────────────────────┤
│ Nama Lengkap:    [________________]     │
│ Email:           [________________]     │
│ Password:        [________________]     │
│                                         │
│            [  TAMBAH  ]                 │
└─────────────────────────────────────────┘
```

**System Creates**:
- ✅ Cashier account linked to store
- ✅ JWT token
- ✅ Can login with email + password

---

## 🔑 Login Scenarios

### **Scenario 1: Owner Login**

**URL**: `https://your-domain.com/login`

**Form**:
```
┌─────────────────────────────────────────┐
│ 🔐 Login                                │
├─────────────────────────────────────────┤
│ Email:     [________________]           │
│ Password:  [________________]           │
│                                         │
│ Role:      ○ Owner  ○ Cashier           │
│                                         │
│            [  LOGIN  ]                  │
│                                         │
│ Belum punya akun? Daftar di sini        │
└─────────────────────────────────────────┘
```

**Steps**:
1. Enter email used during registration
2. Enter password
3. Select "Owner"
4. Click "LOGIN"

**After Login**:
```
→ Redirect to: /dashboard (Owner Dashboard)
→ JWT token saved in localStorage
→ Can access all owner features
```

---

### **Scenario 2: Cashier Login (Access Code)**

**URL**: `https://your-domain.com/login`

**Form**:
```
┌─────────────────────────────────────────┐
│ 🔐 Login Kasir                          │
├─────────────────────────────────────────┤
│ Access Code:  [________________]        │
│                                         │
│            [  LOGIN  ]                  │
└─────────────────────────────────────────┘
```

**Steps**:
1. Get access code from owner
2. Enter access code (e.g., "KOPI-KENANGAN")
3. Click "LOGIN"

**After Login**:
```
→ Redirect to: /cashier-dashboard
→ JWT token saved
→ Can access cashier features only
```

---

### **Scenario 3: Cashier Login (Email + Password)**

**URL**: `https://your-domain.com/login`

**Form**:
```
┌─────────────────────────────────────────┐
│ 🔐 Login                                │
├─────────────────────────────────────────┤
│ Email:     [________________]           │
│ Password:  [________________]           │
│                                         │
│ Role:      ○ Owner  ● Cashier           │
│                                         │
│            [  LOGIN  ]                  │
└─────────────────────────────────────────┘
```

**Steps**:
1. Enter email (if manually created by owner)
2. Enter password
3. Select "Cashier"
4. Click "LOGIN"

**After Login**:
```
→ Redirect to: /cashier-dashboard
→ Same as access code login
```

---

### **Scenario 4: Forgot Password** (Future Enhancement)

Currently **NOT IMPLEMENTED**. Workaround:
- Contact admin/owner
- Owner can reset password via dashboard

---

## ⚙️ Initial Setup

### **For Owner (First Time Login)**

**Step 1: Complete Store Profile**
```
Dashboard → Settings → Store Info
```

**Fill**:
- ✅ Store logo (upload image)
- ✅ Store address
- ✅ Contact number
- ✅ Business hours
- ✅ Social media links

---

**Step 2: Setup Point Rules**
```
Dashboard → Reward & Loyalitas → Tab "⚙️ Aturan Poin"
```

**Default Rule** (auto-created):
- 1 point = Rp 10,000

**Add Custom Rules**:
```
┌─────────────────────────────────────────┐
│ ➕ Tambah Aturan Poin                   │
├─────────────────────────────────────────┤
│ Deskripsi:    [Weekend 2x Points____]   │
│ Multiplier:   [2____]                   │
│ Mulai:        [2026-01-10_______]       │
│ Berakhir:     [2026-01-12_______]       │
│                                         │
│            [  TAMBAH  ]                 │
└─────────────────────────────────────────┘
```

**Rules saved to**:
- localStorage (frontend)
- Auto-loaded by cashier dashboard
- Applied to all transactions

---

**Step 3: Create Rewards**
```
Dashboard → Reward & Loyalitas → Tab "🎁 Katalog Reward"
```

**Example Rewards**:
```
┌─────────────────────────────────────────┐
│ ➕ Tambah Reward Baru                   │
├─────────────────────────────────────────┤
│ Nama Hadiah:     [Kopi Gratis_______]   │
│ Poin Dibutuhkan: [50___]                │
│ Deskripsi:       [1 cup kopi regular_]  │
│                                         │
│            [  TAMBAH  ]                 │
└─────────────────────────────────────────┘
```

**After Save**:
- ✅ Reward created in database
- ✅ WhatsApp broadcast triggered automatically!
- ✅ All customers receive notification

---

**Step 4: Share Access Code with Cashiers**
```
Dashboard → Settings → Access Code
```

**Display**:
```
┌─────────────────────────────────────────┐
│ 🔑 Access Code Kasir                    │
├─────────────────────────────────────────┤
│                                         │
│     ┌─────────────────┐                │
│     │  KOPI-ABC-123   │                │
│     └─────────────────┘                │
│                                         │
│ [ COPY ]  [ QR CODE ]  [ SHARE ]       │
└─────────────────────────────────────────┘
```

**Actions**:
- Click "COPY" → Copy to clipboard
- Click "QR CODE" → Show QR for scanning
- Click "SHARE" → Share via WhatsApp/Email

---

### **For Cashier (First Time Login)**

**Step 1: Verify Dashboard Access**
```
After login → Cashier Dashboard
```

**Verify**:
- ✅ Can see "Member Baru" tab
- ✅ Can see "List Member" tab
- ✅ Can see "Aturan Poin" (from owner)

---

**Step 2: Add First Customer** (Test)
```
Cashier Dashboard → Tab "Member Baru"
```

**Fill Form**:
```
┌─────────────────────────────────────────┐
│ 👤 Daftarkan Member Baru                │
├─────────────────────────────────────────┤
│ Nama Lengkap:  [________________]       │
│ No. WhatsApp:  [________________]       │
│ Nominal Struk: [50000______]            │
│                                         │
│            [  DAFTAR  ]                 │
└─────────────────────────────────────────┘
```

**After Submit**:
- ✅ Customer created in database
- ✅ Points calculated automatically
- ✅ WhatsApp welcome message sent!
- ✅ Success notification shown

**Verify**:
1. Check "List Member" → Customer muncul
2. Check customer's WhatsApp → Welcome message received

---

**Step 3: Test Redeem Reward** (QR Scan)
```
Cashier Dashboard → Tab "Scan QR"
```

**Flow**:
1. Customer show QR code from WhatsApp
2. Cashier scan QR
3. System verify reward validity
4. Show success/failure screen

---

## 📊 Dashboard Overview

### **Owner Dashboard**

**Layout**:
```
┌─────────────────────────────────────────────────────┐
│ [LOGO] GiftuPoint          [Profile] [Logout]      │
├─────────────────────────────────────────────────────┤
│                                                     │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐           │
│  │  📊     │  │  👥     │  │  🎁     │           │
│  │  Total  │  │  Total  │  │  Active │           │
│  │  Poin   │  │Members  │  │ Rewards │           │
│  │  5,420  │  │   142   │  │    8    │           │
│  └─────────┘  └─────────┘  └─────────┘           │
│                                                     │
│  ┌───────────────────────────────────────────┐    │
│  │ 📈 Analytics                              │    │
│  │ - Revenue chart                           │    │
│  │ - Customer growth                         │    │
│  │ - Top rewards                             │    │
│  └───────────────────────────────────────────┘    │
│                                                     │
│  ┌───────────────────────────────────────────┐    │
│  │ 🎁 Reward & Loyalitas                     │    │
│  │ [Katalog Reward] [Aturan Poin]           │    │
│  └───────────────────────────────────────────┘    │
│                                                     │
└─────────────────────────────────────────────────────┘
```

**Main Features**:
- **Analytics**: Charts & metrics
- **Reward Management**: Create/edit rewards
- **Point Rules**: Set multipliers & campaigns
- **Customer List**: View all customers
- **Settings**: Store profile, access code

---

### **Cashier Dashboard**

**Layout**:
```
┌─────────────────────────────────────────────────────┐
│ [LOGO] Kasir Dashboard     [Profile] [Logout]      │
├─────────────────────────────────────────────────────┤
│                                                     │
│  [Member Baru] [List Member] [Scan QR] [Aturan]   │
│                                                     │
│  ┌───────────────────────────────────────────┐    │
│  │ 👤 Daftarkan Member Baru                  │    │
│  │                                            │    │
│  │ Nama:     [_________________________]     │    │
│  │ WhatsApp: [_________________________]     │    │
│  │ Nominal:  [_________________________]     │    │
│  │                                            │    │
│  │           [  DAFTAR MEMBER  ]             │    │
│  └───────────────────────────────────────────┘    │
│                                                     │
└─────────────────────────────────────────────────────┘
```

**Main Features**:
- **Member Baru**: Add new customers
- **List Member**: View customers, add points, send promo
- **Scan QR**: Redeem rewards via QR
- **Aturan Poin**: View point rules from owner

---

## 🔐 Security Notes

### **JWT Tokens**

**Storage**: localStorage
```javascript
localStorage.getItem('token')
localStorage.getItem('user')
```

**Expiration**: 7 days (configurable)

**Refresh**: Auto-refresh when expired

---

### **Multi-Tenant Isolation**

**Owner ID Filtering**:
```python
# Backend always filters by owner_id
customers = db.query("customers", {"owner_id": current_user["user_id"]})
rewards = db.query("rewards", {"owner_id": current_user["user_id"]})
```

**Result**:
- ✅ Owner A cannot see Owner B's data
- ✅ Cashier A cannot see Cashier B's customers
- ✅ Complete data isolation

---

### **Password Security**

**Hashing**: bcrypt
```python
from passlib.context import CryptContext
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
```

**Stored**: Hashed password only (never plain text)

---

## 🎉 Summary

### Quick Reference:

**Owner Registration**:
```
1. Visit /get-started
2. Fill form
3. Get access code
4. Auto-login to dashboard
```

**Cashier Login**:
```
1. Get access code from owner
2. Visit /login
3. Enter access code
4. Access cashier dashboard
```

**Initial Setup**:
```
Owner:
1. Setup store profile
2. Create point rules
3. Create rewards
4. Share access code

Cashier:
1. Login with access code
2. Add test customer
3. Verify WhatsApp welcome
4. Ready to use!
```

---

**Built with ❤️ for Indonesian coffee shops & retail stores**
