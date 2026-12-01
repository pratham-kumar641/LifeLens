const express = require('express');
const router = express.Router();
const uploadController = require('../controllers/uploadController');
const upload = require('../middleware/uploadMiddleware');
const { protect, requireCaregiver, requirePatientAccess } = require('../middleware/authMiddleware');

router.use(protect, requireCaregiver);

// Supports single or multiple file upload (up to 5 files per batch)
router.post('/:patientId', requirePatientAccess, upload.array('files', 5), uploadController.uploadPatientFiles);
router.get('/:patientId/files', requirePatientAccess, uploadController.getPatientMediaFiles);

module.exports = router;
