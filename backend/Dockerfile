# ─────────────────────────────────────────────────────────────────────────────
# Stage 1 – Composer dependencies
# ─────────────────────────────────────────────────────────────────────────────
FROM composer:2.8 AS composer-deps

WORKDIR /app

COPY composer.json composer.lock ./
RUN composer install \
        --no-dev \
        --no-scripts \
        --no-autoloader \
        --prefer-dist \
        --ignore-platform-reqs

COPY . .
RUN composer dump-autoload --no-dev --optimize

# ─────────────────────────────────────────────────────────────────────────────
# Stage 2 – Final image (PHP-FPM + Nginx in one container)
# Uses Debian (not Alpine) for fast apt-get binary installs — no source compile.
# ─────────────────────────────────────────────────────────────────────────────
FROM php:8.4.27-fpm AS production

LABEL maintainer="E-Service Team"

# ── System packages (minimal — no heavy ICU/intl) ────────────────────────────
RUN apt-get update && apt-get install -y --no-install-recommends \
        nginx \
        supervisor \
        curl \
        netcat-openbsd \
        libpng-dev \
        libjpeg-dev \
        libfreetype6-dev \
        libzip-dev \
        libonig-dev \
    && rm -rf /var/lib/apt/lists/*

# ── PHP extensions ───────────────────────────────────────────────────────────
RUN docker-php-ext-configure gd \
        --with-freetype \
        --with-jpeg \
    && docker-php-ext-install -j$(nproc) \
        pdo \
        pdo_mysql \
        mbstring \
        pcntl \
        bcmath \
        gd \
        zip \
        opcache \
    && pecl install redis \
    && docker-php-ext-enable redis


# ── PHP configuration ────────────────────────────────────────────────────────
COPY docker/php/php.ini       /usr/local/etc/php/conf.d/app.ini
COPY docker/php/opcache.ini   /usr/local/etc/php/conf.d/opcache.ini

# ── Nginx configuration ──────────────────────────────────────────────────────
COPY docker/nginx/nginx.conf  /etc/nginx/nginx.conf

# ── Supervisor configuration ─────────────────────────────────────────────────
COPY docker/supervisor/supervisord.conf /etc/supervisor/conf.d/supervisord.conf

# ── Application files ────────────────────────────────────────────────────────
WORKDIR /var/www/html

COPY --from=composer-deps /app .

# Storage & bootstrap cache must be writable
RUN mkdir -p storage/logs storage/framework/{cache,sessions,views} bootstrap/cache \
    && chmod -R 775 storage bootstrap/cache \
    && chown -R www-data:www-data /var/www/html

# ── Entrypoint ───────────────────────────────────────────────────────────────
COPY docker/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

EXPOSE 80

ENTRYPOINT ["/entrypoint.sh"]
CMD ["/usr/bin/supervisord", "-c", "/etc/supervisor/conf.d/supervisord.conf"]
