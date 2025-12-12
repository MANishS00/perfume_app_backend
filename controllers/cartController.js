const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { v4: uuidv4 } = require('uuid');

// Create or update cart by adding an item
const addOrUpdateCart = async (req, res) => {
  try {
    let { cartId, productId, quantity } = req.body;
    quantity = Number(quantity) || 1;

    // If no cartId, create one
    if (!cartId) cartId = uuidv4();

    // Fetch product to get snapshot data
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ success: false, error: 'Product not found' });

    // Find or create cart
    let cart = await Cart.findOne({ cartId });
    if (!cart) {
      cart = new Cart({ cartId, items: [] });
    }

    // Check if item already exists
    const idx = cart.items.findIndex(i => i.product.toString() === productId.toString());
    if (idx >= 0) {
      cart.items[idx].quantity += quantity;
    } else {
      cart.items.push({
        product: product._id,
        name: product.name,
        price: product.price?.final_price || product.price?.value || 0,
        image: product.images && product.images.length ? product.images[0].url : '',
        quantity
      });
    }

    await cart.save();

    res.json({ success: true, cartId: cart.cartId, cart });
  } catch (error) {
    console.error('Error in addOrUpdateCart:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// Get cart by cartId
const getCart = async (req, res) => {
  try {
    const { cartId } = req.params;
    const cart = await Cart.findOne({ cartId }).populate('items.product');
    if (!cart) return res.status(404).json({ success: false, error: 'Cart not found' });
    res.json({ success: true, cart });
  } catch (error) {
    console.error('Error in getCart:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// Update item quantity
const updateItem = async (req, res) => {
  try {
    const { cartId, itemId } = req.params;
    const { quantity } = req.body;
    const cart = await Cart.findOne({ cartId });
    if (!cart) return res.status(404).json({ success: false, error: 'Cart not found' });

    const idx = cart.items.findIndex(i => i._id.toString() === itemId);
    if (idx === -1) return res.status(404).json({ success: false, error: 'Item not found' });

    cart.items[idx].quantity = Number(quantity) || 1;
    await cart.save();
    res.json({ success: true, cart });
  } catch (error) {
    console.error('Error in updateItem:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// Remove item
const removeItem = async (req, res) => {
  try {
    const { cartId, itemId } = req.params;
    const cart = await Cart.findOne({ cartId });
    if (!cart) return res.status(404).json({ success: false, error: 'Cart not found' });

    cart.items = cart.items.filter(i => i._id.toString() !== itemId);
    await cart.save();
    res.json({ success: true, cart });
  } catch (error) {
    console.error('Error in removeItem:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// Search cart by query param (e.g., /api/cart/search?cartId=...)
const searchCart = async (req, res) => {
  try {
    const { cartId } = req.query;
    if (!cartId) return res.status(400).json({ success: false, error: 'cartId query is required' });
    const cart = await Cart.findOne({ cartId });
    if (!cart) return res.status(404).json({ success: false, error: 'Cart not found' });
    res.json({ success: true, cart });
  } catch (error) {
    console.error('Error in searchCart:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

module.exports = {
  addOrUpdateCart,
  getCart,
  updateItem,
  removeItem,
  searchCart
};
