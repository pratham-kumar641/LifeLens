const express = require('express');
const router = express.Router();
const seedController = require('../controllers/seedController');

// Open endpoint for initial seeding or reset in demo environment
router.post('/run', seedController.runSeed);

module.exports = router;
