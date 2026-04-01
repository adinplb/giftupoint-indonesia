# 🎁 GiftuPoint

Multi-tenant WhatsApp loyalty platform for Indonesian retail & coffee shops.

## Quick Start

```bash
# Clone & configure
git clone https://gitlab.com/giftu/giftupoint-indonesia.git
cd giftupoint-indonesia
cp env.example .env  # Edit with your credentials

# Deploy
docker swarm init
docker network create --driver=overlay --attachable traefik-public
docker stack deploy -c docker-stack.yml giftupoint

# Check status
docker service ls
```

## Stack

| Layer | Tech |
|-------|------|
| Backend | FastAPI + MongoDB |
| Frontend | React + Vite + Tailwind |
| WhatsApp | Twilio Business API |
| Deploy | Docker Swarm + Traefik |

## Documentation

| Doc | Description |
|-----|-------------|
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Server setup & CI/CD |
| [docs/TWILIO.md](docs/TWILIO.md) | WhatsApp integration |
| [docs/GITLAB_CICD_VARIABLES.md](docs/GITLAB_CICD_VARIABLES.md) | Environment variables |

## Features

- **Multi-tenant** - One backend, many merchants
- **WhatsApp notifications** - Transaction alerts, rewards, promos
- **Interactive messages** - Buttons, carousels, list-pickers
- **Multi-card wallet** - Customers manage multiple loyalty cards
- **Pre-registration survey** - 3-step onboarding survey with XP gamification before merchant sign-up

## Pre-Registration Survey Flow

Calon merchant yang klik CTA (Get Started / Start Free Now / Start 14-Day Free Trial) akan diarahkan ke survey pre-registrasi sebelum mendaftar.

```
CTA buttons → /survey → 3-step survey + registration form → access code modal → /login
```

**Steps:**
1. Profil Bisnis (nama, kategori, omzet, dll.)
2. Situasi Saat Ini (jam ramai, POS, loyalitas sebelumnya, dll.)
3. Tujuan & Harapan (goals multi-select, ekspektasi revenue, dll.)
4. Form Registrasi (nama toko, pemilik, WhatsApp, email, password — dalam route /survey yang sama)

Data survey tersimpan di MongoDB collection `survey_responses`.

**Admin endpoints:**
- `GET /api/v1/survey/admin` — list paginated responses
- `GET /api/v1/survey/admin/export` — download CSV
- Admin dashboard → tab **Survey Results**

## Local Development

```bash
docker compose up -d

# Access:
# Frontend:     http://localhost
# Backend docs: http://localhost:8000/docs
# DB admin:     http://localhost:8081  (admin / admin123)
```

## Environments

| Env | Branch | Domain |
|-----|--------|--------|
| Production | `master` | giftupoint.com |
| Development | `development` | dev.giftupoint.com |

## Cost

~Rp 700K/month for 10 merchants (VPS + Twilio messages)

---

**WhatsApp**: +6285123342224
