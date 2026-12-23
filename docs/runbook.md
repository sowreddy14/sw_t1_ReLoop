# ReLoop – Operations Runbook (`runbook.md`)

## 1. Prerequisites
- Docker & Docker Compose
- `.env` file copied from `.env.example` with secure `JWT_SECRET` and `POSTGRES_PASSWORD`.

## 2. Starting the Application
```bash
cp .env.example .env
docker compose up --build -d
```
Verify all services are healthy:
```bash
docker compose ps
sh scripts/healthcheck.sh http://localhost:80
```

## 3. Checking Logs & Troubleshooting
View live logs for all services:
```bash
docker compose logs -f
```
View logs for a specific service:
```bash
docker compose logs -f backend
docker compose logs -f postgres
docker compose logs -f nginx
```
> **Security Note:** Never log `JWT_SECRET`, `DATABASE_URL`, or user passwords.

## 4. Health Check Verification
The backend exposes `GET /api/health`, which executes `SELECT 1` against PostgreSQL and responds within 2 seconds:
```bash
curl -s http://localhost:80/api/health
```
Expected output:
```json
{"status":"ok","service":"reloop-backend","database":"connected","uptime":12,"timestamp":"..."}
```

## 5. Tagging a Known-Good Release (Before Deploying Updates)
Before building a new version, tag the current working images as `previous`:
```bash
docker tag reloop-backend:latest reloop-backend:previous
docker tag reloop-frontend:latest reloop-frontend:previous
```

## 6. Rollback Procedure (< 10 Minutes)
If a new deployment fails health checks or introduces regressions:
```bash
sh scripts/rollback.sh previous
```
This script:
1. Verifies `reloop-backend:previous` and `reloop-frontend:previous` exist.
2. Restarts `backend`, `frontend`, and `nginx` with `IMAGE_TAG=previous` using `--no-deps` so `postgres` and its `postgres_data` volume are untouched.
3. Runs `scripts/healthcheck.sh` to confirm recovery.
