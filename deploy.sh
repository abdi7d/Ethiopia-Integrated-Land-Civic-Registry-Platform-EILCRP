#!/bin/bash
# ==============================================================================
# Production Deployment Script for National Land & House Registration System
# ==============================================================================

set -e

echo "🚀 [1/8] Starting Deployment..."
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# 1. Enable Maintenance Mode (with bypass secret if provided)
echo "🔒 [2/8] Activating Application Maintenance Mode..."
cd "$ROOT_DIR/backend"
php artisan down --render="errors::503" --secret="deploy-bypass-token" || true

# 2. Update Codebase
echo "📥 [3/8] Fetching Latest Changes from Git..."
cd "$ROOT_DIR"
git fetch origin main
git reset --hard origin/main

# 3. Backend: Install Composer Dependencies & Optimize
echo "📦 [4/8] Installing Backend Composer Dependencies (Optimized)..."
cd "$ROOT_DIR/backend"
composer install --no-dev --prefer-dist --optimize-autoloader --no-interaction

# 4. Database Migrations
echo "🗄️ [5/8] Running Database Migrations..."
php artisan migrate --force

# 5. Clear and Cache Application Configurations & Routes
echo "⚡ [6/8] Caching Configurations, Routes, and Blade Views..."
php artisan config:clear
php artisan cache:clear
php artisan route:clear
php artisan view:clear

php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan event:cache

# Ensure Public Storage Symlink exists
php artisan storage:link || true

# Restart Queue Workers
php artisan queue:restart

# 6. Frontend: Build Production Bundle
echo "🎨 [7/8] Building Frontend React Vite Bundle..."
cd "$ROOT_DIR/frontend"
npm ci
npm run build

# 7. Bring Application Back Online
echo "✅ [8/8] Bringing Application Online..."
cd "$ROOT_DIR/backend"
php artisan up

echo "🎉 Deployment successfully completed! Live at: $(php artisan env)"
