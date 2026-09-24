const express = require('express');
const router = express.Router();
const statsController = require('../controllers/statsController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);
router.get('/dashboard', statsController.getDashboardStats);

module.exports = router;
