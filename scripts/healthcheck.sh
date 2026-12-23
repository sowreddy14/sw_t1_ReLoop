#!/usr/bin/env sh
set -eu

BASE_URL="${1:-http://localhost:80}"
HEALTH_URL="${BASE_URL}/api/health"

echo "[ReLoop Healthcheck] Checking ${HEALTH_URL} (timeout: 2s)..."
RESPONSE=$(curl --silent --show-error --fail --max-time 2 "${HEALTH_URL}")

echo "[ReLoop Healthcheck] Response: ${RESPONSE}"

if echo "${RESPONSE}" | grep -q '"status":"ok"' && echo "${RESPONSE}" | grep -q '"database":"connected"'; then
  echo "[ReLoop Healthcheck] PASS: Application and PostgreSQL are healthy."
  exit 0
else
  echo "[ReLoop Healthcheck] FAIL: Unexpected health response."
  exit 1
fi
