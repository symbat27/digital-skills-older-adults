
const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');
const jwt = require('jsonwebtoken');

const app = require('../src/server');
const pool = require('../src/config/db');

test('Backend regression and security tests', async (t) => {
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');

    const baseURL = `http://127.0.0.1:${server.address().port}/api`;

    const email1 = `regression-${randomUUID()}@example.com`;
    const email2 = `regression-${randomUUID()}@example.com`;
    const password = 'TestPassword123!';

    t.after(async () => {
        try {
            await pool.query(
                'DELETE FROM users WHERE email = ANY($1::text[])',
                [[email1, email2]]
            );
        } finally {
            await pool.end();
            await new Promise(resolve => server.close(resolve));
        }
    });

    async function request(path, method = 'GET', body, token) {
        const headers = {
            'Content-Type': 'application/json'
        };

        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }

        return fetch(`${baseURL}${path}`, {
            method,
            headers,
            ...(body !== undefined && {
                body: JSON.stringify(body)
            })
        });
    }

    async function register(email) {
        const response = await request(
            '/auth/register',
            'POST',
            {
                fullName: 'Regression Test User',
                email,
                password
            }
        );

        assert.equal(response.status, 201);
        return response.json();
    }

    const account1 = await register(email1);
    const account2 = await register(email2);

    const answers = [
        { questionId: 1, optionId: 1 },
        { questionId: 2, optionId: 2 },
        { questionId: 3, optionId: 3 },
        { questionId: 4, optionId: 1 },
        { questionId: 5, optionId: 2 }
    ];

    await t.test('Backend health endpoint', async () => {
        const res = await request('/health');
        assert.equal(res.status, 200);

        const data = await res.json();
        assert.equal(data.status, 'ok');
    });

    await t.test('Database health endpoint', async () => {
        const res = await request('/health/db');
        assert.equal(res.status, 200);

        const data = await res.json();
        assert.equal(data.database, 'connected');
    });

    await t.test('Email uniqueness is case insensitive', async () => {
        const res = await request('/auth/register', 'POST', {
            fullName: 'Duplicate User',
            email: email1.toUpperCase(),
            password
        });

        assert.equal(res.status, 409);
    });

    await t.test('Reject oversized passwords', async () => {
        const res = await request('/auth/register', 'POST', {
            fullName: 'Test User',
            email: `invalid-${randomUUID()}@example.com`,
            password: 'a'.repeat(73)
        });

        assert.equal(res.status, 400);
    });

    await t.test('Reject invalid field types', async () => {
        const res = await request('/auth/register', 'POST', {
            fullName: 123,
            email: true,
            password: []
        });

        assert.equal(res.status, 400);
    });

    await t.test('Reject empty login data', async () => {
        const res = await request('/auth/login', 'POST', {});

        assert.equal(res.status, 400);
    });

    await t.test('Password is not exposed in API responses', async () => {
        const res = await request('/auth/login', 'POST', {
            email: email1,
            password
        });

        assert.equal(res.status, 200);

        const data = await res.json();

        assert.equal(data.user.password, undefined);
        assert.equal(data.user.password_hash, undefined);
        assert.equal(data.user.passwordHash, undefined);
    });

    await t.test('Reject expired JWT', async () => {
        const expiredToken = jwt.sign(
            { sub: String(account1.user.id) },
            process.env.JWT_SECRET,
            { expiresIn: -1, algorithm: 'HS256' }
        );

        const res = await request(
            '/assessments/questions',
            'GET',
            undefined,
            expiredToken
        );

        assert.equal(res.status, 401);
    });

    await t.test('Reject unknown question ID', async () => {
        const invalidAnswers = answers.map(a => ({ ...a }));
        invalidAnswers[0].questionId = 999;

        const res = await request(
            '/assessments',
            'POST',
            { answers: invalidAnswers },
            account1.token
        );

        assert.equal(res.status, 400);
    });

    await t.test('Reject duplicated answers without storing data', async () => {
        const invalidAnswers = answers.map(a => ({ ...a }));
        invalidAnswers[1].questionId = 1;

        const res = await request(
            '/assessments',
            'POST',
            { answers: invalidAnswers },
            account1.token
        );

        assert.equal(res.status, 400);

        const result = await pool.query(
            'SELECT id FROM assessments WHERE user_id = $1',
            [account1.user.id]
        );

        assert.equal(result.rowCount, 0);
    });

    await t.test('Assessment data belongs to the correct user', async () => {
        const first = await request(
            '/assessments',
            'POST',
            {
                answers,
                userId: account2.user.id
            },
            account1.token
        );

        const second = await request(
            '/assessments',
            'POST',
            { answers },
            account2.token
        );

        assert.equal(first.status, 201);
        assert.equal(second.status, 201);

        const result1 = await first.json();
        const result2 = await second.json();

        assert.notEqual(
            result1.assessmentId,
            result2.assessmentId
        );

        const saved1 = await pool.query(
            'SELECT user_id FROM assessments WHERE id = $1',
            [result1.assessmentId]
        );

        const saved2 = await pool.query(
            'SELECT user_id FROM assessments WHERE id = $1',
            [result2.assessmentId]
        );

        assert.equal(
            saved1.rows[0].user_id,
            account1.user.id
        );

        assert.equal(
            saved2.rows[0].user_id,
            account2.user.id
        );
    });
});