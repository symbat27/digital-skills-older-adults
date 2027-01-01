const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const jwt = require('jsonwebtoken');

const app = require('../src/server');
const pool = require('../src/config/db');

const categories = [
    'smartphone-basics',
    'internet-essentials',
    'digital-communication',
    'online-services',
    'digital-safety'
];

test('Assessment Question Bank API', async (t) => {
    const server = app.listen(0, '127.0.0.1');

    await once(server, 'listening');

    const baseUrl =
        `http://127.0.0.1:${server.address().port}/api/assessments`;

    const token = jwt.sign(
        {},
        process.env.JWT_SECRET,
        {
            subject: '1',
            algorithm: 'HS256',
            expiresIn: '5m'
        }
    );

    const headers = {
        Authorization: `Bearer ${token}`
    };

    async function getExpandedQuestions() {
        const response = await fetch(
            `${baseUrl}/questions?version=2`,
            { headers }
        );

        assert.equal(response.status, 200);

        return response.json();
    }

    try {
        await t.test('Reject unauthorized requests', async () => {
            const response = await fetch(
                `${baseUrl}/questions?version=2`
            );

            assert.equal(response.status, 401);
        });

        await t.test('Preserve legacy five questions', async () => {
            const response = await fetch(
                `${baseUrl}/questions`,
                { headers }
            );

            assert.equal(response.status, 200);

            const data = await response.json();

            assert.equal(data.questions.length, 5);
        });

        await t.test('Support explicit legacy version', async () => {
            const original = await fetch(
                `${baseUrl}/questions`,
                { headers }
            );

            const versionOne = await fetch(
                `${baseUrl}/questions?version=1`,
                { headers }
            );

            assert.equal(versionOne.status, 200);

            assert.deepEqual(
                await original.json(),
                await versionOne.json()
            );
        });

        await t.test('Return fifteen expanded questions', async () => {
            const data = await getExpandedQuestions();

            assert.equal(data.version, 2);
            assert.equal(data.questions.length, 15);

            const ids = data.questions.map(q => q.id);

            assert.equal(new Set(ids).size, 15);
        });

        await t.test('Cover all five skill categories', async () => {
            const data = await getExpandedQuestions();

            for (const category of categories) {
                const questions = data.questions.filter(
                    q => q.category === category
                );

                assert.equal(questions.length, 3);
            }
        });

        await t.test('Return valid question options', async () => {
            const data = await getExpandedQuestions();

            for (const question of data.questions) {
                assert.ok(question.question.length > 0);
                assert.equal(question.options.length, 3);

                const ids = question.options.map(o => o.id);

                assert.equal(new Set(ids).size, 3);

                for (const option of question.options) {
                    assert.ok(option.text.length > 0);
                }
            }
        });

        await t.test('Do not expose correct answers', async () => {
            const data = await getExpandedQuestions();

            for (const question of data.questions) {
                assert.deepEqual(
                    Object.keys(question).sort(),
                    ['category', 'id', 'options', 'question']
                );

                for (const option of question.options) {
                    assert.deepEqual(
                        Object.keys(option).sort(),
                        ['id', 'text']
                    );
                }
            }
        });

        await t.test('Retrieve questions from PostgreSQL', async () => {
            const data = await getExpandedQuestions();

            const result = await pool.query(`
                SELECT id, category, question
                FROM assessment_questions
                ORDER BY id
            `);

            const received = data.questions.map(q => ({
                id: q.id,
                category: q.category,
                question: q.question
            }));

            assert.deepEqual(received, result.rows);
        });

        await t.test('Verify one correct option per question', async () => {
            const result = await pool.query(`
                SELECT
                    question_id,
                    COUNT(*)::int AS options,
                    COUNT(*) FILTER (
                        WHERE is_correct = TRUE
                    )::int AS correct_options
                FROM assessment_question_options
                GROUP BY question_id
            `);

            assert.equal(result.rows.length, 15);

            for (const row of result.rows) {
                assert.equal(row.options, 3);
                assert.equal(row.correct_options, 1);
            }
        });

        await t.test('Reject unsupported versions', async () => {
            for (const version of ['0', '3', 'invalid']) {
                const response = await fetch(
                    `${baseUrl}/questions?version=${version}`,
                    { headers }
                );

                assert.equal(response.status, 400);
            }
        });

        await t.test('Reject premature version two submission', async () => {
            const response = await fetch(baseUrl, {
                method: 'POST',
                headers: {
                    ...headers,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    version: 2,
                    answers: []
                })
            });

            assert.equal(response.status, 400);

            const data = await response.json();

            assert.equal(
                data.message,
                'Unsupported assessment version'
            );
        });

    } finally {
        await new Promise(resolve => server.close(resolve));
        await pool.end();
    }
});