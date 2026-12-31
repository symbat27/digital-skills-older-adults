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

async function getLessonById(req, res) {
    const rawId = req.params.id;
    const lessonId = Number(rawId);

    if (
        !/^[1-9]\d*$/.test(rawId) ||
        !Number.isSafeInteger(lessonId) ||
        lessonId > 2147483647
    ) {
        return res.status(400).json({
            message: 'Invalid lesson ID'
        });
    }

    try {
        const result = await pool.query(
            `SELECT
                l.id,
                l.title,
                l.description,
                l.category,
                l.difficulty,
                l.content,
                COALESCE(
                    JSON_AGG(
                        JSON_BUILD_OBJECT(
                            'id', s.id,
                            'stepNumber', s.step_number,
                            'title', s.title,
                            'instruction', s.instruction
                        )
                        ORDER BY s.step_number
                    ) FILTER (WHERE s.id IS NOT NULL),
                    '[]'::json
                ) AS steps
             FROM lessons l
             LEFT JOIN lesson_steps s
                ON s.lesson_id = l.id
             WHERE l.id = $1
                AND l.published = TRUE
             GROUP BY l.id`,
            [lessonId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Lesson not found'
            });
        }

        const lesson = result.rows[0];

        if (
            !lesson.content.trim() ||
            lesson.steps.length === 0
        ) {
            return res.status(404).json({
                message: 'Lesson content is not available'
            });
        }

        return res.status(200).json({
            lesson
        });

    } catch (error) {
        console.error('Failed to retrieve lesson details');

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
}

module.exports = {
    getLessons,
    getLessonById
};