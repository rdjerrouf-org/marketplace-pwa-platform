#!/bin/bash

# Docker Build Script for Grocery PWA Platform
# This script builds the Docker image with proper environment variables

set -e

echo "🐳 Building Grocery PWA Platform Docker Image..."

# Check if .env.local exists
if [ ! -f .env.local ]; then
    echo "❌ Error: .env.local file not found!"
    echo "Please create .env.local with your environment variables"
    exit 1
fi

# Load environment variables from .env.local
export $(cat .env.local | grep -v '^#' | xargs)

echo "✅ Environment variables loaded from .env.local"

# Build the Docker image with build arguments
docker build \
  --build-arg NEXT_PUBLIC_SUPABASE_URL="${NEXT_PUBLIC_SUPABASE_URL}" \
  --build-arg NEXT_PUBLIC_SUPABASE_ANON_KEY="${NEXT_PUBLIC_SUPABASE_ANON_KEY}" \
  --build-arg SUPABASE_SERVICE_ROLE_KEY="${SUPABASE_SERVICE_ROLE_KEY}" \
  --build-arg NEXT_PUBLIC_APP_URL="${NEXT_PUBLIC_APP_URL:-http://localhost:3000}" \
  --build-arg NEXT_PUBLIC_DEFAULT_LOCALE="${NEXT_PUBLIC_DEFAULT_LOCALE:-ar}" \
  -t grocery-pwa-platform:latest \
  .

echo "✅ Docker image built successfully!"
echo ""
echo "To run the container:"
echo "  docker run -p 3000:3000 --env-file .env.local grocery-pwa-platform:latest"
echo ""
echo "Or use docker-compose:"
echo "  docker-compose up"
