const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const { protect, requirePatientAccess } = require('../middleware/authMiddleware');

router.get('/status', aiController.getAiConfigStatus);

router.use(protect);

router.post('/:mediaFileId/process', aiController.processMediaFile);
router.post('/patient/:patientId/process-all', requirePatientAccess, aiController.processAllForPatient);

module.exports = router;
