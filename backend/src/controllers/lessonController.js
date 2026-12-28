const pool = require('../config/db');

const validDifficulties = [
    'beginner',
    'intermediate',
    'advanced'
];

async function getLessons(req, res) {
    const { difficulty } = req.query;

    if (
        difficulty !== undefined &&
        !validDifficulties.includes(difficulty)
    ) {
        return res.status(400).json({
            message: 'Invalid difficulty level'
        });
    }

    try {
        const result = await pool.query(
            `SELECT id, title, description, difficulty
             FROM lessons
             WHERE published = TRUE
             AND ($1::text IS NULL OR difficulty = $1)
             ORDER BY id`,
            [difficulty ?? null]
        );

        return res.status(200).json({
            lessons: result.rows
        });

    } catch (error) {
        console.error('Failed to retrieve lessons');

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
}

module.exports = {
    getLessons
};