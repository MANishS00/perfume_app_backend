const express = require('express');
const router = express.Router();
const { createOrder, verifyOrder } = require('../controllers/orderController');
const { myOrders } = require('../controllers/orderController');

// Create an order from cart
router.post('/create', createOrder);

// Verify payment result (paid/failed)
router.post('/verify', verifyOrder);

// Get orders for current logged-in user
router.get('/my', myOrders);

module.exports = router;
