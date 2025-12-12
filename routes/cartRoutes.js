const express = require('express');
const router = express.Router();
const {
  addOrUpdateCart,
  getCart,
  updateItem,
  removeItem,
  searchCart
} = require('../controllers/cartController');

// Add/update item in cart (body: cartId (optional), productId, quantity)
router.post('/', addOrUpdateCart);

// Get cart by cartId
router.get('/:cartId', getCart);

// Update item quantity
router.put('/:cartId/items/:itemId', updateItem);

// Remove item
router.delete('/:cartId/items/:itemId', removeItem);

// Search cart by cartId query
router.get('/search', searchCart);

module.exports = router;
