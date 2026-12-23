# syntax=docker/dockerfile:1
FROM node:22-alpine AS frontend-builder
WORKDIR /build/frontend
COPY frontend/package*.json ./
RUN npm ci || npm install
COPY frontend/ ./
RUN npm run build

FROM node:22-alpine AS backend-runner
WORKDIR /app
ENV NODE_ENV=production
COPY backend/package*.json ./
RUN npm ci --omit=dev || npm install --omit=dev
COPY backend/ ./
COPY --from=frontend-builder /build/frontend/dist ./public

RUN addgroup -S reloop && adduser -S reloop -G reloop \
    && mkdir -p /app/uploads && chown -R reloop:reloop /app

USER reloop
EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:5000/api/health || exit 1

CMD ["node", "src/server.js"]
