# Fly.io Deployment Guide

This guide explains how to deploy the Meeting Notes App to Fly.io.

## Prerequisites

1. Fly.io CLI installed: `curl -L https://fly.io/install.sh | sh`
2. Fly.io account created
3. Logged in: `fly auth login`

## Step 1: Initialize Fly.io App

```bash
# Initialize the app
fly launch --name meeting-notes-app

# This will create a fly.toml file (already provided in infrastructure/deploy/)
```

## Step 2: Set Up Secrets

```bash
# Set all required secrets
fly secrets set DATABASE_URL="postgresql://user:pass@host:5432/db"
fly secrets set REDIS_HOST="your-redis-host"
fly secrets set REDIS_PORT="6379"
fly secrets set DEEPGRAM_API_KEY="your-key"
fly secrets set ZOOM_CLIENT_ID="your-id"
fly secrets set ZOOM_CLIENT_SECRET="your-secret"
fly secrets set JWT_SECRET="your-secret"
fly secrets set OPENAI_API_KEY="your-key"
fly secrets set GEMINI_API_KEY="your-key"
fly secrets set AWS_ACCESS_KEY_ID="your-key"
fly secrets set AWS_SECRET_ACCESS_KEY="your-secret"
fly secrets set S3_ENDPOINT="your-s3-endpoint"
fly secrets set AWS_S3_BUCKET="recordings"
```

## Step 3: Set Up PostgreSQL

```bash
# Create PostgreSQL database
fly postgres create --name meeting-notes-db

# Attach to app
fly postgres attach --app meeting-notes-app meeting-notes-db
```

## Step 4: Set Up Redis

```bash
# Create Redis instance
fly redis create --name meeting-notes-redis

# Attach to app
fly redis attach --app meeting-notes-app meeting-notes-redis
```

## Step 5: Deploy

```bash
# Deploy the app
fly deploy

# Or deploy from infrastructure directory
cd infrastructure
fly deploy --config deploy/fly.toml
```

## Step 6: Scale Workers (Optional)

```bash
# Scale worker processes
fly scale count worker-analysis=1
fly scale count worker-transcript=1
```

## Step 7: View Logs

```bash
# View app logs
fly logs

# View specific process logs
fly logs --app meeting-notes-app
```

## Additional Commands

```bash
# SSH into the machine
fly ssh console

# Check app status
fly status

# Open app in browser
fly open
```

