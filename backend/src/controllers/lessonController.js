const pool = require('../config/db');

const validDifficulties = [
    'beginner',
    'intermediate',
    'advanced'
];

async function getLessons(req, res) {
    const { difficulty, category } = req.query;

    if (
        difficulty !== undefined &&
        !validDifficulties.includes(difficulty)
    ) {
        return res.status(400).json({
            message: 'Invalid difficulty level'
        });
    }

    if (
        category !== undefined &&
        (
            typeof category !== 'string' ||
            category.length > 64 ||
            !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(category)
        )
    ) {
        return res.status(400).json({
            message: 'Invalid lesson category'
        });
    }

    try {
        const result = await pool.query(
            `SELECT id, title, description, category, difficulty
             FROM lessons
             WHERE published = TRUE
             AND ($1::text IS NULL OR difficulty = $1)
             AND ($2::text IS NULL OR category = $2)
             ORDER BY id`,
            [difficulty ?? null, category ?? null]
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