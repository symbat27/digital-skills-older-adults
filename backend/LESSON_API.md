# Lesson Catalogue API

## DSOA-26

The Lesson Catalogue API allows authenticated users to retrieve published lessons and filter them by difficulty level.

## Endpoints

- GET /api/lessons
- GET /api/lessons?difficulty=beginner
- GET /api/lessons?difficulty=intermediate
- GET /api/lessons?difficulty=advanced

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
      "difficulty": "beginner"
    }
  ]
}
```

## HTTP Status Codes

- 200: Successful request
- 400: Invalid difficulty level
- 401: Missing authentication
- 500: Internal server error

## Automated Testing

- Unauthorized request rejection
- Published lesson retrieval
- Lesson response structure
- Difficulty filtering
- Invalid difficulty validation
- Unpublished lesson exclusion

## Test Results

Date: 28 December 2026

- Total backend tests: 52
- Passed: 52
- Failed: 0
- Pass rate: 100%

Existing authentication and assessment functionality passed regression testing.
