# ==============================================================================
# Multi-stage Dockerfile for MediFind Background Worker (@medifind/worker)
# Stage 1: Builder (install dependencies, compile TypeScript)
# Stage 2: Runner (minimal production runtime with non-root user)
# ==============================================================================

# ------------------------------------------------------------------------------
# Stage 1: Builder
# ------------------------------------------------------------------------------
FROM node:22-alpine AS builder

# Install build dependencies for native Node addons if required
RUN apk add --no-cache libc6-compat python3 make g++

# Enable Corepack and pnpm
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@9.15.9 --activate

WORKDIR /app

# Copy monorepo configuration manifests
COPY pnpm-workspace.yaml package.json ./
COPY tsconfig.base.json tsconfig.json ./
COPY pnpm-lock.yaml* ./

# Copy shared packages and the worker app source
COPY packages ./packages
COPY apps/worker ./apps/worker

# Install monorepo dependencies
RUN pnpm install --frozen-lockfile || pnpm install

# Generate Prisma client, compile shared packages, then compile the worker app
RUN pnpm --filter @medifind/db prisma:generate && \
    pnpm --filter "./packages/*" build && \
    pnpm --filter "@medifind/worker" build

# ------------------------------------------------------------------------------
# Stage 2: Production Runner
# ------------------------------------------------------------------------------
FROM node:22-alpine AS runner

RUN apk add --no-cache openssl

WORKDIR /app

ENV NODE_ENV=production

# Create unprivileged system group and user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 -G nodejs appuser

# Copy workspace manifests, pnpm store symlinks, built packages, and worker build
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/pnpm-workspace.yaml ./pnpm-workspace.yaml
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/apps/worker/package.json ./apps/worker/package.json
COPY --from=builder /app/apps/worker/node_modules ./apps/worker/node_modules
COPY --from=builder /app/apps/worker/dist ./apps/worker/dist

# Set file permissions for the non-root user
RUN chown -R appuser:nodejs /app

USER appuser

# Run compiled worker process
CMD ["node", "apps/worker/dist/index.js"]
