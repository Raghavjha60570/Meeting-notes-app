# Infrastructure Setup

Complete infrastructure layer for the Meeting Notes App, including Docker, Docker Compose, and deployment templates.

## Directory Structure

```
infrastructure/
├── backend.Dockerfile          # Backend multistage Docker build
├── frontend.Dockerfile         # Frontend build + nginx
├── docker-compose.yml          # Local development stack
├── nginx.conf                  # Nginx configuration for frontend
├── scripts/
│   └── wait-for.sh            # Service readiness checker
├── deploy/
│   ├── render.yaml            # Render.com deployment config
│   ├── railway.json           # Railway deployment config
│   ├── aws-ecs-task-definition.json  # AWS ECS task definition
│   ├── aws-ecs-deployment.md  # AWS ECS deployment guide
│   ├── fly.toml               # Fly.io configuration
│   └── fly-deployment.md      # Fly.io deployment guide
└── k8s/                       # Kubernetes templates (future)
```

## Quick Start

### Prerequisites

- Docker and Docker Compose installed
- Node.js 20+ (for local development)

### Local Development with Docker Compose

1. **Copy environment variables:**
   ```bash
   cp .env.example .env
   ```

2. **Edit `.env` file** with your API keys and secrets

3. **Start all services:**
   ```bash
   cd infrastructure
   docker-compose up -d
   ```

4. **Run database migrations:**
   ```bash
   docker-compose exec server npx prisma migrate dev
   ```

5. **Access services:**
   - Frontend: http://localhost:8080
   - Backend API: http://localhost:3000
   - MinIO Console: http://localhost:9001 (minio/minio123)
   - PostgreSQL: localhost:5432
   - Redis: localhost:6379

### Building Individual Services

**Backend:**
```bash
docker build -f infrastructure/backend.Dockerfile -t meeting-notes-backend:latest .
```

**Frontend:**
```bash
docker build -f infrastructure/frontend.Dockerfile -t meeting-notes-frontend:latest .
```

## Services

### Server (Backend)
- **Port:** 3000
- **Health Check:** `GET /health`
- **Dependencies:** PostgreSQL, Redis, MinIO

### Frontend
- **Port:** 80 (mapped to 8080)
- **Build:** Vite + React
- **Server:** Nginx

### PostgreSQL
- **Port:** 5432
- **Database:** meetingdb
- **User:** meetingapp
- **Password:** meetingpass (change in production!)

### Redis
- **Port:** 6379
- **Purpose:** Queue management (BullMQ)

### MinIO (S3-compatible storage)
- **API Port:** 9000
- **Console Port:** 9001
- **Root User:** minio
- **Root Password:** minio123 (change in production!)

### Workers
- **worker-analysis:** Processes analysis jobs from queue
- **worker-transcript:** Handles Deepgram transcript callbacks

## Environment Variables

See `.env.example` for all required environment variables. Key variables:

- `DATABASE_URL` - PostgreSQL connection string
- `REDIS_HOST` / `REDIS_PORT` - Redis connection
- `DEEPGRAM_API_KEY` - Deepgram API key
- `ZOOM_CLIENT_ID` / `ZOOM_CLIENT_SECRET` - Zoom OAuth credentials
- `JWT_SECRET` - JWT signing secret
- `OPENAI_API_KEY` - OpenAI API key
- `S3_ENDPOINT` - S3/MinIO endpoint URL

## Health Checks

All services include Docker health checks:

- **Server:** `GET http://localhost:3000/health`
- **PostgreSQL:** `pg_isready`
- **Redis:** `redis-cli ping`
- **MinIO:** `curl http://localhost:9000/minio/health/live`

## Logging

- Backend uses Winston logger
- Request IDs are automatically generated and included in logs
- Logs are written to `logs/combined.log` and `logs/error.log`
- Console output in development mode

## Deployment

### Render.com

1. Connect your GitHub repository
2. Use `infrastructure/deploy/render.yaml` as the configuration
3. Set environment variables in Render dashboard
4. Deploy!

### Railway

1. Connect your GitHub repository
2. Railway will auto-detect `infrastructure/deploy/railway.json`
3. Set environment variables
4. Deploy!

### AWS ECS

See `infrastructure/deploy/aws-ecs-deployment.md` for detailed instructions.

### Fly.io

See `infrastructure/deploy/fly-deployment.md` for detailed instructions.

## Production Considerations

1. **Change default passwords** in `.env` and docker-compose.yml
2. **Use managed services** for PostgreSQL and Redis in production
3. **Set up SSL/TLS** for all services
4. **Configure proper backup** strategies
5. **Set up monitoring** and alerting
6. **Use secrets management** (AWS Secrets Manager, etc.)
7. **Enable log aggregation** (CloudWatch, Datadog, etc.)

## Troubleshooting

### Services won't start
- Check Docker logs: `docker-compose logs [service-name]`
- Verify environment variables are set correctly
- Ensure ports are not already in use

### Database connection errors
- Wait for PostgreSQL to be healthy: `docker-compose ps`
- Check DATABASE_URL format
- Verify network connectivity between services

### MinIO bucket errors
- Buckets are auto-created on first use
- Check MinIO console at http://localhost:9001
- Verify S3 credentials in `.env`

## Development vs Production

**Development (docker-compose.yml):**
- Volume mounts for hot reload
- Development dependencies included
- Console logging enabled

**Production (Dockerfiles):**
- Optimized multistage builds
- Production dependencies only
- Non-root user execution
- Health checks configured

