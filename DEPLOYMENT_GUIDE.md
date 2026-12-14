# 🚀 Production Deployment & Server Configuration Guide
## National Land & House Registration System (NLHRS)

This guide is for the **CI/CD Engineer & DevOps Team** to configure, provision, and deploy this repository to production.

---

## 📋 1. System Requirements & Stack Overview

| Component | Technology | Recommended Version |
| :--- | :--- | :--- |
| **OS** | Ubuntu LTS (22.04 / 24.04) or Debian 12 | Linux x86_64 / arm64 |
| **Backend Runtime** | PHP-FPM | **PHP 8.2+** |
| **Backend Framework** | Laravel 11 | Latest |
| **Frontend Runtime** | Node.js / NPM | **Node.js 20 LTS** |
| **Frontend Framework**| React 18 + Vite (SPA) | Vanilla CSS / Tailwind Tokens |
| **Database** | MySQL (with Spatial support) | **MySQL 8.0+** (Required for SRID 4326 GIS) |
| **Cache & Queues** | Redis | **Redis 7.x** |
| **Web Server** | Nginx | **1.24+** (Reverse proxy + SPA static host) |
| **Process Manager** | Supervisor | For background queues and async jobs |

### Required PHP Extensions:
`php8.2-fpm`, `php8.2-mysql`, `php8.2-mbstring`, `php8.2-xml`, `php8.2-bcmath`, `php8.2-curl`, `php8.2-gd`, `php8.2-zip`, `php8.2-intl`, `php8.2-redis`, `php8.2-opcache`

---

## ⚙️ 2. Environment Configuration Files

The repository provides production templates ready for customization:

### A. Backend Configuration (`backend/.env`)
Copy the production template:
```bash
cp backend/.env.production.example backend/.env
```

**Key Backend Production Variables to Set in `backend/.env`:**
```ini
APP_NAME="National Land & House Registration System"
APP_ENV=production
APP_KEY=base64:GENERATE_USING_php_artisan_key:generate
APP_DEBUG=false
APP_URL=https://your-domain.com

# Production MySQL (MySQL 8.0+ Required for Spatial / SRID 4326)
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=house_registration_prod
DB_USERNAME=land_admin
DB_PASSWORD=YOUR_STRONG_DB_PASSWORD

# Redis Cache & Queue
CACHE_STORE=redis
SESSION_DRIVER=redis
QUEUE_CONNECTION=redis
REDIS_HOST=127.0.0.1
REDIS_PASSWORD=YOUR_STRONG_REDIS_PASSWORD
REDIS_PORT=6379

# Production Storage & Uploads
FILESYSTEM_DISK=local

# CORS & Sanctum Authentication (Crucial for Frontend SPA)
CORS_ALLOWED_ORIGINS="https://your-domain.com,https://www.your-domain.com"
SANCTUM_STATEFUL_DOMAINS="your-domain.com,www.your-domain.com"
```

---

### B. Frontend Configuration (`frontend/.env`)
Copy the production template:
```bash
cp frontend/.env.production.example frontend/.env
```

**Key Frontend Production Variables in `frontend/.env`:**
```ini
# Production API endpoint (proxied through Nginx /api or dedicated subdomain)
VITE_API_BASE_URL=https://your-domain.com/api
VITE_ASSET_BASE_URL=https://your-domain.com

VITE_APP_NAME="National Land & House Registration System"
VITE_APP_CODE="NLHRS"
VITE_APP_VERSION="1.0.0"
```

---

## 🗄️ 3. Database Initialization (MySQL 8.0+)

1. Create the database with UTF-8 Multibyte character set:
```sql
CREATE DATABASE house_registration_prod CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'land_admin'@'localhost' IDENTIFIED BY 'YOUR_STRONG_DB_PASSWORD';
GRANT ALL PRIVILEGES ON house_registration_prod.* TO 'land_admin'@'localhost';
FLUSH PRIVILEGES;
```

2. Run the database migrations & seed initial jurisdiction levels, property types, and admin roles:
```bash
cd /var/www/house-registration-system/backend
php artisan migrate --force
php artisan db:seed --force
```

---

## 🌐 4. Nginx Web Server Setup

1. Copy the provided [nginx-site.conf](file:///c:/Users/User/Desktop/yanol/house-registration-system/nginx-site.conf) to `/etc/nginx/sites-available/house-registration.conf`.
2. Update the `server_name` with your actual domain name.
3. Enable the site and restart Nginx:
```bash
sudo ln -s /etc/nginx/sites-available/house-registration.conf /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

4. Install SSL via Certbot (Let's Encrypt):
```bash
sudo certbot --nginx -d your-domain.com -d www.your-domain.com
```

---

## 🔄 5. Supervisor (Background Queue Workers)

1. Copy the provided [supervisord-laravel.conf](file:///c:/Users/User/Desktop/yanol/house-registration-system/supervisord-laravel.conf) to `/etc/supervisor/conf.d/laravel-worker.conf`.
2. Reload Supervisor:
```bash
sudo supervisorctl reread
sudo supervisorctl update
sudo supervisorctl start laravel-worker:*
```

---

## ⏰ 6. Laravel Cron Task Scheduler

Edit the crontab for `www-data`:
```bash
sudo crontab -u www-data -e
```
Add the following line:
```cron
* * * * * cd /var/www/house-registration-system/backend && php artisan schedule:run >> /dev/null 2>&1
```

---

## 🚀 7. Production Build & Deployment Pipeline

You can run the included [deploy.sh](file:///c:/Users/User/Desktop/yanol/house-registration-system/deploy.sh) script directly in your CI/CD pipeline or execute the individual steps below:

```bash
# 1. Update Repository
git pull origin main

# 2. Build Frontend (React Vite SPA)
cd frontend
npm ci
npm run build
# Output is compiled to frontend/dist/

# 3. Setup Backend (Laravel)
cd ../backend
composer install --no-dev --prefer-dist --optimize-autoloader --no-interaction
php artisan migrate --force
php artisan storage:link

# 4. Production Performance Caching
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan event:cache

# 5. Restart Queue Workers
php artisan queue:restart

# 6. Ensure correct permissions
sudo chown -R www-data:www-data storage bootstrap/cache
sudo chmod -R 775 storage bootstrap/cache
```

---

## 🔍 8. Post-Deployment Verification Checklist

- [ ] **HTTP / HTTPS Status**: `curl -I https://your-domain.com` returns `200 OK`.
- [ ] **API Health**: `curl https://your-domain.com/api/v1/jurisdictions` returns valid JSON.
- [ ] **File Permissions**: `backend/storage` and `backend/bootstrap/cache` are writable by `www-data`.
- [ ] **Queue Status**: `sudo supervisorctl status` shows `laravel-worker` in `RUNNING` state.
- [ ] **Spatial Containment**: Cadastral map displays parent-child boundaries and Ray-Casting topological validation runs without errors.
