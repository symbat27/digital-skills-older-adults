const express = require('express');

const authenticateToken = require('../middleware/authMiddleware');

const {
    questions,
    getLatestAssessment,
    submitAssessment
} = require('../controllers/assessmentController');

const router = express.Router();

router.get('/questions', authenticateToken, questions);
router.get('/latest', authenticateToken, getLatestAssessment);
router.post('/', authenticateToken, submitAssessment);

module.exports = router;