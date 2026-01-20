# 📱 WhatsApp Twilio Implementation Guide

**GiftuPoint Loyalty Program - Best Practices & Templates**

---

## 📋 Table of Contents

1. [Current Implementation Status](#current-implementation-status)
2. [Quick Reply Template](#quick-reply-template)
3. [Webhook Button Handlers](#webhook-button-handlers)
4. [Cost Optimization](#cost-optimization)

---

## ✅ Current Implementation Status

| Trigger | Status | Method | Template |
|---------|--------|--------|----------|
| **New Member** | ✅ Implemented | `send_notification()` | giftupoint_notification |
| **Transaction** | ✅ Implemented | `send_notification()` | giftupoint_notification |
| **Redemption** | ✅ Implemented | `send_redemption_notification()` | giftupoint_redemption |
| **Promo Broadcast** | ✅ Implemented | `send_promo_notification()` | giftupoint_promo |
| **Button: Cek Poin** | ✅ Implemented | `handle_cek_poin_all_merchants()` | Session (FREE) |
| **Button: Lihat Reward** | ✅ Implemented | `handle_lihat_reward_all_merchants()` | Session (FREE) |

---

## 🎯 Quick Reply Template

### Template: giftupoint_notification

**Template Name:** `giftupoint_notification`  
**Content Type:** `twilio/quick-reply`  
**Category:** `UTILITY`  
**Language:** `id`  

**Body (copy exactly - no emojis for approval):**
```
*Terima Kasih!*

Halo {{1}},

Terima kasih telah bertransaksi di *{{2}}*!

Kartu member Anda sudah aktif
Total Belanja: Rp {{3}}
Poin Tambahan: +{{4}} poin
Total Poin Kamu: {{5}} poin

Kumpulkan poin dan tukarkan dengan hadiah menarik!

_Powered by GiftuPoint_
```

**Variables:**
| Variable | Sample | Description |
|----------|--------|-------------|
| `{{1}}` | Ananda | Customer name |
| `{{2}}` | Kopi Kenangan | Store name |
| `{{3}}` | 10,000 | Transaction amount |
| `{{4}}` | 5 | Points earned |
| `{{5}}` | 1000 | Total points |

**Quick Reply Buttons:**
| Button # | ID | Title |
|----------|-----|-------|
| 1 | `cek_poin` | Cek Poin |
| 2 | `lihat_reward` | Lihat Reward |

---

## 🔄 Webhook Button Handlers

### Button: Cek Poin

When user taps "Cek Poin", they receive ALL their points from ALL merchants:

**Response Example:**
```
*Ringkasan Poin Anda*

Halo Ananda,

Berikut poin loyalitas Anda di semua merchant:

1. *Kopi Kenangan*
   [Silver] 150 poin

2. *Starbucks*
   [Bronze] 50 poin

3. *Fore Coffee*
   [Gold] 800 poin

---
*Total Keseluruhan: 1000 poin*

_Powered by GiftuPoint_
```

### Button: Lihat Reward

When user taps "Lihat Reward", they receive ALL rewards from ALL merchants:

**Response Example:**
```
*Reward Tersedia*

Halo Ananda,

Berikut reward yang bisa Anda tukarkan:

*Kopi Kenangan* (150 poin)
--------------------
- Americano Gratis: 100 poin [Bisa Ditukar]
- Latte Gratis: 200 poin [Butuh 50 poin lagi]

*Starbucks* (50 poin)
--------------------
- Cookie: 30 poin [Bisa Ditukar]
- Frappuccino: 150 poin [Butuh 100 poin lagi]

---
Total: 4 reward tersedia

Untuk menukar reward, datang ke merchant dan sampaikan ke kasir.

_Powered by GiftuPoint_
```

---

## 🔧 Backend Implementation

### Webhook Handler Location

**File:** `backend/app/api/whatsapp.py`

```python
# Handle Quick Reply buttons from templates
elif button_payload == "cek_poin":
    await handle_cek_poin_all_merchants(clean_phone)
    return {"status": "processed", "action": "cek_poin"}

elif button_payload == "lihat_reward":
    await handle_lihat_reward_all_merchants(clean_phone)
    return {"status": "processed", "action": "lihat_reward"}
```

### Handler Functions

**handle_cek_poin_all_merchants(phone_number):**
- Gets customer by WhatsApp number
- Loops through all memberships
- Shows points + tier for each merchant
- Calculates total points across all merchants

**handle_lihat_reward_all_merchants(phone_number):**
- Gets customer by WhatsApp number  
- Loops through all memberships
- For each merchant, gets active rewards
- Shows if customer can afford each reward
- Indicates how many more points needed

---

## 💰 Cost Optimization

### Message Type Comparison

| Type | Cost (IDR) | Use Case |
|------|------------|----------|
| **UTILITY** | ~Rp 75/msg | Transactions, redemptions, welcome |
| **MARKETING** | ~Rp 375/msg | Promotions, broadcasts |
| **Session (24h)** | FREE | Button responses |

### Button Responses are FREE!

When customer taps "Cek Poin" or "Lihat Reward", the response is sent within the 24-hour session window, so it's **FREE** (no template needed).

### Monthly Cost Estimate

```
Assumptions:
- 100 active customers
- 5 transactions/customer/month
- 1 redemption/customer/month

Messages per month:
- Transactions: 100 × 5 = 500 messages × Rp 75 = Rp 37,500
- Redemptions: 100 × 1 = 100 messages × Rp 75 = Rp 7,500
- Button responses: FREE
- Total: Rp 45,000/month (~$3 USD)
```

---

## 📋 Summary

| Action | Template | Cost |
|--------|----------|------|
| New Member | `giftupoint_notification` | Rp 75 |
| Transaction | `giftupoint_notification` | Rp 75 |
| Redemption | Text message | Rp 75 |
| Cek Poin (response) | Session message | FREE |
| Lihat Reward (response) | Session message | FREE |

---

## 🔗 Related Files

- [whatsapp.py](../backend/app/api/whatsapp.py) - Webhook handlers
- [whatsapp_service.py](../backend/app/services/whatsapp_service.py) - WhatsApp service methods
- [customers.py](../backend/app/api/customers.py) - Customer registration API
- [transactions.py](../backend/app/api/transactions.py) - Transaction API
- [rewards.py](../backend/app/api/rewards.py) - Redemption API
- [TWILIO_WHATSAPP_COMPLETE_GUIDE.md](./TWILIO_WHATSAPP_COMPLETE_GUIDE.md) - Twilio setup guide
