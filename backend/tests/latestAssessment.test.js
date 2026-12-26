const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const jwt = require('jsonwebtoken');

const serverModule = require('../src/server');
const app = serverModule.app || serverModule;
const pool = require('../src/config/db');

test('Latest Assessment API', async (t) => {
    const server = app.listen(0, '127.0.0.1');

    const emails = [
        `latest-a-${randomUUID()}@example.com`,
        `latest-b-${randomUUID()}@example.com`
    ];

    t.after(async () => {
        try {
            await pool.query(
                'DELETE FROM users WHERE email = ANY($1::text[])',
                [emails]
            );
        } finally {
            try {
                await new Promise((resolve) => server.close(resolve));
            } finally {
                await pool.end();
            }
        }
    });

    if (!server.listening) {
        await new Promise((resolve, reject) => {
            server.once('listening', resolve);
            server.once('error', reject);
        });
    }

    const baseUrl = `http://127.0.0.1:${server.address().port}`;

    async function request(path, method = 'GET', token, body) {
        const headers = {
            'Content-Type': 'application/json'
        };

        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }

        const response = await fetch(`${baseUrl}${path}`, {
            method,
            headers,
            ...(body !== undefined
                ? { body: JSON.stringify(body) }
                : {})
        });

        return {
            status: response.status,
            data: await response.json()
        };
    }

    async function register(email) {
        const response = await request(
            '/api/auth/register',
            'POST',
            undefined,
            {
                fullName: 'Latest Assessment Test',
                email,
                password: 'LatestTest123!'
            }
        );

        assert.equal(response.status, 201);
        return response.data;
    }

    const userA = await register(emails[0]);
    const userB = await register(emails[1]);

    const beginnerAnswers = [
        { questionId: 1, optionId: 3 },
        { questionId: 2, optionId: 3 },
        { questionId: 3, optionId: 2 },
        { questionId: 4, optionId: 3 },
        { questionId: 5, optionId: 3 }
    ];

    const advancedAnswers = [
        { questionId: 1, optionId: 1 },
        { questionId: 2, optionId: 2 },
        { questionId: 3, optionId: 3 },
        { questionId: 4, optionId: 1 },
        { questionId: 5, optionId: 2 }
    ];

    let firstAssessment;
    let latestAssessment;
    let otherAssessment;

    await t.test('Return null for user without assessment', async () => {
        const response = await request(
            '/api/assessments/latest',
            'GET',
            userB.token
        );

        assert.equal(response.status, 200);
        assert.equal(response.data, null);
    });

    await t.test('Return saved assessment', async () => {
        const submission = await request(
            '/api/assessments',
            'POST',
            userA.token,
            { answers: beginnerAnswers }
        );

        assert.equal(submission.status, 201);
        firstAssessment = submission.data;

        const response = await request(
            '/api/assessments/latest',
            'GET',
            userA.token
        );

        assert.equal(response.status, 200);
        assert.deepEqual(response.data, firstAssessment);
    });

    await t.test('Reject request without JWT', async () => {
        const response = await request(
            '/api/assessments/latest'
        );

        assert.equal(response.status, 401);
    });

    await t.test('Reject invalid JWT', async () => {
        const response = await request(
            '/api/assessments/latest',
            'GET',
            'invalid-token'
        );

        assert.equal(response.status, 401);
    });

    await t.test('Reject expired JWT', async () => {
        const payload = jwt.decode(userA.token);

        delete payload.exp;
        delete payload.iat;

        const expiredToken = jwt.sign(
            payload,
            process.env.JWT_SECRET,
            { expiresIn: -1 }
        );

        const response = await request(
            '/api/assessments/latest',
            'GET',
            expiredToken
        );

        assert.equal(response.status, 401);
    });

    await t.test('Return newest assessment', async () => {
        const submission = await request(
            '/api/assessments',
            'POST',
            userA.token,
            { answers: advancedAnswers }
        );

        assert.equal(submission.status, 201);
        latestAssessment = submission.data;

        const response = await request(
            '/api/assessments/latest',
            'GET',
            userA.token
        );

        assert.equal(response.status, 200);
        assert.deepEqual(response.data, latestAssessment);
        assert.notEqual(
            response.data.assessmentId,
            firstAssessment.assessmentId
        );

        assert.equal(response.data.score, 100);
        assert.equal(response.data.level, 'advanced');
    });

    await t.test('Prevent access to another user assessment', async () => {
        const submission = await request(
            '/api/assessments',
            'POST',
            userB.token,
            { answers: beginnerAnswers }
        );

        assert.equal(submission.status, 201);
        otherAssessment = submission.data;

        const response = await request(
            `/api/assessments/latest?userId=${userA.user.id}`,
            'GET',
            userB.token
        );

        assert.equal(response.status, 200);
        assert.deepEqual(response.data, otherAssessment);
        assert.notEqual(
            response.data.assessmentId,
            latestAssessment.assessmentId
        );
    });

    await t.test('Return recommendations matching saved level', async () => {
        const response = await request(
            '/api/assessments/latest',
            'GET',
            userA.token
        );

        assert.equal(response.status, 200);

        const expected = await pool.query(
            `SELECT id AS "lessonId", title, description
             FROM lessons
             WHERE difficulty = $1 AND published = TRUE
             ORDER BY id`,
            ['advanced']
        );

        assert.equal(response.data.level, 'advanced');

        assert.deepEqual(
            response.data.recommendations,
            expected.rows
        );
    });
});