# ==============================================================================
# Stage 1: Base Alpine image with Node.js LTS and system utilities
# ==============================================================================
FROM node:22-alpine AS base

RUN apk add --no-cache openssl libc6-compat dumb-init
WORKDIR /app

# ==============================================================================
# Stage 2: Install dependencies for monorepo workspaces (apps/api & packages/shared)
# ==============================================================================
FROM base AS dependencies

# Copy monorepo manifests
COPY package.json package-lock.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/package.json ./apps/api/

# Install exact dependencies
RUN npm ci --workspace=@smartstudy/api --workspace=@smartstudy/shared --include-workspace-root

# ==============================================================================
# Stage 3: Build shared packages, Prisma client, and NestJS API
# ==============================================================================
FROM base AS builder

COPY --from=dependencies /app/node_modules ./node_modules
COPY package.json package-lock.json ./

# 1. Build @smartstudy/shared
COPY packages/shared/ ./packages/shared/
RUN npm run build -w @smartstudy/shared

# 2. Generate Prisma Client
COPY apps/api/prisma/ ./apps/api/prisma/
RUN npx prisma generate --schema=apps/api/prisma/schema.prisma

# 3. Build @smartstudy/api
COPY apps/api/ ./apps/api/
RUN npm run build -w @smartstudy/api

# 4. Prune dev dependencies for lean production artifact
RUN npm prune --omit=dev --workspace=@smartstudy/api --workspace=@smartstudy/shared

# ==============================================================================
# Stage 4: Production Runner
# ==============================================================================
FROM base AS runner

ENV NODE_ENV=production
ENV PORT=3000

# Create unprivileged system user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nodejs

# Copy pruned dependencies and built artifacts
COPY --from=builder --chown=nodejs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nodejs:nodejs /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=builder --chown=nodejs:nodejs /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder --chown=nodejs:nodejs /app/apps/api/package.json ./apps/api/package.json
COPY --from=builder --chown=nodejs:nodejs /app/apps/api/prisma ./apps/api/prisma
COPY --from=builder --chown=nodejs:nodejs /app/apps/api/dist ./apps/api/dist
COPY --from=builder --chown=nodejs:nodejs /app/package.json ./package.json

USER nodejs

EXPOSE 3000

# Health check probe using Terminus liveness endpoint
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://localhost:3000/health/live || exit 1

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "apps/api/dist/main.js"]
