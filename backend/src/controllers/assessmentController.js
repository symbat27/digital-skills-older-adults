const pool = require('../config/db');

const {
    getQuestions,
    validateAnswers,
    calculateResult
} = require('../services/assessmentService');

const {
    getExpandedQuestions
} = require('../services/assessmentQuestionBankService');

async function questions(req, res) {
    const { version } = req.query;

    if (version === undefined || version === '1') {
        return res.status(200).json({
            questions: getQuestions()
        });
    }

    if (version !== '2') {
        return res.status(400).json({
            message: 'Invalid assessment version'
        });
    }

    try {
        const questionBank = await getExpandedQuestions();

        return res.status(200).json({
            version: 2,
            questions: questionBank
        });

    } catch (error) {
        console.error('Failed to retrieve assessment question bank');

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
}

async function getLatestAssessment(req, res) {
    const userId = req.user.id;

    try {
        const assessment = await pool.query(
            `SELECT id AS "assessmentId", score, level
             FROM assessments
             WHERE user_id = $1
             ORDER BY completed_at DESC NULLS LAST, id DESC
             LIMIT 1`,
            [userId]
        );

        if (assessment.rows.length === 0) {
            return res.status(200).json(null);
        }

        const { assessmentId, score, level } =
            assessment.rows[0];

        const lessons = await pool.query(
            `SELECT id AS "lessonId", title, description
             FROM lessons
             WHERE difficulty = $1 AND published = TRUE
             ORDER BY id`,
            [level]
        );

        return res.status(200).json({
            assessmentId,
            score,
            level,
            recommendations: lessons.rows
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Internal server error'
        });
    }
}

async function submitAssessment(req, res) {
    const { answers, version } = req.body || {};
    const userId = req.user.id;

    if (version !== undefined && version !== 1) {
        return res.status(400).json({
            message: 'Unsupported assessment version'
        });
    }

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
    getLatestAssessment,
    submitAssessment
};