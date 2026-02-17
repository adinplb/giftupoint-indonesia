# Deployment Guide

## Environments

| Environment | Branch | Domain | API |
|-------------|--------|--------|-----|
| Production | `master` | giftupoint.com | api.giftupoint.com |
| Development | `development` | dev.giftupoint.com | api-dev.giftupoint.com |

## Prerequisites

- Ubuntu Server 24.04 LTS
- Docker + Docker Swarm
- GitLab Runner with `docker` tag

## DNS Setup

Point these domains to your server IP:
```
giftupoint.com, api.giftupoint.com
dev.giftupoint.com, api-dev.giftupoint.com
```

## CI/CD Pipeline

Pipeline runs automatically on push:

| Branch | Build | Deploy |
|--------|-------|--------|
| `master` | Auto | Manual trigger |
| `development` | Auto | Auto |

### Environment Variables

Store in **GitLab → Settings → CI/CD → Variables**. See [GITLAB_CICD_VARIABLES.md](GITLAB_CICD_VARIABLES.md) for full list.

## Manual Deployment

```bash
# SSH to server
ssh user@your-server

# Login to registry
docker login registry.gitlab.com

# Deploy
docker stack deploy -c docker-stack.yml giftupoint
```

## Update Services

```bash
# Production
docker service update --force --image registry.gitlab.com/giftu/giftupoint-indonesia/backend:latest giftupoint_backend
docker service update --force --image registry.gitlab.com/giftu/giftupoint-indonesia/frontend:latest giftupoint_frontend

# Development
docker service update --force --image registry.gitlab.com/giftu/giftupoint-indonesia/backend:dev giftupoint-dev_backend
docker service update --force --image registry.gitlab.com/giftu/giftupoint-indonesia/frontend:dev giftupoint-dev_frontend
```

## Monitoring

```bash
# Check services
docker service ls

# View logs
docker service logs -f giftupoint_backend
```

## Rollback

```bash
docker service update --rollback giftupoint_backend
```
