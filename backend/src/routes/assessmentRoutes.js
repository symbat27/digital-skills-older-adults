const express = require('express');

const authenticateToken = require('../middleware/authMiddleware');

const {
    questions,
    submitAssessment
} = require('../controllers/assessmentController');

const router = express.Router();

router.get('/questions', authenticateToken, questions);
router.post('/', authenticateToken, submitAssessment);

module.exports = router;