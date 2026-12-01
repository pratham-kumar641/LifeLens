const express = require('express');
const router = express.Router();
const patientController = require('../controllers/patientController');
const { protect, requireCaregiver, requirePatientAccess } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/', requireCaregiver, patientController.getPatients);
router.post('/', requireCaregiver, patientController.createPatient);
router.get('/:id', requirePatientAccess, patientController.getPatientById);
router.put('/:id', requireCaregiver, requirePatientAccess, patientController.updatePatient);
router.delete('/:id', requireCaregiver, requirePatientAccess, patientController.deletePatient);

module.exports = router;
