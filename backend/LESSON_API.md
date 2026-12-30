# Lesson Catalogue API

## DSOA-26

The Lesson Catalogue API retrieves published learning
modules and lessons from PostgreSQL.

## Database Migration

Apply database/lesson_catalogue.sql after init.sql
and assessment.sql.

The migration adds lesson categories without deleting
existing lessons or assessment results.

## Endpoints

- GET /api/lessons
- GET /api/lessons?difficulty=beginner
- GET /api/lessons?category=digital-safety

Category and difficulty filters can be combined.

## Authentication

Authorization: Bearer JWT

## Example Response

```json
{
  "lessons": [
    {
      "id": 1,
      "title": "Internet Essentials",
      "description": "Learn how to browse the internet safely.",
      "category": "internet-essentials",
      "difficulty": "beginner"
    }
  ]
}
```

## Empty Response

```json
{
  "lessons": []
}
```

## HTTP Status Codes

- 200: Successful request, including empty results
- 400: Invalid filter
- 401: Missing authentication
- 500: Internal server error

## Automated Testing

- Authentication
- Published lesson retrieval
- Lesson response structure
- Difficulty filtering
- Category filtering
- Invalid difficulty rejection
- Invalid category rejection
- Empty results
- Unpublished lesson exclusion
- Database error handling

Run all backend tests using npm test.
## Test Results

Date: 28 December 2026

- Total backend tests: 56
- Passed: 56
- Failed: 0
- Pass rate: 100%

## Lesson Content and Steps API (DSOA-27)

### Endpoint

GET /api/lessons/:id

Authorization: Bearer JWT

The lesson ID must be a positive integer within the PostgreSQL integer range.

### Example response (200 OK)

{
  "lesson": {
    "id": 4,
    "title": "Smartphone Basics",
    "description": "Learn basic smartphone features.",
    "category": "smartphone-basics",
    "difficulty": "beginner",
    "content": "Learn how to connect your smartphone to Wi-Fi.",
    "steps": [
      {
        "id": 1,
        "stepNumber": 1,
        "title": "Open Settings",
        "instruction": "Find and open the Settings application."
      },
      {
        "id": 2,
        "stepNumber": 2,
        "title": "Find Wi-Fi",
        "instruction": "Open the Wi-Fi settings."
      }
    ]
  }
}

This response is illustrative. Actual lesson IDs and content
are retrieved from PostgreSQL.

Learning steps are ordered by stepNumber in ascending order.
Only published lessons with available content and steps are returned.

### HTTP Status Codes

- 200: Lesson details retrieved successfully.
- 400: Invalid lesson ID.
- 401: Missing, invalid or expired JWT.
- 404: Lesson not found, unpublished or content unavailable.
- 500: Internal server error.

Errors are returned in the following format:

{
  "message": "Lesson not found"
}

### Database Migration

Apply database/lesson_steps.sql after lesson_catalogue.sql.

The lesson_steps table stores ordered instructions associated
with lessons through a foreign key.

Actual learning materials will be populated in DSOA-28.

### Automated Testing

Run:

npm test

The test suite covers authorization, lesson retrieval, step ordering,
PostgreSQL persistence, invalid IDs, unavailable content and error handling.

## Initial Learning Content (DSOA-28)

Six published lessons are available with five learning steps each.

GET /api/lessons returns lesson summaries.
GET /api/lessons/:id returns detailed content and ordered steps.

The API contract remains unchanged.
Use stepNumber for step ordering.

Seed file: database/lesson_seed.sql.
