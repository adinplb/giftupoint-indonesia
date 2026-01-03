#!/bin/bash
# =============================================================================
# GiftuPoint - Deploy Script for Docker Swarm
# =============================================================================
# Registry: registry.gitlab.com/giftu/giftupoint-indonesia
# Usage: ./deploy.sh [command]
# Commands:
#   build     - Build Docker images
#   push      - Push images to GitLab registry
#   deploy    - Deploy or update the stack
#   logs      - View service logs
#   status    - Check service status
#   restart   - Restart all services
#   stop      - Stop and remove the stack
#   backup    - Backup MongoDB
#   help      - Show this help message
# =============================================================================

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
STACK_NAME="giftupoint"
COMPOSE_FILE="docker-stack.yml"
BACKUP_DIR="$HOME/backups"

# GitLab Container Registry
REGISTRY="registry.gitlab.com/giftu/giftupoint-indonesia"
BACKEND_IMAGE="$REGISTRY/backend"
FRONTEND_IMAGE="$REGISTRY/frontend"
TAG="${TAG:-latest}"

# Load environment variables
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
fi

# Functions
print_header() {
    echo -e "${BLUE}============================================${NC}"
    echo -e "${BLUE}  GiftuPoint - $1${NC}"
    echo -e "${BLUE}============================================${NC}"
}

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

check_docker() {
    if ! command -v docker &> /dev/null; then
        print_error "Docker is not installed"
        exit 1
    fi
    
    if ! docker info &> /dev/null; then
        print_error "Docker daemon is not running"
        exit 1
    fi
}

check_swarm() {
    if ! docker info | grep -q "Swarm: active"; then
        print_warning "Docker Swarm is not initialized"
        echo "Initializing Docker Swarm..."
        docker swarm init
        print_success "Docker Swarm initialized"
    fi
}

create_network() {
    if ! docker network ls | grep -q "traefik-public"; then
        echo "Creating traefik-public network..."
        docker network create --driver=overlay --attachable traefik-public
        print_success "Network created"
    fi
}

build_images() {
    print_header "Building Images"
    
    echo "Building backend..."
    docker build -t $BACKEND_IMAGE:$TAG -t $BACKEND_IMAGE:latest ./backend
    print_success "Backend built"
    
    echo "Building frontend..."
    docker build -t $FRONTEND_IMAGE:$TAG -t $FRONTEND_IMAGE:latest ./frontend
    print_success "Frontend built"
}

push_images() {
    print_header "Pushing Images to GitLab Registry"
    
    echo "Logging in to GitLab registry..."
    docker login registry.gitlab.com
    
    echo "Pushing backend..."
    docker push $BACKEND_IMAGE:$TAG
    docker push $BACKEND_IMAGE:latest
    print_success "Backend pushed"
    
    echo "Pushing frontend..."
    docker push $FRONTEND_IMAGE:$TAG
    docker push $FRONTEND_IMAGE:latest
    print_success "Frontend pushed"
    
    print_success "All images pushed to registry.gitlab.com/giftu/giftupoint-indonesia"
}

pull_images() {
    print_header "Pulling Images from GitLab Registry"
    
    echo "Logging in to GitLab registry..."
    docker login registry.gitlab.com
    
    echo "Pulling backend..."
    docker pull $BACKEND_IMAGE:latest
    
    echo "Pulling frontend..."
    docker pull $FRONTEND_IMAGE:latest
    
    print_success "All images pulled"
}

deploy_stack() {
    print_header "Deploying Stack"
    
    check_swarm
    create_network
    
    echo "Deploying $STACK_NAME..."
    docker stack deploy -c $COMPOSE_FILE $STACK_NAME
    
    print_success "Stack deployed!"
    echo ""
    echo "Checking services..."
    sleep 5
    docker stack services $STACK_NAME
}

show_logs() {
    print_header "Service Logs"
    
    SERVICE=${2:-backend}
    echo "Showing logs for giftupoint_$SERVICE..."
    docker service logs -f ${STACK_NAME}_$SERVICE
}

show_status() {
    print_header "Stack Status"
    
    echo "Services:"
    docker stack services $STACK_NAME
    echo ""
    echo "Containers:"
    docker stack ps $STACK_NAME
}

restart_services() {
    print_header "Restarting Services"
    
    echo "Restarting backend..."
    docker service update --force ${STACK_NAME}_backend
    
    echo "Restarting frontend..."
    docker service update --force ${STACK_NAME}_frontend
    
    print_success "Services restarted"
}

stop_stack() {
    print_header "Stopping Stack"
    
    read -p "Are you sure you want to stop the stack? (y/N) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        docker stack rm $STACK_NAME
        print_success "Stack stopped"
    else
        echo "Cancelled"
    fi
}

backup_mongodb() {
    print_header "Backup MongoDB"
    
    mkdir -p $BACKUP_DIR
    
    CONTAINER=$(docker ps -qf "name=${STACK_NAME}_mongodb")
    
    if [ -z "$CONTAINER" ]; then
        print_error "MongoDB container not found"
        exit 1
    fi
    
    DATE=$(date +%Y%m%d-%H%M%S)
    BACKUP_FILE="mongodb-$DATE.archive"
    
    echo "Creating backup..."
    docker exec $CONTAINER mongodump --archive=/tmp/backup.archive --gzip
    docker cp $CONTAINER:/tmp/backup.archive $BACKUP_DIR/$BACKUP_FILE
    
    print_success "Backup saved to $BACKUP_DIR/$BACKUP_FILE"
    
    # Cleanup old backups (keep last 7)
    echo "Cleaning up old backups..."
    ls -t $BACKUP_DIR/mongodb-*.archive | tail -n +8 | xargs -r rm
}

show_help() {
    echo "GiftuPoint Deploy Script"
    echo ""
    echo "Registry: registry.gitlab.com/giftu/giftupoint-indonesia"
    echo ""
    echo "Usage: ./deploy.sh [command]"
    echo ""
    echo "Commands:"
    echo "  build     Build Docker images locally"
    echo "  push      Push images to GitLab registry"
    echo "  pull      Pull images from GitLab registry"
    echo "  deploy    Deploy or update the stack"
    echo "  logs      View service logs (usage: ./deploy.sh logs [service])"
    echo "  status    Check service status"
    echo "  restart   Restart all services"
    echo "  stop      Stop and remove the stack"
    echo "  backup    Backup MongoDB"
    echo "  help      Show this help message"
    echo ""
    echo "Examples:"
    echo "  ./deploy.sh build              # Build images locally"
    echo "  ./deploy.sh push               # Push to GitLab registry"
    echo "  ./deploy.sh deploy             # Deploy stack"
    echo "  ./deploy.sh logs backend       # View backend logs"
    echo "  TAG=v1.0.0 ./deploy.sh build   # Build with specific tag"
}

# Main
check_docker

case "$1" in
    build)
        build_images
        ;;
    push)
        push_images
        ;;
    pull)
        pull_images
        ;;
    deploy)
        deploy_stack
        ;;
    logs)
        show_logs "$@"
        ;;
    status)
        show_status
        ;;
    restart)
        restart_services
        ;;
    stop)
        stop_stack
        ;;
    backup)
        backup_mongodb
        ;;
    help|--help|-h|"")
        show_help
        ;;
    *)
        print_error "Unknown command: $1"
        echo ""
        show_help
        exit 1
        ;;
esac
