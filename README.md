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
- **Quota/token-based pricing** - Pemikat / Penglaris / Primadona self-service tiers + Enterprise (custom quote), with plan-tier feature gating (`require_plan_tier` in `backend/app/core/security.py`)
- **Registration + survey combined** - registration form doubles as the merchant profiling survey, no separate onboarding step

## Registration Flow

Calon merchant yang klik CTA di landing page (mis. "Daftar Sekarang" / "Beli Paket Sekarang") membuka `RegistrationModal` langsung — tidak ada halaman survey terpisah lagi.

```
CTA buttons → /?openRegistration=1 → RegistrationModal (3 step) → verifikasi email → login merchant
```

**Steps** (`frontend/src/components/RegistrationModal.tsx`):
1. Profil Bisnis — identitas usaha + pemilihan paket kuota (Pemikat/Penglaris/Primadona)
2. Situasi Saat Ini — jam ramai, POS, loyalitas sebelumnya, dll.
3. Tujuan & Harapan — goals, ekspektasi, dan upload bukti pembayaran (transfer manual ke rekening BNI founder — belum pakai payment gateway)

Setelah submit: merchant diminta verifikasi email, lalu menunggu admin GiftuPoint memverifikasi bukti pembayaran dari Admin Dashboard sebelum bisa login penuh. Data registrasi (yang sekaligus berfungsi sebagai survey profil bisnis) tersimpan di MongoDB collection `survey_responses` melalui endpoint registrasi — lihat `backend/app/api/registration.py` dan `backend/app/api/survey.py`.

**Admin endpoints:**
- `GET /api/v1/survey/admin` — list paginated survey/registration responses
- `GET /api/v1/survey/admin/export` — download CSV
- `GET /api/v1/registration/admin/pending-payments` — antrian verifikasi bukti pembayaran
- Admin dashboard → tab **Survey Results** / **Pending Registrations**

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
