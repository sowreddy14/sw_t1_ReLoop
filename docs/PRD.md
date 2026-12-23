# ReLoop – Community Reuse and Donation Platform
## Product Requirements Document (PRD) — v2.0

- **Team Name:** Doomforge
- **Institution:** The Apollo University
- **Team Lead:** Harikrishna Reddy Sowreddy
- **Team Members:** Bhanu Prasad C, Harikrishna Reddy Sowreddy, Vaishnavi Kalluri
- **Mentor:** Anubhav Dixit
- **Sprint:** Sprint 1 – DevOps Implementation (21 December 2026 – 3 January 2027)
- **Status:** Approved
- **Date:** 23 December 2026

## 1. Product Overview
ReLoop is a centralized community reuse and donation platform designed to help college hostel students exchange reusable items such as textbooks, stationery, clothes, and room essentials via free donations (`DONATE`) or fixed-price sales (`SELL`).

## 2. Core Functional Requirements
- **F1 – Authentication & Authorization:** Student registration, login/logout, bcrypt hashing, JWT auth, `STUDENT` and `ADMIN` RBAC.
- **F2 – Student Profile:** View and update name/email; view own listings, requests, and exchanges.
- **F3 – Marketplace & Discovery:** Browse available listings, keyword search, category & listing-type filters.
- **F4 – Item Management:** Create, edit, delete listings with image uploads (`Multer`), `DONATE`/`SELL` validation, pickup location.
- **F5 – Student Dashboard:** My Listings, Incoming Requests, My Requests, My Exchanges.
- **F6 – Request Management & Reservation:** Prevent duplicate pending requests; atomic PostgreSQL transaction + `FOR UPDATE` row locking on acceptance; auto-reject competing pending requests.
- **F7 – Private Chat:** Created automatically on request acceptance; restricted to exchange participants.
- **F8 – Exchange Completion:** Owner marks handed over; requester confirms receipt -> `COMPLETED`.
- **F9 – Admin Dashboard:** View users, inspect listings, remove invalid/inappropriate listings.

## 3. DevOps Functional Requirements
- **F10 – Docker Containerization:** Frontend, backend, and unified Dockerfiles with `.dockerignore`.
- **F11 – Docker Compose:** React frontend (`:3000`), Node.js backend (`:5000`), PostgreSQL (`:5432`) with persistent volume, Nginx (`:80`).
- **F12 – Nginx Reverse Proxy:** Routes `/` to frontend and `/api/` + `/uploads/` to backend.
- **F13 – GitHub Actions CI Pipeline:** Lint Dockerfiles, install deps, run tests, build frontend, build Docker images.
- **F14 – Health Checks:** `GET /api/health` verifying DB connectivity within 2 seconds.
- **F15 – Logging & Monitoring:** Docker logs without exposing sensitive credentials.
- **F16 – Rollback & Recovery:** `scripts/rollback.sh` restores previous image within 10 minutes while preserving PostgreSQL data.
