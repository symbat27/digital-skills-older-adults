const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');

const app = require('../src/server');
const pool = require('../src/config/db');

test('Lesson Content and Steps API', async (t) => {
    const server = app.listen(0, '127.0.0.1');

    let userId;
    const testLessonIds = [];

    async function createLesson(published, content) {
        const result = await pool.query(
            `INSERT INTO lessons
             (title, description, content,
              category, difficulty, published)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING id`,
            [
                `Lesson Details Test ${randomUUID()}`,
                'Test lesson description',
                content,
                'smartphone-basics',
                'beginner',
                published
            ]
        );

        const id = result.rows[0].id;
        testLessonIds.push(id);

        return id;
    }

    async function createStep(lessonId, number, title, instruction) {
        await pool.query(
            `INSERT INTO lesson_steps
             (lesson_id, step_number, title, instruction)
             VALUES ($1, $2, $3, $4)`,
            [lessonId, number, title, instruction]
        );
    }

    try {
        await once(server, 'listening');

        const baseUrl =
            `http://127.0.0.1:${server.address().port}`;

        const email =
            `lesson-detail-${randomUUID()}@example.com`;

        const password = 'TestPassword123!';

        const registrationResponse = await fetch(
            `${baseUrl}/api/auth/register`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    fullName: 'Lesson Details Test User',
                    email,
                    password
                })
            }
        );

        assert.equal(registrationResponse.status, 201);

        const registration =
            await registrationResponse.json();

        userId = registration.user.id;

        const loginResponse = await fetch(
            `${baseUrl}/api/auth/login`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    email,
                    password
                })
            }
        );

        assert.equal(loginResponse.status, 200);

        const login = await loginResponse.json();

        assert.ok(login.token);

        const headers = {
            Authorization: `Bearer ${login.token}`
        };

        // Create isolated test lessons.

        const publishedLessonId = await createLesson(
            true,
            'Learn how to connect your smartphone to Wi-Fi.'
        );

        const unpublishedLessonId = await createLesson(
            false,
            'Unpublished lesson content.'
        );

        const emptyStepsLessonId = await createLesson(
            true,
            'Lesson without learning steps.'
        );

        const emptyContentLessonId = await createLesson(
            true,
            '   '
        );

        // Insert steps in a deliberately incorrect order.

        await createStep(
            publishedLessonId,
            3,
            'Connect to Wi-Fi',
            'Select a network and connect.'
        );

        await createStep(
            publishedLessonId,
            1,
            'Open Settings',
            'Find and open the Settings application.'
        );

        await createStep(
            publishedLessonId,
            2,
            'Find Wi-Fi',
            'Open the Wi-Fi settings.'
        );

        await createStep(
            unpublishedLessonId,
            1,
            'Draft Step',
            'Unpublished instruction.'
        );

        await createStep(
            emptyContentLessonId,
            1,
            'Test Step',
            'Test instruction.'
        );

        await t.test(
            'Reject request without JWT',
            async () => {
                const response = await fetch(
                    `${baseUrl}/api/lessons/${publishedLessonId}`
                );

                assert.equal(response.status, 401);
            }
        );

        await t.test(
            'Reject invalid JWT',
            async () => {
                const response = await fetch(
                    `${baseUrl}/api/lessons/${publishedLessonId}`,
                    {
                        headers: {
                            Authorization: 'Bearer invalid-token'
                        }
                    }
                );

                assert.equal(response.status, 401);
            }
        );

        await t.test(
            'Return published lesson details',
            async () => {
                const response = await fetch(
                    `${baseUrl}/api/lessons/${publishedLessonId}`,
                    { headers }
                );

                assert.equal(response.status, 200);

                const data = await response.json();

                assert.equal(
                    data.lesson.id,
                    publishedLessonId
                );

                assert.equal(
                    data.lesson.category,
                    'smartphone-basics'
                );

                assert.equal(
                    data.lesson.difficulty,
                    'beginner'
                );

                assert.equal(
                    data.lesson.content,
                    'Learn how to connect your smartphone to Wi-Fi.'
                );

                assert.equal(typeof data.lesson.title, 'string');

                assert.equal(
                    data.lesson.description,
                    'Test lesson description'
                );
            }
        );

        await t.test(
            'Return learning steps in correct order',
            async () => {
                const response = await fetch(
                    `${baseUrl}/api/lessons/${publishedLessonId}`,
                    { headers }
                );

                assert.equal(response.status, 200);

                const data = await response.json();

                assert.equal(data.lesson.steps.length, 3);

                assert.deepEqual(
                    data.lesson.steps.map(
                        step => step.stepNumber
                    ),
                    [1, 2, 3]
                );

                assert.deepEqual(
                    data.lesson.steps.map(
                        step => step.title
                    ),
                    [
                        'Open Settings',
                        'Find Wi-Fi',
                        'Connect to Wi-Fi'
                    ]
                );
            }
        );

        await t.test(
            'Return lesson content and steps from PostgreSQL',
            async () => {
                const response = await fetch(
                    `${baseUrl}/api/lessons/${publishedLessonId}`,
                    { headers }
                );

                assert.equal(response.status, 200);

                const data = await response.json();

                const lessonResult = await pool.query(
                    `SELECT id, title, description,
                            content, category, difficulty
                     FROM lessons
                     WHERE id = $1`,
                    [publishedLessonId]
                );

                const stepsResult = await pool.query(
                    `SELECT id,
                            step_number AS "stepNumber",
                            title,
                            instruction
                     FROM lesson_steps
                     WHERE lesson_id = $1
                     ORDER BY step_number`,
                    [publishedLessonId]
                );

                assert.deepEqual(data.lesson, {
                    ...lessonResult.rows[0],
                    steps: stepsResult.rows
                });
            }
        );

        await t.test(
            'Reject invalid lesson IDs',
            async () => {
                for (const id of [
                    '0',
                    '-1',
                    'abc',
                    '1.5',
                    '2147483648',
                    '99999999999999999999'
                ]) {
                    const response = await fetch(
                        `${baseUrl}/api/lessons/${id}`,
                        { headers }
                    );

                    assert.equal(response.status, 400);

                    const data = await response.json();

                    assert.equal(
                        data.message,
                        'Invalid lesson ID'
                    );
                }
            }
        );

        await t.test(
            'Return 404 for nonexistent lesson',
            async () => {
                const missing = await pool.query(
                    `SELECT n AS id
                     FROM generate_series(
                         2147483647, 2147483600, -1
                     ) AS candidates(n)
                     WHERE NOT EXISTS (
                         SELECT 1 FROM lessons
                         WHERE id = n
                     )
                     LIMIT 1`
                );

                assert.equal(missing.rows.length, 1);

                const response = await fetch(
                    `${baseUrl}/api/lessons/${missing.rows[0].id}`,
                    { headers }
                );

                assert.equal(response.status, 404);

                const data = await response.json();

                assert.equal(
                    data.message,
                    'Lesson not found'
                );
            }
        );

        await t.test(
            'Prevent access to unpublished lesson',
            async () => {
                const response = await fetch(
                    `${baseUrl}/api/lessons/${unpublishedLessonId}`,
                    { headers }
                );

                assert.equal(response.status, 404);
            }
        );

        await t.test(
            'Handle lesson without learning steps',
            async () => {
                const response = await fetch(
                    `${baseUrl}/api/lessons/${emptyStepsLessonId}`,
                    { headers }
                );

                assert.equal(response.status, 404);

                const data = await response.json();

                assert.equal(
                    data.message,
                    'Lesson content is not available'
                );
            }
        );

        await t.test(
            'Handle empty lesson content',
            async () => {
                const response = await fetch(
                    `${baseUrl}/api/lessons/${emptyContentLessonId}`,
                    { headers }
                );

                assert.equal(response.status, 404);

                const data = await response.json();

                assert.equal(
                    data.message,
                    'Lesson content is not available'
                );
            }
        );

        await t.test(
            'Handle database errors',
            async (st) => {
                st.mock.method(pool, 'query', async () => {
                    throw new Error('Simulated database failure');
                });

                const response = await fetch(
                    `${baseUrl}/api/lessons/${publishedLessonId}`,
                    { headers }
                );

                assert.equal(response.status, 500);

                const data = await response.json();

                assert.equal(
                    data.message,
                    'Internal server error'
                );
            }
        );

    } finally {
        try {
            if (testLessonIds.length > 0) {
                await pool.query(
                    `DELETE FROM lessons
                     WHERE id = ANY($1::integer[])`,
                    [testLessonIds]
                );
            }

            if (userId) {
                await pool.query(
                    'DELETE FROM users WHERE id = $1',
                    [userId]
                );
            }
        } finally {
            await new Promise(
                resolve => server.close(resolve)
            );

            await pool.end();
        }
    }
});