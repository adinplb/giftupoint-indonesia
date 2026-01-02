# GiftuPoint - Docker Swarm Deployment Guide

**Platform**: Ubuntu Server 24.04 LTS
**Deployment**: Docker Swarm
**Load Balancer**: Traefik v3
**Database**: MongoDB (self-hosted) or Firestore (remote)
**Registry**: GitLab Container Registry
**CI/CD**: GitLab CI/CD
**Status**: Production-Ready

---

## Table of Contents
1. [Overview](#overview)
2. [Server Requirements](#server-requirements)
3. [Initial Server Setup](#initial-server-setup)
4. [Docker Swarm Setup](#docker-swarm-setup)
5. [GitLab CI/CD Setup](#gitlab-cicd-setup)
6. [Deployment](#deployment)
7. [SSL & Domain Setup](#ssl--domain-setup)
8. [Monitoring & Logs](#monitoring--logs)
9. [Backup & Recovery](#backup--recovery)
10. [Scaling](#scaling)
11. [Troubleshooting](#troubleshooting)

---

## Overview

### Architecture

```
                    Internet
                        │
                        ▼
              ┌─────────────────┐
              │   Traefik v3    │  ← Reverse Proxy + SSL
              │   (Port 80/443) │
              └────────┬────────┘
                       │
         ┌─────────────┼─────────────┐
         │             │             │
         ▼             ▼             ▼
   ┌──────────┐  ┌──────────┐  ┌──────────┐
   │ Frontend │  │ Backend  │  │ Backend  │
   │  (Nginx) │  │ (FastAPI)│  │ (FastAPI)│
   │ Replica 1│  │ Replica 1│  │ Replica 2│
   └──────────┘  └────┬─────┘  └────┬─────┘
                      │             │
                      └──────┬──────┘
                             │
                      ┌──────▼──────┐
                      │   MongoDB   │
                      │  (Primary)  │
                      └─────────────┘
```

### Why Docker Swarm?

| Aspect | Kubernetes | Docker Swarm | Winner |
|--------|------------|--------------|--------|
| **Complexity** | High | Low | 🏆 Swarm |
| **Learning Curve** | Steep | Gentle | 🏆 Swarm |
| **Resource Usage** | Heavy | Light | 🏆 Swarm |
| **Small Teams** | Overkill | Perfect | 🏆 Swarm |
| **Built-in** | No | Docker native | 🏆 Swarm |
| **Cost** | $$$$ | $ | 🏆 Swarm |

**Perfect for GiftuPoint because:**
- ✅ Simple single-server or multi-node deployment
- ✅ Zero additional tooling required
- ✅ Built-in service discovery and load balancing
- ✅ Rolling updates with zero downtime
- ✅ Easy to understand and maintain

---

## Server Requirements

### Minimum (Development/Testing)
```yaml
CPU: 2 cores
RAM: 4 GB
Storage: 40 GB SSD
OS: Ubuntu Server 24.04 LTS
```

### Recommended (Production)
```yaml
CPU: 4 cores
RAM: 8 GB
Storage: 100 GB SSD
OS: Ubuntu Server 24.04 LTS
Network: 1 Gbps
```

### Recommended VPS Providers (Indonesia)
| Provider | Spec | Monthly Cost |
|----------|------|--------------|
| DigitalOcean | 4GB/2CPU | ~$24 |
| Vultr | 4GB/2CPU | ~$24 |
| Linode | 4GB/2CPU | ~$24 |
| IDCloudHost | 4GB/2CPU | ~Rp 300,000 |
| Biznet Gio | 4GB/2CPU | ~Rp 350,000 |

---

## Initial Server Setup

### Step 1: Connect to Server

```bash
ssh root@your-server-ip
```

### Step 2: Update System

```bash
apt update && apt upgrade -y
```

### Step 3: Create Deploy User

```bash
# Create user
adduser giftupoint

# Add to sudo group
usermod -aG sudo giftupoint

# Setup SSH key
mkdir -p /home/giftupoint/.ssh
cp ~/.ssh/authorized_keys /home/giftupoint/.ssh/
chown -R giftupoint:giftupoint /home/giftupoint/.ssh

# Switch to new user
su - giftupoint
```

### Step 4: Install Docker

```bash
# Install Docker
curl -fsSL https://get.docker.com | sh

# Add user to docker group
sudo usermod -aG docker $USER

# Start Docker
sudo systemctl enable docker
sudo systemctl start docker

# Verify installation
docker --version
docker compose version
```

### Step 5: Configure Firewall

```bash
# Allow SSH
sudo ufw allow 22/tcp

# Allow HTTP/HTTPS
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Allow Docker Swarm (if multi-node)
sudo ufw allow 2377/tcp  # Cluster management
sudo ufw allow 7946/tcp  # Node communication
sudo ufw allow 7946/udp
sudo ufw allow 4789/udp  # Overlay network

# Enable firewall
sudo ufw enable
sudo ufw status
```

---

## Docker Swarm Setup

### Step 1: Initialize Swarm

```bash
# Initialize swarm (single node)
docker swarm init

# Save the join token (for adding more nodes later)
docker swarm join-token worker
docker swarm join-token manager
```

### Step 2: Create Networks

```bash
# Create external network for Traefik
docker network create --driver=overlay --attachable traefik-public
```

### Step 3: Clone Repository

```bash
cd ~
git clone https://github.com/yourusername/giftupoint-indonesia.git
cd giftupoint-indonesia
```

### Step 4: Create Environment File

```bash
# Create .env file
cat > .env << 'EOF'
# =============================================================================
# GIFTUPOINT - PRODUCTION ENVIRONMENT
# =============================================================================

# Registry (use localhost:5000 for local registry or your registry URL)
REGISTRY=localhost:5000
TAG=latest

# Application
SECRET_KEY=your-super-secret-key-change-this-in-production-min-32-chars

# Domain (change to your domain)
DOMAIN=giftupoint.yourdomain.com

# MongoDB
MONGO_ROOT_USERNAME=admin
MONGO_ROOT_PASSWORD=your-strong-mongodb-password

# Twilio WhatsApp
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your-twilio-auth-token
TWILIO_WHATSAPP_NUMBER=+6285123342224

# Twilio Templates (optional)
TWILIO_TEMPLATE_WELCOME_CAROUSEL=
TWILIO_TEMPLATE_TRANSACTION_CONFIRMATION=
TWILIO_TEMPLATE_VOUCHER_DELIVERY=
TWILIO_TEMPLATE_PROMOTIONAL_OFFER=

# OpenAI (optional)
OPENAI_API_KEY=

# CORS
ALLOWED_ORIGINS=https://giftupoint.yourdomain.com

# SSL/ACME
ACME_EMAIL=your-email@example.com

# Traefik Dashboard (generate with: htpasswd -nb admin password)
TRAEFIK_DASHBOARD_CREDENTIALS=admin:$$apr1$$xyz...

EOF

# Secure the file
chmod 600 .env
```

### Step 5: Generate Traefik Credentials

```bash
# Install htpasswd
sudo apt install apache2-utils -y

# Generate credentials (escape $ with $$)
htpasswd -nb admin your-secure-password | sed 's/\$/\$\$/g'

# Copy output to TRAEFIK_DASHBOARD_CREDENTIALS in .env
```

---

## GitLab CI/CD Setup

### Container Registry

Images are stored in GitLab Container Registry:
```
registry.gitlab.com/giftu/giftupoint-indonesia/backend:latest
registry.gitlab.com/giftu/giftupoint-indonesia/frontend:latest
```

### Pipeline Stages

The CI/CD pipeline (`.gitlab-ci.yml`) has 3 stages:

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│    BUILD    │ ──▶ │    TEST     │ ──▶ │   DEPLOY    │
│             │     │             │     │             │
│ - backend   │     │ - pytest    │     │ - staging   │
│ - frontend  │     │ - lint      │     │ - production│
└─────────────┘     └─────────────┘     └─────────────┘
```

### GitLab CI/CD Variables

Set these variables in GitLab → Settings → CI/CD → Variables:

| Variable | Description | Protected | Masked |
|----------|-------------|-----------|--------|
| `SSH_PRIVATE_KEY` | SSH key to access production server | ✅ | ✅ |
| `SSH_HOST` | Production server IP/hostname | ✅ | ❌ |
| `SSH_USER` | SSH username (e.g., giftupoint) | ✅ | ❌ |
| `SSH_KNOWN_HOSTS` | Output of `ssh-keyscan $SSH_HOST` | ✅ | ❌ |

### Manual Build & Push

```bash
# Login to GitLab registry
docker login registry.gitlab.com

# Build images
./deploy.sh build

# Push to registry
./deploy.sh push
```

### Trigger Pipeline

Push to `main` branch triggers:
- **Backend changes** → Build backend image
- **Frontend changes** → Build frontend image
- **Manual** → Deploy to production

---

## Deployment

### Step 1: Build Images

**Option A: Build Locally & Push**
```bash
# Build images
./deploy.sh build

# Push to GitLab registry
./deploy.sh push
```

**Option B: Use GitLab CI/CD (Recommended)**
```bash
# Push code to main branch
git push origin main

# Pipeline will build and push images automatically
```

### Step 2: Pull Images on Server

```bash
# Login to GitLab registry on server
docker login registry.gitlab.com

# Pull latest images
docker pull registry.gitlab.com/giftu/giftupoint-indonesia/backend:latest
docker pull registry.gitlab.com/giftu/giftupoint-indonesia/frontend:latest
```

### Step 3: Deploy Stack

```bash
# Load environment variables
export $(cat .env | grep -v '^#' | xargs)

# Deploy the stack
docker stack deploy -c docker-stack.yml giftupoint

# Verify deployment
docker stack services giftupoint
docker service ls
```

### Step 4: Verify Services

```bash
# Check all services are running
docker service ls

# Check backend logs
docker service logs giftupoint_backend -f

# Check frontend logs
docker service logs giftupoint_frontend -f

# Check MongoDB logs
docker service logs giftupoint_mongodb -f

# Check Traefik logs
docker service logs giftupoint_traefik -f
```

---

## SSL & Domain Setup

### Step 1: Configure DNS

Add these DNS records to your domain:

```
Type    Name                    Value
A       giftupoint              your-server-ip
A       api.giftupoint          your-server-ip
A       traefik.giftupoint      your-server-ip
```

### Step 2: Update Stack Configuration

Edit `docker-stack.yml` and replace `giftupoint.yourdomain.com` with your actual domain.

### Step 3: Redeploy

```bash
docker stack deploy -c docker-stack.yml giftupoint
```

SSL certificates will be automatically obtained from Let's Encrypt.

---

## Monitoring & Logs

### View Service Status

```bash
# List all services
docker service ls

# Inspect a service
docker service inspect giftupoint_backend

# View replicas
docker service ps giftupoint_backend
```

### View Logs

```bash
# Real-time logs
docker service logs -f giftupoint_backend

# Last 100 lines
docker service logs --tail 100 giftupoint_backend

# All services
docker service logs -f giftupoint_backend &
docker service logs -f giftupoint_frontend &
docker service logs -f giftupoint_mongodb &
```

### Resource Usage

```bash
# View container stats
docker stats

# Node resources
docker node ls
docker node inspect self
```

### Traefik Dashboard

Access at: `https://traefik.giftupoint.yourdomain.com`

---

## Backup & Recovery

### MongoDB Backup

```bash
# Create backup directory
mkdir -p ~/backups

# Backup MongoDB
docker exec $(docker ps -qf "name=giftupoint_mongodb") \
  mongodump --archive=/tmp/backup.archive --gzip

# Copy backup
docker cp $(docker ps -qf "name=giftupoint_mongodb"):/tmp/backup.archive \
  ~/backups/mongodb-$(date +%Y%m%d-%H%M%S).archive
```

### MongoDB Restore

```bash
# Copy backup to container
docker cp ~/backups/mongodb-YYYYMMDD-HHMMSS.archive \
  $(docker ps -qf "name=giftupoint_mongodb"):/tmp/backup.archive

# Restore
docker exec $(docker ps -qf "name=giftupoint_mongodb") \
  mongorestore --archive=/tmp/backup.archive --gzip --drop
```

### Automated Backup Script

```bash
# Create backup script
cat > ~/backup-mongodb.sh << 'EOF'
#!/bin/bash
BACKUP_DIR=~/backups
CONTAINER=$(docker ps -qf "name=giftupoint_mongodb")
DATE=$(date +%Y%m%d-%H%M%S)

docker exec $CONTAINER mongodump --archive=/tmp/backup.archive --gzip
docker cp $CONTAINER:/tmp/backup.archive $BACKUP_DIR/mongodb-$DATE.archive

# Keep only last 7 days
find $BACKUP_DIR -name "mongodb-*.archive" -mtime +7 -delete

echo "Backup completed: mongodb-$DATE.archive"
EOF

chmod +x ~/backup-mongodb.sh

# Add to crontab (daily at 2 AM)
(crontab -l 2>/dev/null; echo "0 2 * * * ~/backup-mongodb.sh") | crontab -
```

---

## Scaling

### Scale Services

```bash
# Scale backend to 3 replicas
docker service scale giftupoint_backend=3

# Scale frontend to 2 replicas
docker service scale giftupoint_frontend=2

# Verify
docker service ls
```

### Add Worker Nodes

On the manager node:
```bash
# Get join token
docker swarm join-token worker
```

On the worker node:
```bash
# Join swarm
docker swarm join --token SWMTKN-xxx manager-ip:2377
```

On the manager node:
```bash
# Verify node joined
docker node ls

# Redeploy to distribute services
docker stack deploy -c docker-stack.yml giftupoint
```

---

## Troubleshooting

### Service Not Starting

```bash
# Check service status
docker service ps giftupoint_backend --no-trunc

# Check logs
docker service logs giftupoint_backend

# Force update
docker service update --force giftupoint_backend
```

### Container Keeps Restarting

```bash
# Check container logs
docker logs $(docker ps -qf "name=giftupoint_backend") --tail 100

# Check health
docker inspect $(docker ps -qf "name=giftupoint_backend") | jq '.[0].State.Health'
```

### Network Issues

```bash
# List networks
docker network ls

# Inspect network
docker network inspect traefik-public

# Recreate network
docker network rm traefik-public
docker network create --driver=overlay --attachable traefik-public
```

### MongoDB Connection Issues

```bash
# Check MongoDB is running
docker service ps giftupoint_mongodb

# Test connection
docker exec -it $(docker ps -qf "name=giftupoint_mongodb") mongosh

# Check environment variables
docker service inspect giftupoint_backend --format '{{json .Spec.TaskTemplate.ContainerSpec.Env}}'
```

### SSL Certificate Issues

```bash
# Check Traefik logs
docker service logs giftupoint_traefik | grep -i acme

# Check certificate volume
docker volume inspect giftupoint_traefik-certificates
```

### Rolling Restart

```bash
# Restart all services
docker service update --force giftupoint_backend
docker service update --force giftupoint_frontend
```

### Full Redeploy

```bash
# Remove stack
docker stack rm giftupoint

# Wait for cleanup
sleep 10

# Redeploy
docker stack deploy -c docker-stack.yml giftupoint
```

---

## Quick Reference

### Common Commands

```bash
# Build images locally
./deploy.sh build

# Push to GitLab registry
./deploy.sh push

# Pull from GitLab registry
./deploy.sh pull

# Deploy/Update
docker stack deploy -c docker-stack.yml giftupoint

# Remove stack
docker stack rm giftupoint

# View services
docker service ls

# View logs
docker service logs -f giftupoint_backend

# Scale
docker service scale giftupoint_backend=3

# Update service with new image
docker service update --image registry.gitlab.com/giftu/giftupoint-indonesia/backend:v2 giftupoint_backend

# Rolling restart
docker service update --force giftupoint_backend
```

### Endpoints

| Service | URL |
|---------|-----|
| Frontend | https://giftupoint.yourdomain.com |
| API | https://api.giftupoint.yourdomain.com |
| API Docs | https://api.giftupoint.yourdomain.com/docs |
| Traefik Dashboard | https://traefik.giftupoint.yourdomain.com |
| Health Check | https://api.giftupoint.yourdomain.com/health |

---

## Cost Comparison: GCP vs Self-Hosted

### Previous (GCP Cloud Run)
```yaml
Cloud Run:        ~$50/month (depending on usage)
Firestore:        ~$25/month
Cloud Storage:    ~$5/month
WhatsApp (Twilio): ~$20/month
Total:            ~$100/month
```

### Current (Docker Swarm on VPS)
```yaml
VPS (4GB/2CPU):   ~$24/month
WhatsApp (Twilio): ~$20/month
Total:            ~$44/month

Savings:          ~56% reduction! 🎉
```

---

## Migration from GCP

If migrating existing data from Firestore:

1. **Export Firestore data**
   ```bash
   gcloud firestore export gs://your-bucket/backup
   ```

2. **Download and convert to MongoDB format**

3. **Import to MongoDB**
   ```bash
   docker exec -i $(docker ps -qf "name=giftupoint_mongodb") \
     mongoimport --db giftupoint --collection customers --file /tmp/customers.json
   ```

---

**Need help?** Check the logs first, then open an issue on GitHub.
