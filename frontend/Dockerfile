FROM node:24-alpine AS deps
WORKDIR /app/frontend
RUN npm install -g npm@11
COPY frontend/package.json frontend/package-lock.json ./
COPY frontend/scripts/ ./scripts/
RUN npm ci

FROM node:24-alpine AS builder
WORKDIR /app/frontend
COPY --from=deps /app/frontend/node_modules ./node_modules
COPY frontend/ .
COPY messages/ ../messages/
# Re-run postinstall to ensure all ORT WASM + .mjs loaders are present in public/vad/
# (deps stage generates them but COPY frontend/ . above overwrites public/vad from source)
RUN node scripts/copy-vad-models.js
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

COPY --from=builder /app/frontend/public ./frontend/public
COPY --from=builder --chown=nextjs:nodejs /app/frontend/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/frontend/.next/static ./frontend/.next/static

USER nextjs

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV MASCOT_DIR=/app/assets/MP4
CMD ["node", "frontend/server.js"]
