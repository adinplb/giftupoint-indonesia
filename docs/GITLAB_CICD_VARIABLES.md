# GitLab CI/CD Variables

Store these in **GitLab → Settings → CI/CD → Variables**.

## Secrets (Masked + Protected)

| Variable | Description |
|----------|-------------|
| `SECRET_KEY_DEV` | JWT secret for development |
| `SECRET_KEY_PROD` | JWT secret for production |
| `TWILIO_ACCOUNT_SID` | Twilio Account SID |
| `TWILIO_AUTH_TOKEN` | Twilio Auth Token |
| `RESEND_API_KEY` | Email service API key |
| `OPENAI_API_KEY` | OpenAI API key (optional) |

## Twilio Templates

| Variable | Value |
|----------|-------|
| `TWILIO_WHATSAPP_NUMBER` | `+6285123342224` |
| `TWILIO_TEMPLATE_NOTIFICATION` | `HXxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx` |
| `TWILIO_TEMPLATE_NOTIFICATION_CAROUSEL` | `HXb1d7ccd8cdf63e9377d7690b8faeea14` |
| `TWILIO_TEMPLATE_WELCOME_CAROUSEL` | `HXb7bb3fd15a9a8c49c1ed742459d2c9d1` |
| `TWILIO_TEMPLATE_MEMBERSHIP` | `HXe9f61550485ed762a916cdbe92a3ed2e` |
| `TWILIO_TEMPLATE_NO_MERCHANT` | `HX3121f1c6ac8a960aa77972c87e19c54d` |
| `TWILIO_TEMPLATE_CATEGORY_CARDS` | `HXb5eb368f68c3dd7ca96ea17bf9130071` |

## Domains

| Variable | Dev | Prod |
|----------|-----|------|
| `DOMAIN_DEV` | `dev.giftupoint.com` | - |
| `DOMAIN_PROD` | - | `giftupoint.com` |
| `FRONTEND_URL_DEV` | `https://dev.giftupoint.com` | - |
| `FRONTEND_URL_PROD` | - | `https://giftupoint.com` |
| `TWILIO_WEBHOOK_URL_DEV` | `https://api-dev.giftupoint.com` | - |
| `TWILIO_WEBHOOK_URL_PROD` | - | `https://api.giftupoint.com` |

## Database

| Variable | Dev | Prod |
|----------|-----|------|
| `MONGODB_URL_DEV` | `mongodb://mongodb:27017` | - |
| `MONGODB_URL_PROD` | - | `mongodb://mongodb:27017` |
| `MONGODB_DATABASE_DEV` | `giftupoint_dev` | - |
| `MONGODB_DATABASE_PROD` | - | `giftupoint` |

## Other

| Variable | Default |
|----------|---------|
| `ACME_EMAIL` | Your email for Let's Encrypt |
| `EMAIL_FROM` | `no-reply@giftupoint.com` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `1440` |

## How It Works

1. Pipeline reads variables from GitLab Settings
2. Generates `.env` file on server during deploy
3. Docker stack uses the new environment

**To update:** Change value in GitLab → Re-run pipeline
