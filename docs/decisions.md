# ReLoop – Technical Decisions (`decisions.md`)

## 1. PostgreSQL with Row-Level Locking (`SELECT ... FOR UPDATE`)
- **Decision:** Use PostgreSQL as the primary relational database and wrap request acceptance in a database transaction with `FOR UPDATE OF i`.
- **Why:** Prevents race conditions where two students' requests for the same item could be accepted concurrently. Competing `PENDING` requests are atomically marked `REJECTED` in the same transaction.

## 2. Nginx Reverse Proxy as Single Entry Point
- **Decision:** Place Nginx on port `80` in front of both the React frontend (`:3000`) and Node.js backend (`:5000`).
- **Why:** Eliminates cross-origin complexity in production, exposes a single port to users, and cleanly separates `/api/` and `/uploads/` traffic from static frontend routes.

## 3. Multi-Service Docker Compose + Persistent Volumes
- **Decision:** Run `postgres`, `backend`, `frontend`, and `nginx` as separate services in `docker-compose.yml` with `postgres_data` and `backend_uploads` named volumes.
- **Why:** Enables one-command startup (`docker compose up --build`), independent service health checks, and guarantees PostgreSQL data survives container restarts and application rollbacks.

## 4. JWT + bcrypt Authentication & RBAC
- **Decision:** Stateless JWT tokens with `bcrypt` password hashing and `STUDENT` / `ADMIN` roles.
- **Why:** Simple, secure, and scales cleanly behind Nginx without requiring a separate session store.

## 5. Native `node:test` + Supertest (Backend) & Vitest + RTL (Frontend)
- **Decision:** Use Node.js 22's built-in test runner with Supertest for API tests, and Vitest with React Testing Library for UI tests.
- **Why:** Minimal dependencies, fast execution in GitHub Actions CI, and zero configuration overhead.
