const express = require('express');
const router = express.Router();
const controller = require('../controllers/geminiController');

router.post('/generate-groups', controller.generateGroups);
router.post('/analyze-group', controller.analyzeGroup);
router.post('/anonymous-feedback', controller.anonymousFeedback);
router.post('/career-guidance', controller.careerGuidance);

module.exports = router;
