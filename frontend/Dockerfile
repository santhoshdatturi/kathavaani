# syntax=docker/dockerfile:1
# check=skip=SecretsUsedInArgOrEnv

FROM oven/bun:1-slim AS builder

WORKDIR /app

# Install dependencies first for layer caching (skip git hook `prepare` script in container)
COPY package.json bun.lock ./
RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --frozen-lockfile --ignore-scripts

# Public compile-time frontend configuration
ARG VITE_CLERK_PUBLISHABLE_KEY=""
ARG VITE_API_BASE_URL="http://localhost:8000/v1"
ARG VITE_TEST_MODE="false"
ENV VITE_CLERK_PUBLISHABLE_KEY=${VITE_CLERK_PUBLISHABLE_KEY} \
    VITE_API_BASE_URL=${VITE_API_BASE_URL} \
    VITE_TEST_MODE=${VITE_TEST_MODE}

COPY index.html tsconfig.json tsconfig.app.json tsconfig.node.json vite.config.ts ./
COPY public ./public
COPY src ./src

RUN bun run build


FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime

COPY --chown=nginx:nginx nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder --chown=nginx:nginx /app/dist /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -q -O - http://127.0.0.1:8080/healthz >/dev/null 2>&1 || exit 1
