const express = require('express');
const router = express.Router();
const { listOrders, getOrder, confirmOrder } = require('../controllers/orderController');

router.get('/', listOrders);

router.get('/:id', getOrder);
router.post('/:id/confirm', confirmOrder);

module.exports = router;
