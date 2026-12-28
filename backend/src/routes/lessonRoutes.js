const express = require('express');

const authenticateToken = require('../middleware/authMiddleware');
const { getLessons } = require('../controllers/lessonController');

const router = express.Router();

router.get('/', authenticateToken, getLessons);

module.exports = router;