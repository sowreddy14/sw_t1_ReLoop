# ♻️ ReLoop – Community Reuse and Donation Platform

A centralized community reuse and donation platform built for college hostel students to donate, sell at fixed prices, discover, and exchange everyday essentials instead of letting usable items go to waste.

**Project Type:** Full-Stack Web Application with DevOps Implementation  
**Team Name:** Doomforge (The Apollo University)  
**Team Lead:** Harikrishna Reddy Sowreddy  
**Team Members:** Bhanu Prasad C, Harikrishna Reddy Sowreddy, Vaishnavi Kalluri  
**Mentor:** Anubhav Dixit  
**Sprint:** Sprint 1 – DevOps Implementation (21 December 2026 – 3 January 2027)  
**Version:** v2.0

---

## 🏗️ System Architecture

![ReLoop Architecture](docs/images/architecture.png)

- **Nginx (`:80`)**: Single entry point routing `/` to React Frontend (`:3000`) and `/api/` & `/uploads/` to Node.js Backend (`:5000`).
- **React + Vite + Tailwind CSS (`:3000`)**: Accessible, responsive UI with Marketplace, Item Management, Student Dashboard, Private Chat, Profile, and Admin Dashboard.
- **Node.js + Express (`:5000`)**: REST API with JWT + bcrypt auth, Zod validation, Multer image uploads, Helmet/CORS security, and `/api/health`.
- **PostgreSQL (`:5432`)**: Relational database with persistent `postgres_data` volume and `SELECT ... FOR UPDATE` row-level locking for safe item reservations.

---

## 📂 Repository Structure

```text
sw_t1_ReLoop/
├── .github/
│   ├── workflows/ci.yml          # GitHub Actions CI pipeline
│   └── pull_request_template.md  # PR checklist & template
├── app/
│   ├── backend/                  # Express.js API, PostgreSQL schema, tests
│   ├── frontend/                 # React + Vite + Tailwind UI, Vitest tests
│   └── Dockerfile                # Unified multi-stage container image
├── docs/
│   ├── feedback/                 # Student testimonials & certificates
│   ├── images/architecture.png   # System architecture diagram
│   ├── decisions.md              # Technical decisions & rationale
│   ├── PRD.md                    # Approved Product Requirements Document
│   ├── PROBLEM_STATEMENT.md      # Approved Problem Statement
│   ├── runbook.md                # Operations, logs & rollback runbook
│   └── user-testing.md           # User & keyboard accessibility testing
├── nginx/
│   └── nginx.conf                # Reverse proxy configuration
├── scripts/
│   ├── healthcheck.sh            # Verifies app & PostgreSQL health (<2s)
│   └── rollback.sh               # Restores previous working release
├── tests/
│   └── structure.test.js         # CI repository & config validation tests
├── .env.example                  # Environment variable template
├── .gitignore
├── .hadolint.yaml                # Dockerfile linter configuration
├── docker-compose.yml            # Full-stack orchestration
└── README.md
```

---

## 🚀 Quick Start (Docker Compose)

1. **Create environment file:**
   ```bash
   cp .env.example .env
   ```
   Update `JWT_SECRET` and `POSTGRES_PASSWORD` in `.env`.

2. **Start all services:**
   ```bash
   docker compose up --build -d
   ```

3. **Verify health & status:**
   ```bash
   docker compose ps
   sh scripts/healthcheck.sh http://localhost:80
   ```

4. **View logs:**
   ```bash
   docker compose logs -f
   ```

5. **Rollback to previous release (preserves PostgreSQL data):**
   ```bash
   sh scripts/rollback.sh previous
   ```

---

## 🧪 Running Tests Locally

- **Backend Tests:**
  ```bash
  cd app/backend && npm install && npm test
  ```
- **Frontend Tests & Build:**
  ```bash
  cd app/frontend && npm install && npm test && npm run build
  ```
- **Repository & Config Tests:**
  ```bash
  node --test tests/*.test.js
  ```
