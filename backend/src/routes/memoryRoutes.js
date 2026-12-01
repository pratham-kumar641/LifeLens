const express = require('express');
const router = express.Router();
const memoryController = require('../controllers/memoryController');
const { protect, requireCaregiver, requirePatientAccess } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/:patientId', requirePatientAccess, memoryController.getMemories);
router.get('/:patientId/search', requirePatientAccess, memoryController.searchMemories);
router.get('/detail/:id', memoryController.getMemoryById);
router.put('/:id', requireCaregiver, memoryController.updateMemory);
router.post('/:id/confirm', requireCaregiver, memoryController.confirmMemory);
router.delete('/:id', requireCaregiver, memoryController.deleteMemory);

module.exports = router;
