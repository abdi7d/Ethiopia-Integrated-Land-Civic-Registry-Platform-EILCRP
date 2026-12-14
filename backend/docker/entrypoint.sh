#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# E-Service – Laravel entrypoint
# Runs once before supervisord hands off control to PHP-FPM + Nginx.
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

APP_DIR=/var/www/html

# ── 1. Copy .env if not present ───────────────────────────────────────────────
if [ ! -f "${APP_DIR}/.env" ]; then
    echo "[entrypoint] No .env found – copying .env.example"
    cp "${APP_DIR}/.env.example" "${APP_DIR}/.env"
fi

# ── 2. Generate app key if empty ──────────────────────────────────────────────
if grep -q '^APP_KEY=$' "${APP_DIR}/.env"; then
    echo "[entrypoint] Generating application key…"
    php "${APP_DIR}/artisan" key:generate --force --no-interaction
fi

# ── 3. Wait for MySQL to be ready ─────────────────────────────────────────────
DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="${DB_PORT:-3306}"

echo "[entrypoint] Waiting for MySQL at ${DB_HOST}:${DB_PORT}…"
for i in $(seq 1 30); do
    if nc -z "${DB_HOST}" "${DB_PORT}" 2>/dev/null; then
        echo "[entrypoint] MySQL is ready."
        break
    fi
    echo "[entrypoint]  …attempt ${i}/30, retrying in 2 s"
    sleep 2
done

# ── 4. Run migrations ─────────────────────────────────────────────────────────
echo "[entrypoint] Running migrations and seeders…"
set +e
if [ "${RUN_FRESH:-false}" = "true" ]; then
    echo "[entrypoint] RUN_FRESH=true — dropping all tables and re-running migrations…"
    php "${APP_DIR}/artisan" migrate:fresh --force --no-interaction
else
    php "${APP_DIR}/artisan" migrate --force --no-interaction
fi
php "${APP_DIR}/artisan" db:seed --force --no-interaction
set -e

# ── 5. Cache config / routes / views for production ───────────────────────────
if [ "${APP_ENV:-production}" = "production" ]; then
    echo "[entrypoint] Caching config, routes, views, events…"
    set +e
    php "${APP_DIR}/artisan" config:cache
    php "${APP_DIR}/artisan" route:cache
    php "${APP_DIR}/artisan" view:cache
    php "${APP_DIR}/artisan" event:cache
    set -e
fi

# ── 6. Fix storage symlink ────────────────────────────────────────────────────
echo "[entrypoint] Creating storage symlink…"
php "${APP_DIR}/artisan" storage:link --force 2>/dev/null || true

# ── 7. Ensure log & cache & pid dirs exist ────────────────────────────────────
mkdir -p /var/log/php /var/log/nginx /var/log/supervisor /run/nginx
chown -R www-data:www-data "${APP_DIR}/storage" "${APP_DIR}/bootstrap/cache"

echo "[entrypoint] ✓ Boot complete – handing off to supervisord"
exec "$@"
