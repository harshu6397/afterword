#!/bin/bash

# Afterword Docker Development Script

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to check if .env file exists
check_env_file() {
    if [[ ! -f .env ]]; then
        print_warning ".env file not found!"
        print_status "Copying .env.example to .env..."
        cp .env.example .env
        print_warning "Please edit .env file with your actual values before proceeding."
        exit 1
    fi
}

# Function to check if Docker is running
check_docker() {
    if ! docker info >/dev/null 2>&1; then
        print_error "Docker is not running. Please start Docker and try again."
        exit 1
    fi
}

# Function to build and start services
start_dev() {
    print_status "Starting development environment..."
    check_env_file
    check_docker
    
    docker-compose up --build -d
    print_success "Development environment started!"
    print_status "Frontend: http://localhost:3000"
    print_status "Backend API: http://localhost:8000"
    print_status "API Docs: http://localhost:8000/backend/docs"
}

# Function to start production
start_prod() {
    print_status "Starting production environment..."
    check_env_file
    check_docker
    
    docker-compose -f docker-compose.prod.yml up --build -d
    print_success "Production environment started!"
    print_status "Application: http://localhost"
}

# Function to stop services
stop_services() {
    print_status "Stopping services..."
    docker-compose down
    docker-compose -f docker-compose.prod.yml down 2>/dev/null || true
    print_success "Services stopped!"
}

# Function to view logs
view_logs() {
    local service=$1
    if [[ -z $service ]]; then
        docker-compose logs -f
    else
        docker-compose logs -f "$service"
    fi
}

# Function to run database migration
migrate_db() {
    print_status "Running database migrations..."
    docker-compose exec backend alembic upgrade head
    print_success "Database migrations completed!"
}

# Function to clean up Docker resources
cleanup() {
    print_status "Cleaning up Docker resources..."
    docker-compose down -v
    docker system prune -f
    print_success "Cleanup completed!"
}

# Function to rebuild specific service
rebuild_service() {
    local service=$1
    if [[ -z $service ]]; then
        print_error "Please specify a service name (backend, frontend, postgres, redis)"
        exit 1
    fi
    
    print_status "Rebuilding $service..."
    docker-compose build "$service"
    docker-compose up -d "$service"
    print_success "$service rebuilt and restarted!"
}

# Function to show help
show_help() {
    echo "Afterword Docker Development Script"
    echo ""
    echo "Usage: $0 [COMMAND]"
    echo ""
    echo "Commands:"
    echo "  dev             Start development environment"
    echo "  prod            Start production environment"
    echo "  stop            Stop all services"
    echo "  logs [service]  View logs (optionally for specific service)"
    echo "  migrate         Run database migrations"
    echo "  rebuild [service] Rebuild and restart specific service"
    echo "  cleanup         Clean up Docker resources"
    echo "  help            Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0 dev                    # Start development environment"
    echo "  $0 logs backend           # View backend logs"
    echo "  $0 rebuild frontend       # Rebuild frontend service"
}

# Main script logic
case "${1:-help}" in
    "dev")
        start_dev
        ;;
    "prod")
        start_prod
        ;;
    "stop")
        stop_services
        ;;
    "logs")
        view_logs "$2"
        ;;
    "migrate")
        migrate_db
        ;;
    "rebuild")
        rebuild_service "$2"
        ;;
    "cleanup")
        cleanup
        ;;
    "help"|*)
        show_help
        ;;
esac
