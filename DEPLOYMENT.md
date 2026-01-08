# GiftuPoint - Multi-Environment Deployment Guide

## Overview

GiftuPoint supports 3 deployment environments:

| Environment | Branch | Domain | API Domain |
|-------------|--------|--------|------------|
| **Production** | `master` | giftupoint.com | api.giftupoint.com |
| **Development** | `development` | dev.giftupoint.com | api.dev.giftupoint.com |
| **Demo** | `demo` | demo.giftupoint.com | api.demo.giftupoint.com |

## Prerequisites

### Server Setup
- Ubuntu Server 24.04 LTS
- Docker + Docker Swarm initialized
- Traefik running with Let's Encrypt

### DNS Configuration
Add the following DNS records (A records pointing to your server IP):

```
giftupoint.com          → YOUR_SERVER_IP
api.giftupoint.com      → YOUR_SERVER_IP
dev.giftupoint.com      → YOUR_SERVER_IP
api.dev.giftupoint.com  → YOUR_SERVER_IP
demo.giftupoint.com     → YOUR_SERVER_IP
api.demo.giftupoint.com → YOUR_SERVER_IP
```

### GitLab Runner
Ensure GitLab Runner is installed with `docker` tag.

## Branching Strategy

```
master (production)
├── development
└── demo
```

### Workflow
1. **Feature Development**: Create feature branches from `development`
2. **Testing**: Merge to `development` → auto-build, manual deploy to dev.giftupoint.com
3. **Staging/Demo**: Merge to `demo` → deploy to demo.giftupoint.com
4. **Production**: Merge to `master` → deploy to giftupoint.com

## Git Branch Setup

```bash
# Create development branch
git checkout master
git checkout -b development
git push -u origin development

# Create demo branch
git checkout master
git checkout -b demo
git push -u origin demo
```

## Stack Files

| Environment | Stack File | Stack Name |
|-------------|------------|------------|
| Production | `docker-stack.yml` | `giftupoint` |
| Development | `docker-stack.dev.yml` | `giftupoint-dev` |
| Demo | `docker-stack.demo.yml` | `giftupoint-demo` |

## Manual Deployment

### First-time Deployment

```bash
# SSH to server
ssh user@giftu-srv

# Login to registry
docker login registry.gitlab.com

# Deploy all environments
docker stack deploy -c docker-stack.yml giftupoint
docker stack deploy -c docker-stack.dev.yml giftupoint-dev
docker stack deploy -c docker-stack.demo.yml giftupoint-demo
```

### Update Services

```bash
# Production
docker service update --force --image registry.gitlab.com/giftu/giftupoint-indonesia/backend:latest giftupoint_backend
docker service update --force --image registry.gitlab.com/giftu/giftupoint-indonesia/frontend:latest giftupoint_frontend

# Development
docker service update --force --image registry.gitlab.com/giftu/giftupoint-indonesia/backend:dev giftupoint-dev_backend
docker service update --force --image registry.gitlab.com/giftu/giftupoint-indonesia/frontend:dev giftupoint-dev_frontend

# Demo
docker service update --force --image registry.gitlab.com/giftu/giftupoint-indonesia/backend:demo giftupoint-demo_backend
docker service update --force --image registry.gitlab.com/giftu/giftupoint-indonesia/frontend:demo giftupoint-demo_frontend
```

## CI/CD Pipeline

### Triggers

| Branch | Build Job | Deploy Job |
|--------|-----------|------------|
| `master` | `build-backend-prod`, `build-frontend-prod` | `deploy-production` (manual) |
| `development` | `build-backend-dev`, `build-frontend-dev` | `deploy-development` (manual) |
| `demo` | `build-backend-demo`, `build-frontend-demo` | `deploy-demo` (manual) |

### Image Tags

| Environment | Backend Tag | Frontend Tag |
|-------------|-------------|--------------|
| Production | `:latest`, `:SHA` | `:latest`, `:SHA` |
| Development | `:dev`, `:dev-SHA` | `:dev`, `:dev-SHA` |
| Demo | `:demo`, `:demo-SHA` | `:demo`, `:demo-SHA` |

## Environment Variables

Each environment has its own `.env` file or GitLab CI/CD variables:

### Required Variables
```bash
# Security
SECRET_KEY=your-secret-key

# MongoDB
MONGO_ROOT_USERNAME=admin
MONGO_ROOT_PASSWORD=your-mongo-password

# Twilio WhatsApp
TWILIO_ACCOUNT_SID=your-account-sid
TWILIO_AUTH_TOKEN=your-auth-token
TWILIO_WHATSAPP_NUMBER=whatsapp:+14155238886
```

### Environment-Specific
| Variable | Production | Development | Demo |
|----------|------------|-------------|------|
| `ENVIRONMENT` | production | development | demo |
| `DEBUG` | False | True | False |
| `MONGODB_DATABASE` | giftupoint | giftupoint_dev | giftupoint_demo |
| `ALLOWED_ORIGINS` | https://giftupoint.com | https://dev.giftupoint.com | https://demo.giftupoint.com |

## Monitoring

### Check Service Status
```bash
# All stacks
docker stack ls

# Production services
docker service ls | grep giftupoint_

# Development services
docker service ls | grep giftupoint-dev_

# Demo services
docker service ls | grep giftupoint-demo_
```

### View Logs
```bash
# Production backend
docker service logs -f giftupoint_backend

# Development backend
docker service logs -f giftupoint-dev_backend

# Demo backend
docker service logs -f giftupoint-demo_backend
```

## Database Isolation

Each environment has its own MongoDB instance:
- **Production**: `mongodb://mongodb:27017/giftupoint`
- **Development**: `mongodb://mongodb-dev:27017/giftupoint_dev`
- **Demo**: `mongodb://mongodb-demo:27017/giftupoint_demo`

## Traefik Router Names

Each environment uses unique Traefik router names to avoid conflicts:

| Service | Router Name |
|---------|-------------|
| Production Backend | `giftupoint-backend` |
| Production Frontend | `giftupoint-frontend` |
| Dev Backend | `giftupoint-dev-backend` |
| Dev Frontend | `giftupoint-dev-frontend` |
| Demo Backend | `giftupoint-demo-backend` |
| Demo Frontend | `giftupoint-demo-frontend` |

## Rollback

```bash
# Rollback to previous version (production example)
docker service update --rollback giftupoint_backend
docker service update --rollback giftupoint_frontend
```

## Clean Up

```bash
# Remove a stack completely
docker stack rm giftupoint-dev

# Prune unused resources
docker system prune -af
```
