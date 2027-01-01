const pool = require('../config/db');

async function getExpandedQuestions() {
    const result = await pool.query(`
        SELECT
            q.id,
            q.category,
            q.question,
            json_agg(
                json_build_object(
                    'id', o.id,
                    'text', o.text
                )
                ORDER BY o.id
            ) AS options
        FROM assessment_questions q
        JOIN assessment_question_options o
            ON o.question_id = q.id
        WHERE q.introduced_in <= $1
        GROUP BY q.id
        ORDER BY q.id
    `, [2]);

    return result.rows;
}

module.exports = {
    getExpandedQuestions
};