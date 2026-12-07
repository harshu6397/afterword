# Afterword Docker Setup

This repository includes Docker configurations for both development and production environments.

## Prerequisites

- Docker
- Docker Compose
- Git

## Quick Start (Development)

1. **Clone the repository and navigate to the project directory**

2. **Copy environment file**
   ```bash
   cp .env.example .env
   ```

3. **Edit the `.env` file with your actual values**
   - Set all required environment variables
   - Ensure `DB_HOST=postgres` for Docker setup
   - Ensure `REDIS_URL=redis://redis:6379` for Docker setup

4. **Build and run the application**
   ```bash
   docker-compose up --build
   ```

5. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - API Documentation: http://localhost:8000/backend/docs

## Production Deployment

1. **Set environment to production**
   ```bash
   export ENV=production
   ```

2. **Use production docker-compose file**
   ```bash
   docker-compose -f docker-compose.prod.yml up --build -d
   ```

3. **Access the application**
   - Frontend: http://localhost (port 80)
   - Backend API: http://localhost/backend/

## Services

### Backend (FastAPI)
- **Port**: 8000 (development) / Internal (production)
- **Health Check**: `/backend/api/health`
- **API Docs**: `/backend/docs`

### Frontend (React + Vite)
- **Port**: 3000 (development) / 80 (production)
- **Built with**: Nginx for serving static files and proxying API calls

### Database (PostgreSQL)
- **Port**: 5432
- **Database**: Configured via environment variables
- **Data**: Persisted in Docker volume `postgres_data`

### Cache (Redis)
- **Port**: 6379
- **Data**: Persisted in Docker volume `redis_data`

## Docker Commands

### Development
```bash
# Build and start all services
docker-compose up --build

# Start services in background
docker-compose up -d

# Stop all services
docker-compose down

# View logs
docker-compose logs -f [service_name]

# Rebuild specific service
docker-compose build [service_name]
```

### Production
```bash
# Build and start production services
docker-compose -f docker-compose.prod.yml up --build -d

# Stop production services
docker-compose -f docker-compose.prod.yml down

# View production logs
docker-compose -f docker-compose.prod.yml logs -f [service_name]
```

## Database Migration

Run database migrations inside the backend container:

```bash
# Development
docker-compose exec backend alembic upgrade head

# Production
docker-compose -f docker-compose.prod.yml exec backend alembic upgrade head
```

## Troubleshooting

### Common Issues

1. **Port conflicts**
   - Ensure ports 3000, 8000, 5432, 6379 are not in use
   - Modify port mappings in docker-compose.yml if needed

2. **Environment variables not set**
   - Check `.env` file exists and contains all required variables
   - Ensure no extra spaces around `=` in environment variables

3. **Database connection issues**
   - Ensure `DB_HOST=postgres` in your `.env` file
   - Wait for database health check to pass before backend starts

4. **Permission issues**
   - Ensure Docker has permission to access the project directory
   - Check file permissions for `storage/` directories

### Viewing Logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f postgres
docker-compose logs -f redis
```

### Accessing Containers
```bash
# Backend container
docker-compose exec backend bash

# Database container
docker-compose exec postgres psql -U postgres -d yt_notes

# Redis container
docker-compose exec redis redis-cli
```

## File Structure

```
├── Dockerfile                 # Backend development Dockerfile
├── Dockerfile.prod           # Backend production Dockerfile
├── docker-compose.yml        # Development services
├── docker-compose.prod.yml   # Production services
├── .dockerignore            # Backend Docker ignore
├── frontend/
│   ├── Dockerfile           # Frontend development Dockerfile
│   ├── Dockerfile.prod      # Frontend production Dockerfile
│   ├── .dockerignore       # Frontend Docker ignore
│   ├── nginx.conf          # Development nginx config
│   └── nginx.prod.conf     # Production nginx config
└── scripts/
    └── init-db.sql         # Database initialization
```

## Security Notes

- Production uses non-root users in containers
- Security headers are configured in nginx
- Environment variables should never be committed to version control
- Use secrets management in production environments
- Consider using Docker secrets for sensitive data

## Performance Optimization

### Production Optimizations
- Multi-stage builds for smaller image sizes
- Nginx for efficient static file serving
- Gunicorn with multiple workers for backend
- Gzip compression enabled
- Static asset caching configured
- Health checks for all services

### Resource Limits
Consider adding resource limits in production:

```yaml
services:
  backend:
    deploy:
      resources:
        limits:
          cpus: '0.50'
          memory: 512M
        reservations:
          cpus: '0.25'
          memory: 256M
```
