# ─────────────────────────────────────────────────────────────────────────────
# Stage 1 – Build React/Vite app
# ─────────────────────────────────────────────────────────────────────────────
FROM node:22-alpine AS builder

WORKDIR /app

# Build-time env – the SPA talks to the backend via relative /api path.
# The frontend nginx container proxies /api → backend:80.
ARG VITE_API_BASE_URL=/api
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

# Install dependencies first (layer cache)
COPY package.json package-lock.json ./
RUN npm ci

# Copy source and build (skip tsc -b; type checking is done in CI, not in Docker)
COPY . .
RUN npx vite build

# ─────────────────────────────────────────────────────────────────────────────
# Stage 2 – Serve static assets via Nginx
# ─────────────────────────────────────────────────────────────────────────────
FROM nginx:1.27-alpine AS production

LABEL maintainer="House Registration Team"

# Remove default nginx static assets
RUN rm -rf /usr/share/nginx/html/*

# Copy built assets from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Nginx config as template — BACKEND_HOST is substituted at container startup.
# Default to "backend" for local docker-compose; Dokploy sets the real appName.
ENV BACKEND_HOST=backend
COPY docker/nginx.conf /etc/nginx/templates/default.conf.template

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
    CMD wget -qO- http://127.0.0.1/health || exit 1
