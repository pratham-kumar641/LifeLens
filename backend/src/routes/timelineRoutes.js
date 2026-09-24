const express = require('express');
const router = express.Router();
const timelineController = require('../controllers/timelineController');
const { protect, requirePatientAccess } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/:patientId', requirePatientAccess, timelineController.getTimeline);

module.exports = router;
