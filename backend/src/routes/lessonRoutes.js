const express = require('express');

const authenticateToken = require('../middleware/authMiddleware');

const {
    getLessons,
    getLessonById
} = require('../controllers/lessonController');

const router = express.Router();

router.get('/', authenticateToken, getLessons);

router.get('/:id', authenticateToken, getLessonById);

module.exports = router;