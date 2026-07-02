# Docker Setup Guide

This guide explains how to build and run the Marketplace PWA Platform using Docker.

## Prerequisites

- Docker Desktop installed and running
- `.env.local` file with your environment variables (copy from `.env.example`)

## Quick Start

### Option 1: Using the Build Script (Recommended)

```bash
# Build the Docker image
./docker-build.sh

# Run the container
docker run -p 3000:3000 --env-file .env.local marketplace-pwa-platform:latest
```

### Option 2: Using Docker Compose

```bash
# Build and start all services
docker-compose up --build

# Or run in detached mode
docker-compose up -d --build

# Stop all services
docker-compose down

# View logs
docker-compose logs -f app
```

### Option 3: Manual Docker Build

```bash
# Build the image manually
docker build \
  --build-arg NEXT_PUBLIC_SUPABASE_URL="http://localhost:54321" \
  --build-arg NEXT_PUBLIC_SUPABASE_ANON_KEY="your_key" \
  --build-arg SUPABASE_SERVICE_ROLE_KEY="your_key" \
  --build-arg NEXT_PUBLIC_APP_URL="http://localhost:3000" \
  --build-arg NEXT_PUBLIC_DEFAULT_LOCALE="ar" \
  -t marketplace-pwa-platform:latest \
  .

# Run the container
docker run -p 3000:3000 \
  -e NEXT_PUBLIC_SUPABASE_URL="http://localhost:54321" \
  -e NEXT_PUBLIC_SUPABASE_ANON_KEY="your_key" \
  -e SUPABASE_SERVICE_ROLE_KEY="your_key" \
  marketplace-pwa-platform:latest
```

## Docker Architecture

The setup includes multiple services:

- **app**: Next.js 15 application (port 3000)
- **supabase-db**: PostgreSQL 17 database (port 54322)
- **supabase-studio**: Supabase Studio UI (port 54323)
- **supabase-kong**: API Gateway (port 54321)
- **inbucket**: Email testing server (port 54324)

## Environment Variables

Required environment variables for Docker build:

```bash
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_DEFAULT_LOCALE=ar
```

Create a `.env.local` file or `.env.docker` file with these variables.

## Dockerfile Details

The Dockerfile uses a multi-stage build process:

1. **base**: Base Node.js 20 Alpine image
2. **deps**: Install dependencies with `npm ci`
3. **builder**: Build the Next.js application with Turbopack
4. **runner**: Production image with minimal footprint

### Build Optimizations

- Uses standalone output mode for smaller image size
- Multi-stage build reduces final image size
- Non-root user (nextjs) for security
- Alpine Linux for minimal base image

## Accessing Services

Once running, access the services at:

- **Application**: http://localhost:3000
- **Supabase Studio**: http://localhost:54323
- **Supabase API**: http://localhost:54321
- **Inbucket (Email)**: http://localhost:54324
- **PostgreSQL**: localhost:54322

## Development Workflow

### Full Stack with Docker Compose

```bash
# Start everything
docker-compose up -d

# Check logs
docker-compose logs -f

# Rebuild after code changes
docker-compose up --build

# Stop everything
docker-compose down
```

### Hybrid Development (Recommended)

For faster development, you can:

1. Run Supabase locally with `supabase start`
2. Run the Next.js app in development mode with `npm run dev`
3. Use Docker only for production builds and testing

## Troubleshooting

### Build Fails with "supabaseUrl is required"

Make sure you pass environment variables as build arguments:

```bash
./docker-build.sh
# or
docker-compose up --build
```

### Container Can't Connect to Supabase

If running the app container separately from Supabase:

```bash
# Use host.docker.internal instead of localhost
NEXT_PUBLIC_SUPABASE_URL=http://host.docker.internal:54321
```

### Permission Errors

The container runs as non-root user `nextjs` (uid 1001). If you mount volumes, ensure proper permissions.

### View Container Logs

```bash
# Docker run
docker logs <container-id>

# Docker Compose
docker-compose logs -f app
```

## Production Deployment

For production deployment:

1. Set production environment variables
2. Use a proper PostgreSQL database (not local Supabase)
3. Configure proper secrets management
4. Use a reverse proxy (nginx/Caddy)
5. Enable HTTPS

Example production build:

```bash
docker build \
  --build-arg NEXT_PUBLIC_SUPABASE_URL="https://your-project.supabase.co" \
  --build-arg NEXT_PUBLIC_SUPABASE_ANON_KEY="your_production_key" \
  --build-arg NEXT_PUBLIC_APP_URL="https://yourdomain.com" \
  -t marketplace-pwa-platform:production \
  .
```

## Docker Commands Reference

```bash
# List images
docker images

# List running containers
docker ps

# Stop container
docker stop <container-id>

# Remove container
docker rm <container-id>

# Remove image
docker rmi marketplace-pwa-platform:latest

# Clean up everything
docker system prune -a
```

## Next Steps

- Configure your production Supabase instance
- Set up CI/CD pipeline for automated builds
- Configure container orchestration (Kubernetes/Docker Swarm)
- Set up monitoring and logging
