#!/usr/bin/env sh
set -eu

TARGET_TAG="${1:-previous}"
echo "[ReLoop Rollback] Rolling back application images to tag: ${TARGET_TAG}"

# Verify previous images exist locally before stopping services
if ! docker image inspect "reloop-backend:${TARGET_TAG}" >/dev/null 2>&1; then
  echo "[ReLoop Rollback] ERROR: Image reloop-backend:${TARGET_TAG} not found."
  exit 1
fi

if ! docker image inspect "reloop-frontend:${TARGET_TAG}" >/dev/null 2>&1; then
  echo "[ReLoop Rollback] ERROR: Image reloop-frontend:${TARGET_TAG} not found."
  exit 1
fi

echo "[ReLoop Rollback] Restarting frontend, backend, and nginx with IMAGE_TAG=${TARGET_TAG} (PostgreSQL volume preserved)..."
IMAGE_TAG="${TARGET_TAG}" docker compose up -d --no-deps backend frontend nginx

echo "[ReLoop Rollback] Waiting for services to become healthy..."
sleep 5
sh "$(dirname "$0")/healthcheck.sh" "http://localhost:${APP_PORT:-80}"

echo "[ReLoop Rollback] Rollback to ${TARGET_TAG} completed successfully."
