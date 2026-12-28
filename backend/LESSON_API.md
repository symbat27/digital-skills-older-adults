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
