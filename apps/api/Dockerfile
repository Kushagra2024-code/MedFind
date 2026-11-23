# ==============================================================================
# Multi-stage Dockerfile for MediFind API (@medifind/api)
# Stage 1: Builder (install dependencies, compile TypeScript)
# Stage 2: Runner (minimal production runtime with non-root user)
# ==============================================================================

# ------------------------------------------------------------------------------
# Stage 1: Builder
# ------------------------------------------------------------------------------
FROM node:20-alpine AS builder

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

# Copy shared packages and the API app source
COPY packages ./packages
COPY apps/api ./apps/api

# Install monorepo dependencies
RUN pnpm install --frozen-lockfile || pnpm install

# Compile shared packages first, then compile the API app
RUN pnpm --filter "./packages/*" build || true
RUN pnpm --filter "@medifind/api" build || (cd apps/api && pnpm run build)

# ------------------------------------------------------------------------------
# Stage 2: Production Runner
# ------------------------------------------------------------------------------
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3001

# Create unprivileged system group and user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 -G nodejs appuser

# Copy installed production node_modules and built output from builder
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/apps/api/package.json ./package.json
COPY --from=builder /app/apps/api/dist ./dist

# Set file permissions for the non-root user
RUN chown -R appuser:nodejs /app

USER appuser

EXPOSE 3001

# Run compiled application
CMD ["node", "dist/index.js"]
