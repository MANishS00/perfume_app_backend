const User = require('../models/User');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { v4: uuidv4 } = require('uuid');

// Merge items from sourceCart into targetCart (by product id, summing quantities)
async function mergeCarts(targetCart, sourceCart) {
  if (!sourceCart || !Array.isArray(sourceCart.items)) return targetCart;
  for (const srcItem of sourceCart.items) {
    try {
      const srcProdId = srcItem && srcItem.product ? String(srcItem.product) : null;
      if (!srcProdId) continue;
      const idx = targetCart.items.findIndex(i => {
        try { return String(i.product) === srcProdId; } catch (e) { return false; }
      });
      if (idx >= 0) {
        targetCart.items[idx].quantity = (Number(targetCart.items[idx].quantity) || 0) + (Number(srcItem.quantity) || 0);
      } else {
        targetCart.items.push({
          product: srcItem.product,
          name: srcItem.name || '',
          price: Number(srcItem.price) || 0,
          image: srcItem.image || '',
          quantity: Number(srcItem.quantity) || 0
        });
      }
    } catch (e) {
      console.warn('Skipping invalid cart item during merge', e && e.message);
      continue;
    }
  }
  return targetCart;
}

// POST /api/checkout
// Body: { user: { firstName, lastName, email, phone }, shippingAddress: {...}, tempCartId?, directProduct?: { productId, qty } }
const checkout = async (req, res) => {
  try {
    const { user: userBody = {}, shippingAddress = {}, tempCartId, directProduct } = req.body;
    const { firstName, lastName, email, phone } = userBody;

    // Validate required fields (except lastName)
    // basic validation
    if (!firstName || !email || !phone) {
      return res.status(400).json({ success: false, error: 'First name, email and phone are required' });
    }
    if (!shippingAddress || !shippingAddress.address_line1 || !shippingAddress.city || !shippingAddress.state || !shippingAddress.postal_code) {
      return res.status(400).json({ success: false, error: 'Complete shipping address is required' });
    }

    // Find existing user by email or phone
    let user = null;
    if (email) user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user && phone) user = await User.findOne({ phone: phone.trim() });

    if (user) {
      // Merge/overwrite with provided fields if present
      user.firstName = firstName || user.firstName;
      if (lastName) user.lastName = lastName;
      user.phone = phone || user.phone;
      user.shippingAddress = { ...user.shippingAddress, ...shippingAddress };
      await user.save();
    } else {
      // Create new user
      user = new User({
        firstName,
        lastName: lastName || '',
        email: email.toLowerCase().trim(),
        phone: phone.trim(),
        shippingAddress
      });
      await user.save();
    }

    // Handle cart logic
    let userCart = await Cart.findOne({ user: user._id });

    // If a tempCartId present, merge its items into user's cart
    if (tempCartId) {
      try {
        const tempCart = await Cart.findOne({ cartId: tempCartId });
        if (tempCart) {
          if (!userCart) {
            // attach tempCart to user
            tempCart.user = user._id;
            await tempCart.save();
            userCart = tempCart;
          } else {
            userCart = await mergeCarts(userCart, tempCart);
            await userCart.save();
            // remove temp cart after merging
            await Cart.deleteOne({ _id: tempCart._id });
          }
        }
      } catch (e) {
        console.error('Error merging temp cart:', e && e.message);
      }
    }

    // If directProduct provided, add it to user's cart (create cart if needed)
    if (directProduct && directProduct.productId) {
      const product = await Product.findById(directProduct.productId);
      if (!product) return res.status(404).json({ success: false, error: 'Product not found' });
      if (!userCart) {
        const newCartId = uuidv4();
        userCart = new Cart({ cartId: newCartId, user: user._id, items: [] });
      }
      const qty = Number(directProduct.qty) || 1;
      const idx = userCart.items.findIndex(i => { try { return String(i.product) === String(product._id); } catch (e) { return false; } });
      if (idx >= 0) {
        userCart.items[idx].quantity += qty;
      } else {
        userCart.items.push({
          product: product._id,
          name: product.name,
          price: product.price?.final_price || product.price?.value || 0,
          image: product.images && product.images.length ? product.images[0].url : '',
          quantity: qty
        });
      }
      await userCart.save();
    }

    // Ensure there's a cart for the user even if empty
    if (!userCart) {
      const newCartId = uuidv4();
      userCart = new Cart({ cartId: newCartId, user: user._id, items: [] });
      await userCart.save();
    }

    // Return user and cartId
    const resultUser = await User.findById(user._id).lean();
    return res.json({ success: true, user: resultUser, cartId: userCart.cartId });
  } catch (error) {
    console.error('Checkout error:', error);
    res.status(500).json({ success: false, error: 'Server error', details: error.message });
  }
};

module.exports = { checkout };
