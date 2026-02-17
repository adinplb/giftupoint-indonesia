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

## Local Development

```bash
docker compose up -d

# Access:
# Frontend: http://localhost
# Backend:  http://localhost:8000/docs
```

## Environments

| Env | Branch | Domain |
|-----|--------|--------|
| Production | `master` | giftupoint.com |
| Development | `development` | dev.giftupoint.com |

## Features

- **Multi-tenant** - One backend, many merchants
- **WhatsApp notifications** - Transaction alerts, rewards, promos
- **Interactive messages** - Buttons, carousels, list-pickers
- **Multi-card wallet** - Customers manage multiple loyalty cards

## Cost

~Rp 700K/month for 10 merchants (VPS + Twilio messages)

---

**WhatsApp**: +6285123342224
