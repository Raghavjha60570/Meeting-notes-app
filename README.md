# Meeting Notes App Backend

Complete backend implementation for a Meeting Notes App (TL;DV alternative).

## Architecture

- **Node.js + Express** - REST API server
- **Prisma** - Database ORM
- **PostgreSQL** - Database
- **Redis + BullMQ** - Queue system
- **Deepgram** - Real-time transcription
- **Zoom Meeting SDK** - Meeting integration
- **AWS S3** - File storage

## Getting Started

See `server/README.md` for detailed setup instructions.

## Project Status

✅ Phase 1: Base Backend Setup - Complete
✅ Phase 2: DevOps Infrastructure - Complete
✅ Phase 3: CI/CD Pipeline - Complete
✅ Phase 4: Google Meet Bot - Complete

## CI/CD Pipeline

This project uses GitHub Actions for continuous integration and deployment.

### Workflows

- **`ci.yml`** - Runs on PRs and pushes, validates code quality, builds, and tests
- **`deploy_backend.yml`** - Deploys backend to Render/Railway on push to main
- **`deploy_frontend.yml`** - Deploys frontend to Vercel on push to main
- **`docker_build.yml`** - Validates Docker builds (manual trigger)
- **`cleanup.yml`** - Scheduled cleanup of old artifacts and branches

### Branch Protection

- **PRs**: Must pass CI before merge
- **Main branch**: Triggers production deployments
- **Feature branches**: Run tests only (no deployment)

### Required GitHub Secrets

Add these secrets in your GitHub repository settings:

```bash
# Deployment
RENDER_DEPLOY_HOOK=your_render_deploy_hook_url
VERCEL_TOKEN=your_vercel_token
RAILWAY_TOKEN=your_railway_token

# Docker (optional)
DOCKERHUB_USERNAME=your_dockerhub_username
DOCKERHUB_TOKEN=your_dockerhub_token

# URLs
BACKEND_URL=https://your-backend-url.com
FRONTEND_URL=https://your-frontend-url.com
VITE_API_URL=https://your-backend-url.com

# Notifications (optional)
SLACK_WEBHOOK_URL=your_slack_webhook_url

# Service-specific secrets (for Railway/Fly.io/AWS deployments)
AWS_ACCESS_KEY_ID=your_aws_access_key
AWS_SECRET_ACCESS_KEY=your_aws_secret_access_key
DATABASE_URL=your_production_database_url
REDIS_URL=your_production_redis_url
OPENAI_API_KEY=your_openai_api_key
DEEPGRAM_API_KEY=your_deepgram_api_key
JWT_SECRET=your_jwt_secret
```

### Local Development with CI/CD

1. **Run tests locally:**
   ```bash
   cd backend/server && npm test
   cd ../../frontend && npm run build
   ```

2. **Test Docker builds:**
   ```bash
   docker build -f infrastructure/backend.Dockerfile .
   docker build -f infrastructure/frontend.Dockerfile .
   ```

3. **Validate infrastructure:**
   ```bash
   docker compose -f infrastructure/docker-compose.yml config
   ```

