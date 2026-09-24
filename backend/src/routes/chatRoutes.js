const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const { protect, requirePatientAccess } = require('../middleware/authMiddleware');

router.use(protect);

router.post('/:patientId', requirePatientAccess, chatController.queryCompanion);
router.get('/:patientId/history', requirePatientAccess, chatController.getChatHistory);
router.delete('/:patientId/history', requirePatientAccess, chatController.clearChatHistory);

module.exports = router;
