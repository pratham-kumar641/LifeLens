const express = require('express');
const router = express.Router();
const seedController = require('../controllers/seedController');

// Allow demo seeding in development/test or when explicitly enabled
router.post('/run', (req, res, next) => {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true') {
    return res.status(403).json({
      error: { message: 'Demo seed endpoint is disabled in production.', code: 'SEED_DISABLED' }
    });
  }
  next();
}, seedController.runSeed);

module.exports = router;
