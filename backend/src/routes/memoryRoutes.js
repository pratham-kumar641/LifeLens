const express = require('express');
const router = express.Router();
const memoryController = require('../controllers/memoryController');
const { protect, requirePatientAccess } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/:patientId', requirePatientAccess, memoryController.getMemories);
router.get('/:patientId/search', requirePatientAccess, memoryController.searchMemories);
router.get('/detail/:id', memoryController.getMemoryById);
router.put('/:id', memoryController.updateMemory);
router.post('/:id/confirm', memoryController.confirmMemory);
router.delete('/:id', memoryController.deleteMemory);

module.exports = router;
