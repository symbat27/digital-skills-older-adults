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
## JWT Authentication

Generate a secure JWT secret using:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

Set JWT_SECRET in your local .env file to the generated value.

Run authentication tests with npm test.

## Assessment and Recommendations

Apply the assessment database migration:

docker cp database/assessment.sql dsoa-postgres:/tmp/assessment.sql
docker exec dsoa-postgres psql -v ON_ERROR_STOP=1 -U dsoa_user -d digital_skills -f /tmp/assessment.sql

Endpoints:
- GET /api/assessments/questions
- POST /api/assessments

Both endpoints require JWT Bearer authentication.

Skill levels:
- Beginner: 0-1 correct answers
- Intermediate: 2-3 correct answers
- Advanced: 4-5 correct answers

Assessment results and answers are stored in PostgreSQL.
Recommendations include published lessons matching the skill level.

Run all automated tests:
npm test

## Lesson Content Database Migration (DSOA-27)

Apply the database migration after assessment.sql
and lesson_catalogue.sql.

docker cp database/lesson_steps.sql dsoa-postgres:/tmp/lesson_steps.sql

docker exec dsoa-postgres psql -v ON_ERROR_STOP=1 -U dsoa_user -d digital_skills -f /tmp/lesson_steps.sql

The migration creates the lesson_steps table without removing
existing lesson or assessment data.

Run all Backend tests:

npm test

The test runner executes test files sequentially because
integration tests use a shared PostgreSQL database.

## Lesson Seed Data (DSOA-28)

After applying lesson_steps.sql, run:

docker cp database/lesson_seed.sql dsoa-postgres:/tmp/lesson_seed.sql

docker exec dsoa-postgres psql -v ON_ERROR_STOP=1 -U dsoa_user -d digital_skills -f /tmp/lesson_seed.sql

The seed provides six lessons and thirty ordered learning steps.
Existing lesson IDs are preserved.

## Assessment Question Bank Migration (DSOA-32)

After applying assessment.sql, execute:

docker cp database/assessment_question_bank.sql dsoa-postgres:/tmp/assessment_question_bank.sql

docker exec dsoa-postgres psql -v ON_ERROR_STOP=1 -U dsoa_user -d digital_skills -f /tmp/assessment_question_bank.sql

The migration preserves existing assessment records and can be executed repeatedly without creating duplicate seed data.

