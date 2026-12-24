# Backend Setup

## Technologies
- Node.js
- Express.js
- PostgreSQL 16
- Docker

## Installation

Install dependencies:

```bash
npm ci
```

Copy .env.example to .env and replace the database password placeholder with a secure local password.

## Database Setup

Create the PostgreSQL container:

```bash
docker run -d --name dsoa-postgres --env-file .env -p 127.0.0.1:5436:5432 -v dsoa_pgdata:/var/lib/postgresql/data postgres:16
```

If the container already exists, use docker start dsoa-postgres.

Initialize the database:

```bash
docker cp database/init.sql dsoa-postgres:/tmp/init.sql
docker exec dsoa-postgres psql -v ON_ERROR_STOP=1 -U dsoa_user -d digital_skills -f /tmp/init.sql
```

## Run Backend

```bash
npm run dev
```

## Health Endpoints

- GET /api/health
- GET /api/health/db

## Database Tables

- users
- assessments
- lessons

The assessments table references users through a foreign key.

The .env file must never be committed to GitHub.