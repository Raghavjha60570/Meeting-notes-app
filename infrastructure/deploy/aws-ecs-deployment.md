# AWS ECS Deployment Guide

This guide explains how to deploy the Meeting Notes App to AWS ECS.

## Prerequisites

1. AWS CLI configured with appropriate credentials
2. Docker installed locally
3. ECR repository created
4. ECS cluster created
5. RDS PostgreSQL database
6. ElastiCache Redis instance
7. S3 bucket for file storage

## Step 1: Build and Push Docker Images

```bash
# Login to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com

# Build backend image
docker build -f infrastructure/backend.Dockerfile -t meeting-notes-backend:latest .

# Tag for ECR
docker tag meeting-notes-backend:latest YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/meeting-notes-backend:latest

# Push to ECR
docker push YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/meeting-notes-backend:latest
```

## Step 2: Set Up Secrets in AWS Secrets Manager

Create secrets for sensitive environment variables:

```bash
aws secretsmanager create-secret \
  --name meeting-notes/database-url \
  --secret-string "postgresql://user:pass@rds-endpoint:5432/dbname"

aws secretsmanager create-secret \
  --name meeting-notes/jwt-secret \
  --secret-string "your-jwt-secret"

# ... repeat for other secrets
```

## Step 3: Update Task Definition

1. Edit `infrastructure/deploy/aws-ecs-task-definition.json`
2. Replace placeholders:
   - `ACCOUNT_ID` - Your AWS account ID
   - `REGION` - Your AWS region
   - `YOUR_ECR_REPO` - Your ECR repository URL
3. Update ARNs for secrets and roles

## Step 4: Register Task Definition

```bash
aws ecs register-task-definition \
  --cli-input-json file://infrastructure/deploy/aws-ecs-task-definition.json
```

## Step 5: Create ECS Service

```bash
aws ecs create-service \
  --cluster meeting-notes-cluster \
  --service-name meeting-notes-service \
  --task-definition meeting-notes-app \
  --desired-count 1 \
  --launch-type FARGATE \
  --network-configuration "awsvpcConfiguration={subnets=[subnet-xxx],securityGroups=[sg-xxx],assignPublicIp=ENABLED}"
```

## Step 6: Set Up Application Load Balancer

1. Create ALB in AWS Console
2. Configure target group pointing to ECS service
3. Set up health check on `/health` endpoint
4. Configure SSL certificate

## Additional Resources

- RDS: Create PostgreSQL database
- ElastiCache: Create Redis cluster
- S3: Create bucket for recordings
- IAM: Set up execution and task roles with appropriate permissions

