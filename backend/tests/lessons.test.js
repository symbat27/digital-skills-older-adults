const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');

const app = require('../src/server');
const pool = require('../src/config/db');

test('Lesson Catalogue API', async (t) => {
    const server = app.listen(0, '127.0.0.1');

    let userId;
    let unpublishedLessonId;

    try {
        await once(server, 'listening');

        const baseUrl =
            `http://127.0.0.1:${server.address().port}`;

        const email =
            `lesson-test-${randomUUID()}@example.com`;

        const password = 'TestPassword123!';

        const registrationResponse = await fetch(
            `${baseUrl}/api/auth/register`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    fullName: 'Lesson Test User',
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

        const unpublished = await pool.query(
            `INSERT INTO lessons
             (title, description, content, category,
              difficulty, published)
             VALUES ($1, $2, $3, $4, $5, FALSE)
             RETURNING id`,
            [
                `Unpublished Test ${randomUUID()}`,
                'Test description',
                'Test content',
                'smartphone-basics',
                'beginner'
            ]
        );

        unpublishedLessonId = unpublished.rows[0].id;

        await t.test('Reject unauthorized request', async () => {
            const response = await fetch(
                `${baseUrl}/api/lessons`
            );

            assert.equal(response.status, 401);
        });

        await t.test('Return published lessons', async () => {
            const response = await fetch(
                `${baseUrl}/api/lessons`,
                { headers }
            );

            assert.equal(response.status, 200);

            const data = await response.json();

            assert.ok(Array.isArray(data.lessons));
            assert.ok(data.lessons.length > 0);

            const expected = await pool.query(
                `SELECT id, title, description,
                        category, difficulty
                 FROM lessons
                 WHERE published = TRUE
                 ORDER BY id`
            );

            assert.deepEqual(data.lessons, expected.rows);
        });

        await t.test('Return correct lesson structure', async () => {
            const response = await fetch(
                `${baseUrl}/api/lessons`,
                { headers }
            );

            assert.equal(response.status, 200);

            const data = await response.json();

            for (const lesson of data.lessons) {
                assert.equal(typeof lesson.id, 'number');
                assert.equal(typeof lesson.title, 'string');
                assert.equal(typeof lesson.category, 'string');
                assert.ok(lesson.category.length > 0);

                assert.ok(
                    Object.hasOwn(lesson, 'description')
                );

                assert.ok(
                    ['beginner', 'intermediate', 'advanced']
                        .includes(lesson.difficulty)
                );
            }
        });

        await t.test('Filter lessons by difficulty', async () => {
            for (const difficulty of [
                'beginner',
                'intermediate',
                'advanced'
            ]) {
                const response = await fetch(
                    `${baseUrl}/api/lessons?difficulty=${difficulty}`,
                    { headers }
                );

                assert.equal(response.status, 200);

                const data = await response.json();

                const expected = await pool.query(
                    `SELECT id, title, description,
                            category, difficulty
                     FROM lessons
                     WHERE published = TRUE
                     AND difficulty = $1
                     ORDER BY id`,
                    [difficulty]
                );

                assert.deepEqual(data.lessons, expected.rows);
            }
        });

        await t.test('Filter lessons by category', async () => {
            const category = 'digital-safety';

            const response = await fetch(
                `${baseUrl}/api/lessons?category=${category}`,
                { headers }
            );

            assert.equal(response.status, 200);

            const data = await response.json();

            const expected = await pool.query(
                `SELECT id, title, description,
                        category, difficulty
                 FROM lessons
                 WHERE published = TRUE
                 AND category = $1
                 ORDER BY id`,
                [category]
            );

            assert.ok(data.lessons.length > 0);
            assert.deepEqual(data.lessons, expected.rows);
        });

        await t.test('Reject invalid difficulty', async () => {
            const response = await fetch(
                `${baseUrl}/api/lessons?difficulty=invalid`,
                { headers }
            );

            assert.equal(response.status, 400);
        });

        await t.test('Reject invalid category', async () => {
            const response = await fetch(
                `${baseUrl}/api/lessons?category=invalid%20category`,
                { headers }
            );

            assert.equal(response.status, 400);
        });

        await t.test('Return empty lesson list', async () => {
            const category = `missing-${randomUUID()}`;

            const response = await fetch(
                `${baseUrl}/api/lessons?category=${category}`,
                { headers }
            );

            assert.equal(response.status, 200);

            const data = await response.json();

            assert.deepEqual(data, {
                lessons: []
            });
        });

        await t.test('Exclude unpublished lessons', async () => {
            const response = await fetch(
                `${baseUrl}/api/lessons`,
                { headers }
            );

            assert.equal(response.status, 200);

            const data = await response.json();

            assert.equal(
                data.lessons.some(
                    lesson => lesson.id === unpublishedLessonId
                ),
                false
            );
        });

        await t.test('Handle database errors', async (st) => {
            st.mock.method(pool, 'query', async () => {
                throw new Error('Simulated database failure');
            });

            const response = await fetch(
                `${baseUrl}/api/lessons`,
                { headers }
            );

            assert.equal(response.status, 500);

            const data = await response.json();

            assert.equal(
                data.message,
                'Internal server error'
            );
        });

    } finally {
        try {
            if (unpublishedLessonId) {
                await pool.query(
                    'DELETE FROM lessons WHERE id = $1',
                    [unpublishedLessonId]
                );
            }

            if (userId) {
                await pool.query(
                    'DELETE FROM users WHERE id = $1',
                    [userId]
                );
            }
        } finally {
            await new Promise(resolve => server.close(resolve));
            await pool.end();
        }
    }
});