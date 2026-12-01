const express = require('express');
const router = express.Router();
const statsController = require('../controllers/statsController');
const { protect, requireCaregiver } = require('../middleware/authMiddleware');

router.use(protect, requireCaregiver);
router.get('/dashboard', statsController.getDashboardStats);

module.exports = router;
