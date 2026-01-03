# GiftuPoint - Docker Swarm Deployment Guide

**Platform**: Ubuntu Server 24.04 LTS
**Deployment**: Docker Swarm
**Load Balancer**: Traefik v3
**Database**: MongoDB (self-hosted)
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

```yaml
CPU: 4 cores
RAM: 8 GB
Storage: 60 GB SSD
OS: Ubuntu Server 24.04 LTS
Network: 1 Gbps
```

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

### Step 3: Install GitLab Runner

GitLab Runner will be used for CI/CD deployments:

```bash
# Install GitLab Runner
curl -L --output /tmp/gitlab-runner.deb https://packages.gitlab.com/runner/gitlab-runner/packages/ubuntu/noble/gitlab-runner_17.7.0-1_amd64.deb/download.deb
dpkg -i /tmp/gitlab-runner.deb

# The gitlab-runner user is created automatically
# Add to docker group (after Docker is installed)
sudo usermod -aG docker gitlab-runner

# Register the runner (get token from GitLab → Settings → CI/CD → Runners)
gitlab-runner register \
  --url https://gitlab.com \
  --token YOUR_RUNNER_TOKEN \
  --executor shell \
  --description "docker" \
  --tag-list "docker"

# Create project directory for deployments
sudo mkdir -p /home/gitlab-runner/giftupoint-indonesia
sudo chown -R gitlab-runner:gitlab-runner /home/gitlab-runner/giftupoint-indonesia
```

### Step 4: Install Docker

```bash
# Install Docker
curl -fsSL https://get.docker.com | sh

# Add gitlab-runner to docker group
sudo usermod -aG docker gitlab-runner

# Start Docker
sudo systemctl enable docker
sudo systemctl start docker

# Restart gitlab-runner to pick up group changes
sudo systemctl restart gitlab-runner

# Verify installation
docker --version
docker compose version
```

---

## Docker Swarm Setup

### Step 1: Initialize Swarm

```bash
# Initialize swarm (single node)
docker swarm init
```

### Step 2: Create Networks

```bash
# Create external network for Traefik
docker network create --driver=overlay --attachable traefik-public
```

### Step 3: Clone Repository

```bash
# Clone to gitlab-runner home directory (for CI/CD access)
cd /home/gitlab-runner
sudo -u gitlab-runner git clone https://gitlab.com/giftu/giftupoint-indonesia.git
cd giftupoint-indonesia
```

### Step 4: Create Environment File

```bash
# Create .env file
cp .env.twilio.example .env

# Edit file
vi .env 

# Secure the file
chmod 600 .env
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

With shell executor, CI/CD runs directly on the production server using the `gitlab-runner` user.

**Predefined variables (automatic):**
| Variable | Description |
|----------|-------------|
| `CI_REGISTRY` | `registry.gitlab.com` |
| `CI_REGISTRY_USER` | GitLab CI token username |
| `CI_REGISTRY_PASSWORD` | GitLab CI token password |
| `CI_REGISTRY_IMAGE` | `registry.gitlab.com/giftu/giftupoint-indonesia` |
| `CI_JOB_TOKEN` | Token for git clone during deployment |

### Trigger Pipeline

Push to `master` branch triggers:
- **Backend changes** → Build backend image
- **Frontend changes** → Build frontend image
- **Manual** → Deploy to production

---

## Deployment

### Deploy Stack (First Time Only)

```bash
# Login to GitLab registry
docker login registry.gitlab.com

# Load environment variables
export $(cat .env | grep -v '^#' | xargs)

# Deploy the stack
docker stack deploy -c docker-stack.yml giftupoint

# Verify deployment
docker stack services giftupoint
docker service ls
```

### Step 3: Verify Services

```bash
# Check all services are running
docker service ls

# Check backend logs
docker service logs giftupoint_backend

# Check frontend logs
docker service logs giftupoint_frontend

# Check MongoDB logs
docker service logs giftupoint_mongodb

# Check Traefik logs
docker service logs giftupoint_traefik
```

---

## SSL & Domain Setup

### Step 1: Configure DNS

Add these DNS records to your domain:

```
Type    Name                    Value
A       console                 172.93.186.131
A       api                     172.93.186.131
A       traefik                 172.93.186.131
```

**Your domains:**
- `console.giftupoint.com` → Frontend
- `api.giftupoint.com` → Backend API
- `traefik.giftupoint.com` → Traefik Dashboard

### Step 2: Redeploy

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

Access at: `https://traefik.giftupoint.com`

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
# Create backup script (as root or gitlab-runner)
cat > /home/gitlab-runner/backup-mongodb.sh << 'EOF'
#!/bin/bash
BACKUP_DIR=/home/gitlab-runner/backups
mkdir -p $BACKUP_DIR
CONTAINER=$(docker ps -qf "name=giftupoint_mongodb")
DATE=$(date +%Y%m%d-%H%M%S)

docker exec $CONTAINER mongodump --archive=/tmp/backup.archive --gzip
docker cp $CONTAINER:/tmp/backup.archive $BACKUP_DIR/mongodb-$DATE.archive

# Keep only last 7 days
find $BACKUP_DIR -name "mongodb-*.archive" -mtime +7 -delete

echo "Backup completed: mongodb-$DATE.archive"
EOF

chmod +x /home/gitlab-runner/backup-mongodb.sh
chown gitlab-runner:gitlab-runner /home/gitlab-runner/backup-mongodb.sh

# Add to gitlab-runner's crontab (daily at 2 AM)
sudo -u gitlab-runner crontab -l 2>/dev/null | { cat; echo "0 2 * * * /home/gitlab-runner/backup-mongodb.sh"; } | sudo -u gitlab-runner crontab -
```

---

## Troubleshooting

### Common Commands

```bash
# Deploy/Update stack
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
docker service update --image registry.gitlab.com/giftu/giftupoint-indonesia/backend:latest giftupoint_backend

# Rolling restart
docker service update --force giftupoint_backend
```

### Endpoints

| Service | URL |
|---------|-----|
| Frontend | https://console.giftupoint.com |
| API | https://api.giftupoint.com |
| API Docs | https://api.giftupoint.com/docs |
| Traefik Dashboard | https://traefik.giftupoint.com |
| Health Check | https://api.giftupoint.com/health |

---

**Need help?** Check the logs first, then open an issue on GitLab.
