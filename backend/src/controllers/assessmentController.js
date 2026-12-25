
const pool = require('../config/db');

const {
    getQuestions,
    validateAnswers,
    calculateResult
} = require('../services/assessmentService');

function questions(req, res) {
    return res.status(200).json({
        questions: getQuestions()
    });
}

async function submitAssessment(req, res) {
    const { answers } = req.body || {};
    const userId = req.user.id;

    if (!validateAnswers(answers)) {
        return res.status(400).json({
            message: 'Please provide valid answers to all questions'
        });
    }

    const { score, level } = calculateResult(answers);

    let client;

    try {
        client = await pool.connect();

        await client.query('BEGIN');

        const assessment = await client.query(
            `INSERT INTO assessments (user_id, score, level)
             VALUES ($1, $2, $3)
             RETURNING id`,
            [userId, score, level]
        );

        const assessmentId = assessment.rows[0].id;

        for (const answer of answers) {
            await client.query(
                `INSERT INTO assessment_answers
                 (assessment_id, question_id, option_id)
                 VALUES ($1, $2, $3)`,
                [
                    assessmentId,
                    answer.questionId,
                    answer.optionId
                ]
            );
        }

        const lessons = await client.query(
            `SELECT id AS "lessonId", title, description
             FROM lessons
             WHERE difficulty = $1 AND published = TRUE
             ORDER BY id`,
            [level]
        );

        await client.query('COMMIT');

        return res.status(201).json({
            assessmentId,
            score,
            level,
            recommendations: lessons.rows
        });

    } catch (error) {
        if (client) {
            try {
                await client.query('ROLLBACK');
            } catch (rollbackError) {
                console.error('Assessment rollback failed');
            }
        }

        return res.status(500).json({
            message: 'Internal server error'
        });

    } finally {
        if (client) {
            client.release();
        }
    }
}

module.exports = {
    questions,
    submitAssessment
};