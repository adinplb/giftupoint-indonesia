# Twilio WhatsApp Integration

## Overview

GiftuPoint uses Twilio WhatsApp Business API for customer notifications.

**Phone**: +6285123342224  
**Provider**: Twilio (BYON - Bring Your Own Number)

## Setup (30 min)

### 1. Create Twilio Account

1. Sign up at [twilio.com/try-twilio](https://www.twilio.com/try-twilio)
2. Upgrade to paid account (trial can't send to other numbers)
3. Top up minimum $20

### 2. Get Credentials

From [Twilio Console](https://console.twilio.com):
- **Account SID**: `ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`
- **Auth Token**: Click "Show" to copy

### 3. Setup WhatsApp Number

**Option A: Sandbox (Testing)**
- Console → Messaging → Try it out → Send a WhatsApp message
- Users must send `join <keyword>` first

**Option B: Production Number**
- Console → Messaging → WhatsApp senders → Add sender
- Submit business verification (1-3 days approval)

### 4. Create Templates

Templates required for messages outside 24-hour window.

Go to: Console → Content Template Builder → Create Template

**Main Template: `giftupoint_notification`**
- Category: `MARKETING`
- Variables: `{{1}}` name, `{{2}}` store, `{{3}}` amount, `{{4}}` points, `{{5}}` total
- Buttons: "Cek Poin", "Lihat Reward"

Template approval takes 24-48 hours.

### 5. Configure Environment

Add to GitLab CI/CD Variables (or `.env`):

```env
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your-auth-token
TWILIO_WHATSAPP_NUMBER=+6285123342224
TWILIO_TEMPLATE_NOTIFICATION=HXxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

## Message Types

| Type | Trigger | Template |
|------|---------|----------|
| Welcome | New customer | giftupoint_notification |
| Transaction | Purchase | giftupoint_notification |
| Redemption | Reward claimed | Plain text |
| Promo | Broadcast | Plain text |

## Pricing

| Category | Cost/msg |
|----------|----------|
| UTILITY | ~Rp 75 |
| MARKETING | ~Rp 375 |

## Troubleshooting

**Messages not sending:**
- Check credentials in environment variables
- Verify phone format: `+628xxx` (with country code)
- Check template is approved
- View logs: `docker service logs giftupoint_backend`

**Template rejected:**
- Remove emojis from template body
- Use formal language
- Add `_Powered by GiftuPoint_` footer
