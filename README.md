# ReLoop – Community Reuse and Donation Platform

A centralized platform that helps college hostel students list, discover, and claim reusable items, reducing unnecessary spending and preventing usable resources from going to waste.

**Team:** Doomforge  
**Institution:** The Apollo University  
**Sprint:** 1 – DevOps  
**Project Duration:** 21 December 2026 – 3 January 2027  
**Team Lead:** Harikrishna Reddy Sowreddy

---

## Overview

Every semester, college hostel students leave behind usable textbooks, stationery, clothes, and room essentials when moving out. At the same time, new students often spend extra money purchasing these items because finding second-hand alternatives is difficult.

Existing WhatsApp groups are not always effective for item sharing. Messages get lost, multiple students may claim the same item, and pickup information can be difficult to manage.

**ReLoop** aims to solve this problem by providing a common platform where hostel students can list, discover, and claim reusable items.

This project uses an existing two-page application as its starting point. The current sprint focuses on improving application deployment, reliability, monitoring, and maintenance through DevOps practices.

---

## Problem Statement

College hostel students lack a simple and organized way to exchange reusable items when moving in or out of hostels.

This results in:

- Usable items being left behind or wasted.
- New students spending more money on items they could reuse.
- Important item listings getting lost in WhatsApp conversations.
- Duplicate claims and difficulty tracking item availability.
- Challenges in coordinating item handovers.

ReLoop provides a centralized approach to make reuse easier within the college hostel community.

---

## Objectives

- Provide a common platform for listing and discovering reusable items.
- Make existing item-listing and claiming functionality easier to access.
- Improve application deployment using Docker.
- Manage application services using Docker Compose.
- Configure Nginx for reverse proxy and request routing.
- Automate build and testing checks using GitHub Actions.
- Add application health checks and service logging.
- Maintain PostgreSQL data using persistent storage.
- Establish a documented and tested rollback process.

---

## Target Users

| User | Requirement |
|---|---|
| Hostel students moving out | List reusable items they no longer need. |
| New hostel students | Discover affordable second-hand essentials. |
| Hostel community members | Find and claim available reusable items. |
| Application maintainers | Deploy, monitor, troubleshoot, and maintain the application. |

---

## Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend user interface |
| Node.js | Backend runtime |
| Express.js | Backend API framework |
| PostgreSQL | Database |
| Docker | Application containerization |
| Docker Compose | Multi-service management |
| Nginx | Reverse proxy and request routing |
| GitHub Actions | Continuous Integration |
| Docker Health Checks | Service health verification |

---

## System Architecture

```text
                    User Browser
                         |
                         v
                    Nginx :80
                   Reverse Proxy
                         |
                +--------+--------+
                |                 |
                v                 v
          React Frontend     Node.js API
             :3000              :5000
                                  |
                                  v
                              PostgreSQL
                                :5432
                                  |
                                  v
                           Persistent Volume

                  GitHub Repository
                         |
                         v
                   GitHub Actions
                         |
                  Build and Test
                         |
                         v
                    CI Results

             Health Checks and Logs
                 Monitor Services
```

### Request Flow

- **Frontend requests:** Browser → Nginx → React frontend.
- **API requests:** Browser → Nginx → Node.js backend.
- **Database operations:** Node.js backend → PostgreSQL.
- **Data persistence:** PostgreSQL → Docker persistent volume.

*The ports shown are proposed configuration values and should be aligned with the actual repository configuration.*

---

## Project Structure

The following is an illustrative structure. It should be adjusted to match the existing repository.

```text
ReLoop/
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── Dockerfile
│
├── backend/
│   ├── src/
│   ├── package.json
│   └── Dockerfile
│
├── nginx/
│   ├── nginx.conf
│   └── Dockerfile
│
├── .github/
│   └── workflows/
│       └── ci.yml
│
├── docker-compose.yml
├── .dockerignore
├── .env.example
└── README.md
```

---

## Getting Started

### Prerequisites

Install the following tools before running the application:

- Git
- Docker
- Docker Compose
- Node.js and npm (if running services locally without Docker)

### 1. Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd ReLoop
```

### 2. Configure Environment Variables

Create a `.env` file using the example configuration:

```bash
cp .env.example .env
```

Update the values according to the application configuration.

Example:

```env
NODE_ENV=development
PORT=5000

DB_HOST=postgres
DB_PORT=5432
DB_NAME=reloop
DB_USER=reloop_user
DB_PASSWORD=change_this_password
```

**Important:** Do not commit the actual `.env` file or database credentials to GitHub. Keep `.env.example` free of real secrets.

### 3. Build and Start the Application

Run the following command from the project root:

```bash
docker compose up --build
```

This command builds the configured images and starts the application services.

### 4. Check Running Containers

```bash
docker compose ps
```

### 5. View Application Logs

```bash
docker compose logs -f
```

### 6. Stop the Application

```bash
docker compose down
```

To preserve database data, do not remove the PostgreSQL volume when stopping the application.

---

## DevOps Implementation

The DevOps sprint focuses on the following areas:

### 1. Docker Containerization

- Create Dockerfiles for the required application services.
- Build consistent application images.
- Configure environment variables.
- Avoid storing secrets inside Docker images.

### 2. Docker Compose

- Manage the frontend, backend, database, and Nginx services.
- Configure internal service networking.
- Set up service dependencies and health checks.
- Maintain PostgreSQL data using persistent volumes.

### 3. Nginx Reverse Proxy

- Receive incoming browser requests.
- Serve or route frontend requests to React.
- Forward `/api/` requests to the Node.js backend.
- Maintain access and error logs.

### 4. GitHub Actions CI

Automate the configured verification process whenever code is pushed or a pull request is created.

Expected pipeline stages:

1. Check out the repository.
2. Set up the required Node.js environment.
3. Install dependencies.
4. Run available tests.
5. Build the frontend.
6. Verify the backend.
7. Build the required Docker images.
8. Report the CI result.

### 5. Health Checks and Logging

- Provide an application health endpoint.
- Configure Docker health checks.
- Check service availability.
- Access application and container logs.
- Avoid exposing credentials or sensitive information in logs.

### 6. Database Persistence and Recovery

- Use a persistent PostgreSQL volume.
- Verify that data remains available after normal container restarts.
- Document database backup and restoration procedures.
- Maintain a previous working application version for rollback.

### 7. Rollback Strategy

If a deployment fails:

1. Identify the failed application version.
2. Select the previous working image or release.
3. Restore the previous application version.
4. Verify application health.
5. Confirm database connectivity.
6. Check that existing application data is preserved.
7. Record the rollback result.

**Target:** Complete the planned rollback demonstration within 10 minutes.

---

## Success Criteria

| Objective | Target |
|---|---|
| Application startup | Within 5 minutes |
| CI verification | 100% of required checks pass before main-branch integration |
| Health endpoint response | Within 2 seconds |
| Rollback demonstration | Within 10 minutes |
| Database persistence | Data retained after normal container restarts |

These are project targets that will be verified during implementation and testing.

---

## Project Scope

### Included

- Existing two-page ReLoop application.
- Docker and Docker Compose configuration.
- PostgreSQL persistent storage.
- Nginx reverse proxy.
- GitHub Actions CI workflow.
- Health checks and logging.
- Rollback procedure.
- Deployment and maintenance documentation.

### Not Included in This Sprint

- New registration system.
- Advanced authentication.
- Image upload functionality.
- Payment gateway.
- Separate mobile application.
- Recommendation system.
- Major UI redesign.
- Large-scale cloud infrastructure.

---

## Team Doomforge

| Team Member | Responsibility |
|---|---|
| Harikrishna Reddy Sowreddy | Team Lead |
| Bhanu Prasad C | Development and DevOps contribution |
| Vaishnavi Kalluri | Development and DevOps contribution |

---

## Sprint Timeline

**Duration:** 14 Days – 21 December 2026 to 3 January 2027

| Period | Focus |
|---|---|
| Days 1–2 | Repository inspection and environment setup |
| Days 3–4 | Docker and Docker Compose |
| Days 5–6 | Nginx reverse proxy |
| Days 7–8 | GitHub Actions CI |
| Days 9–10 | Health checks and logging |
| Days 11–12 | Rollback, persistence and documentation |
| Days 13–14 | Final testing and demonstration |

---

## Future Improvements

Potential improvements beyond the current sprint include:

- Improved item availability management.
- Better item handover coordination.
- Additional application monitoring.
- Automated deployment to a suitable hosting platform.
- Improved user experience based on student feedback.

These improvements are not commitments for the current sprint.

---

## Contributing

Contributions should follow the project's Git workflow:

1. Create a separate branch for your work.
2. Make focused changes.
3. Test your changes locally.
4. Commit your work with a meaningful message.
5. Push the branch to GitHub.
6. Open a pull request for review.
7. Merge only after the required checks pass and the changes are approved.

---

## License

A license has not yet been specified for this repository. Usage and redistribution terms should be added after the team selects an appropriate license.

---

## Acknowledgement

Developed by **Team Doomforge** at **The Apollo University** as part of the DevOps sprint.

**ReLoop – Making Reuse Easier, One Hostel Community at a Time.**
