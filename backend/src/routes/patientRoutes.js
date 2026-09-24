const express = require('express');
const router = express.Router();
const patientController = require('../controllers/patientController');
const { protect, requirePatientAccess } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/', patientController.getPatients);
router.post('/', patientController.createPatient);
router.get('/:id', requirePatientAccess, patientController.getPatientById);
router.put('/:id', requirePatientAccess, patientController.updatePatient);
router.delete('/:id', requirePatientAccess, patientController.deletePatient);

module.exports = router;
