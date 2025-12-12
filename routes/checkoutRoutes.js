const express = require('express');
const router = express.Router();
const { checkout } = require('../controllers/checkoutController');

// POST /api/checkout
router.post('/', checkout);

module.exports = router;
