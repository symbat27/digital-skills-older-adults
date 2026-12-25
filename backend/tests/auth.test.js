
const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const app = require('../src/server');
const pool = require('../src/config/db');

test('Authentication API', async (t) => {
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');

    const baseURL = `http://127.0.0.1:${server.address().port}/api/auth`;

    const user = {
        fullName: 'Test User',
        email: `test-${randomUUID()}@example.com`,
        password: 'TestPassword123!'
    };

    t.after(async () => {
        try {
            await pool.query(
                'DELETE FROM users WHERE email = $1',
                [user.email]
            );
        } finally {
            await pool.end();
            await new Promise(resolve => server.close(resolve));
        }
    });

    async function post(endpoint, body) {
        return fetch(`${baseURL}/${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
    }

    await t.test('Register user successfully', async () => {
        const res = await post('register', user);
        assert.equal(res.status, 201);

        const data = await res.json();
        assert.equal(data.user.email, user.email);
        assert.equal(data.user.fullName, user.fullName);
        assert.ok(data.token);
        assert.equal(data.user.password_hash, undefined);
    });

    await t.test('Reject duplicate email', async () => {
        const res = await post('register', user);
        assert.equal(res.status, 409);
    });

    await t.test('Reject short password', async () => {
        const res = await post('register', {
            ...user,
            password: '123'
        });
        assert.equal(res.status, 400);
    });

    await t.test('Reject invalid email', async () => {
        const res = await post('register', {
            ...user,
            email: 'invalid-email'
        });
        assert.equal(res.status, 400);
    });

    await t.test('Reject missing registration fields', async () => {
        const res = await post('register', {});
        assert.equal(res.status, 400);
    });

    await t.test('Login successfully', async () => {
        const res = await post('login', {
            email: user.email,
            password: user.password
        });

        assert.equal(res.status, 200);
        const data = await res.json();

        assert.equal(data.user.email, user.email);

        const decoded = jwt.verify(
            data.token,
            process.env.JWT_SECRET,
            { algorithms: ['HS256'] }
        );

        assert.equal(decoded.sub, String(data.user.id));
    });

    await t.test('Reject incorrect password', async () => {
        const res = await post('login', {
            email: user.email,
            password: 'WrongPassword'
        });
        assert.equal(res.status, 401);
    });

    await t.test('Reject unknown user', async () => {
        const res = await post('login', {
            email: `unknown-${randomUUID()}@example.com`,
            password: user.password
        });
        assert.equal(res.status, 401);
    });

    await t.test('Password is securely hashed', async () => {
        const result = await pool.query(
            'SELECT password_hash FROM users WHERE email = $1',
            [user.email]
        );

        const hash = result.rows[0].password_hash;

        assert.notEqual(hash, user.password);
        assert.ok(await bcrypt.compare(user.password, hash));
    });
});