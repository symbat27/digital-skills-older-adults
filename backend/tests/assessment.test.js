
const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');

const app = require('../src/server');
const pool = require('../src/config/db');

const {
    getQuestions,
    validateAnswers,
    calculateResult
} = require('../src/services/assessmentService');

const correct = [1, 2, 3, 1, 2];
const incorrect = [3, 3, 2, 3, 3];

function makeAnswers(correctCount) {
    return correct.map((optionId, index) => ({
        questionId: index + 1,
        optionId: index < correctCount
            ? optionId
            : incorrect[index]
    }));
}

test('All skill level boundaries', () => {
    const expected = [
        'beginner',
        'beginner',
        'intermediate',
        'intermediate',
        'advanced',
        'advanced'
    ];

    for (let count = 0; count <= 5; count++) {
        const result = calculateResult(makeAnswers(count));

        assert.equal(result.score, count * 20);
        assert.equal(result.level, expected[count]);
    }
});

test('Reject incomplete answers', () => {
    assert.equal(validateAnswers([]), false);
    assert.equal(validateAnswers(makeAnswers(5).slice(0, 4)), false);
});

test('Reject duplicate questions', () => {
    const answers = makeAnswers(5);
    answers[1].questionId = 1;

    assert.equal(validateAnswers(answers), false);
});

test('Reject invalid options', () => {
    const answers = makeAnswers(5);
    answers[0].optionId = 999;

    assert.equal(validateAnswers(answers), false);
});

test('Correct answers are not exposed', () => {
    for (const question of getQuestions()) {
        assert.equal(question.correctOptionId, undefined);
    }
});

test('Assessment API integration', async (t) => {
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');

    const baseURL = `http://127.0.0.1:${server.address().port}/api`;

    const email = `assessment-${randomUUID()}@example.com`;
    const hiddenTitle = `Hidden lesson ${randomUUID()}`;

    let token;
    let userId;

    t.after(async () => {
        try {
            await pool.query(
                'DELETE FROM users WHERE email = $1',
                [email]
            );

            await pool.query(
                'DELETE FROM lessons WHERE title = $1',
                [hiddenTitle]
            );
        } finally {
            await pool.end();
            await new Promise(resolve => server.close(resolve));
        }
    });

    const register = await fetch(`${baseURL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            fullName: 'Assessment Test User',
            email,
            password: 'TestPassword123!'
        })
    });

    assert.equal(register.status, 201);

    const account = await register.json();

    token = account.token;
    userId = account.user.id;

    await pool.query(
        `INSERT INTO lessons
         (title, description, content, difficulty, published)
         VALUES ($1, $2, $3, $4, FALSE)`,
        [hiddenTitle, 'Test lesson', 'Test content', 'beginner']
    );

    async function submit(answers) {
        return fetch(`${baseURL}/assessments`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ answers })
        });
    }

    await t.test('Reject unauthorized requests', async () => {
        const res = await fetch(
            `${baseURL}/assessments/questions`
        );

        assert.equal(res.status, 401);

        const post = await fetch(`${baseURL}/assessments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ answers: makeAnswers(5) })
        });

        assert.equal(post.status, 401);
    });

    await t.test('Get five assessment questions', async () => {
        const res = await fetch(
            `${baseURL}/assessments/questions`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        assert.equal(res.status, 200);
        const data = await res.json();
        assert.equal(data.questions.length, 5);

        for (const question of data.questions) {
            assert.equal(question.correctOptionId, undefined);
        }
    });

    await t.test('Reject invalid token', async () => {
        const res = await fetch(
            `${baseURL}/assessments/questions`,
            {
                headers: {
                    Authorization: 'Bearer invalid-token'
                }
            }
        );

        assert.equal(res.status, 401);
    });

    await t.test('Reject invalid answers without saving', async () => {
        const res = await submit([]);

        assert.equal(res.status, 400);

        const saved = await pool.query(
            'SELECT id FROM assessments WHERE user_id = $1',
            [userId]
        );

        assert.equal(saved.rowCount, 0);
    });

    for (const [count, level] of [
        [1, 'beginner'],
        [3, 'intermediate'],
        [5, 'advanced']
    ]) {
        await t.test(`Save ${level} assessment`, async () => {
            const answers = makeAnswers(count);
            const res = await submit(answers);

            assert.equal(res.status, 201);

            const result = await res.json();

            assert.equal(result.score, count * 20);
            assert.equal(result.level, level);
            assert.ok(result.recommendations.length > 0);

            const saved = await pool.query(
                'SELECT * FROM assessments WHERE id = $1',
                [result.assessmentId]
            );

            assert.equal(saved.rows[0].user_id, userId);
            assert.equal(saved.rows[0].score, result.score);
            assert.equal(saved.rows[0].level, level);

            const savedAnswers = await pool.query(
                `SELECT question_id, option_id
                 FROM assessment_answers
                 WHERE assessment_id = $1
                 ORDER BY question_id`,
                [result.assessmentId]
            );

            assert.deepEqual(
                savedAnswers.rows,
                answers.map(answer => ({
                    question_id: answer.questionId,
                    option_id: answer.optionId
                }))
            );

            const expected = await pool.query(
                `SELECT id AS "lessonId", title, description
                 FROM lessons
                 WHERE difficulty = $1 AND published = TRUE
                 ORDER BY id`,
                [level]
            );

            assert.deepEqual(
                result.recommendations,
                expected.rows
            );

            assert.ok(
                !result.recommendations.some(
                    lesson => lesson.title === hiddenTitle
                )
            );
        });
    }

    await t.test('Recommendations are deterministic', async () => {
        const firstResponse = await submit(makeAnswers(3));
        const secondResponse = await submit(makeAnswers(3));

        assert.equal(firstResponse.status, 201);
        assert.equal(secondResponse.status, 201);

        const first = await firstResponse.json();
        const second = await secondResponse.json();

        assert.equal(first.score, second.score);
        assert.equal(first.level, second.level);

        assert.deepEqual(
            first.recommendations,
            second.recommendations
        );
    });
});
