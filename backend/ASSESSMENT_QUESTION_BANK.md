
## Assessment Question Bank (DSOA-32)

The expanded assessment contains 15 questions across five skill categories:

- smartphone-basics
- internet-essentials
- digital-communication
- online-services
- digital-safety

Each category contains three questions.
Each question contains three answer options and one correct answer.

GET /api/assessments/questions retains the original five-question assessment.

GET /api/assessments/questions?version=2 returns the expanded question bank from PostgreSQL.

JWT authentication is required.
Correct answers are not exposed in API responses.
Existing assessment records remain compatible with version 1.

Version 2 scoring and submission will be implemented in DSOA-33.

