const Order = require('../models/Order');
const Cart = require('../models/Cart');
const { v4: uuidv4 } = require('uuid');

// Helper to generate order id like ORD-2025-XXXXX
function generateOrderId() {
  const year = new Date().getFullYear();
  const suffix = Math.floor(Math.random() * 90000) + 10000;
  return `ORD-${year}-${suffix}`;
}

// POST /api/orders/create
// body: { cartId, user: {firstName,lastName,email,phone}, shipping: {address fields}, currency }
const createOrder = async (req, res) => {
  try {
    const { cartId, user = {}, shipping = {}, currency = 'USD' } = req.body;
    if (!cartId) return res.status(400).json({ success: false, error: 'cartId required' });

    const cart = await Cart.findOne({ cartId });
    if (!cart) return res.status(404).json({ success: false, error: 'Cart not found' });

    const orderId = generateOrderId();
    const items = cart.items.map(i => ({
      product_id: i.product ? i.product.toString() : (i.product||''),
      name: i.name,
      quantity: i.quantity,
      price: i.price
    }));
    const amount = items.reduce((s, it) => s + (Number(it.price || 0) * Number(it.quantity || 1)), 0);

    const order = new Order({
      cartId: cartId || undefined,
      order_id: orderId,
      user: {
        user_id: user.user_id || '',
        first_name: user.firstName || user.first_name || '',
        last_name: user.lastName || user.last_name || '',
        email: user.email || '',
        phone: user.phone || ''
      },
      items,
      payment: { status: 'pending', amount, currency },
      shipping: {
        name: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
        address: shipping.address_line1 || '',
        city: shipping.city || '',
        state: shipping.state || '',
        postal_code: shipping.postal_code || '',
        country: shipping.country || ''
      },
      order_status: 'pending'
    });

    await order.save();

    // Try to create a Razorpay order when test keys are configured
    let razorpay_order_id = null;
    try {
      const key = process.env.RAZORPAY_KEY_ID;
      const secret = process.env.RAZORPAY_KEY_SECRET;
      if (key && secret) {
        const https = require('https');
        const postData = JSON.stringify({
          amount: Math.round(amount * 100), // paise
          currency: currency || 'INR',
          receipt: order.order_id,
          payment_capture: 1
        });
        const auth = Buffer.from(`${key}:${secret}`).toString('base64');
        const options = {
          hostname: 'api.razorpay.com',
          path: '/v1/orders',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(postData),
            'Authorization': `Basic ${auth}`
          }
        };

        razorpay_order_id = await new Promise((resolve, reject) => {
          const r = https.request(options, (resp) => {
            let data = '';
            resp.on('data', (chunk) => data += chunk);
            resp.on('end', () => {
              try {
                const parsed = JSON.parse(data);
                if (parsed && parsed.id) return resolve(parsed.id);
                return reject(new Error('Invalid Razorpay response'));
              } catch (e) { return reject(e); }
            });
          });
          r.on('error', (e) => reject(e));
          r.write(postData);
          r.end();
        });
      } else {
        razorpay_order_id = `rpay_${uuidv4()}`;
      }
    } catch (e) {
      console.error('Razorpay create order failed', e && e.message);
      razorpay_order_id = `rpay_${uuidv4()}`;
    }

    // Save razorpay order id on order document for later lookup
    try {
      order.payment = order.payment || {};
      order.payment.razorpay_order_id = razorpay_order_id;
      await order.save();
    } catch (e) {
      console.warn('Failed to save razorpay_order_id on order', e && e.message);
    }

    // Build a payment URL for client WebView
    try {
      const base = `${req.protocol}://${req.get('host')}`;
      const payment_url = `${base}/pay/${encodeURIComponent(order.order_id)}`;
      return res.json({ success: true, order: order.toObject(), razorpay_order_id, payment_url });
    } catch (e) {
      return res.json({ success: true, order: order.toObject(), razorpay_order_id });
    }
  } catch (error) {
    console.error('createOrder error', error);
    res.status(500).json({ success: false, error: 'Server error', details: error.message });
  }
};

// GET /api/orders/my - return orders for the logged in user (based on JWT)
const myOrders = async (req, res) => {
  try {
    const auth = req.headers.authorization;
    if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ success: false, error: 'Unauthorized' });
    const token = auth.split(' ')[1];
    const jwt = require('jsonwebtoken');
    const secret = process.env.JWT_SECRET || 'changeit';
    let payload = null;
    try {
      payload = jwt.verify(token, secret);
    } catch (e) {
      return res.status(401).json({ success: false, error: 'Invalid token' });
    }
    const userId = payload.sub;
    if (!userId) return res.status(400).json({ success: false, error: 'Invalid token payload' });
    const orders = await Order.find({ 'user.user_id': userId }).lean();
    // fallback: if orders stored user.user_id not set, try matching email from token
    if ((!orders || orders.length === 0) && payload.email) {
      const byEmail = await Order.find({ 'user.email': payload.email }).lean();
      return res.json({ success: true, orders: byEmail });
    }
    return res.json({ success: true, orders });
  } catch (error) {
    console.error('myOrders error', error);
    return res.status(500).json({ success: false, error: 'Server error', details: error.message });
  }
};

// POST /api/orders/verify
// body: { orderId, status: 'paid'|'failed', method, transaction_id, paid_at }
const verifyOrder = async (req, res) => {
  try {
    const { orderId, status, method, transaction_id, paid_at } = req.body;
    if (!orderId) return res.status(400).json({ success: false, error: 'orderId required' });
    const order = await Order.findOne({ order_id: orderId });
    if (!order) return res.status(404).json({ success: false, error: 'Order not found' });

    order.payment.status = status === 'paid' ? 'paid' : 'failed';
    order.payment.method = method || order.payment.method;
    order.payment.transaction_id = transaction_id || order.payment.transaction_id;
    order.payment.paid_at = paid_at ? new Date(paid_at) : new Date();
    order.order_status = status === 'paid' ? 'confirmed' : 'failed';
    await order.save();

    // If paid, send order confirmation email using template
    if (status === 'paid') {
      try {
        const { sendTemplatedEmail } = require('../utils/mailer');
        // Build a small vars map for template rendering
        const vars = {
          order_id: order.order_id,
          amount: order.payment && order.payment.amount ? order.payment.amount : '',
          currency: order.payment && order.payment.currency ? order.payment.currency : '',
          email: order.user && order.user.email ? order.user.email : '',
          name: (order.user && (order.user.first_name || order.user.firstName)) ? (order.user.first_name || order.user.firstName) : ''
        };
        const tplName = 'order_confirmed';
        await sendTemplatedEmail({ to: vars.email || (order.user && order.user.email) || '', templateName: tplName, vars, fallbackSubject: `Order ${order.order_id} confirmed`, fallbackBody: `Hello {{name}},\n\nYour order {{order_id}} has been confirmed. Amount: {{amount}} {{currency}}.\n\nThank you for your purchase.` });
        // After successful payment, clear the cart if we have cartId on order
        try {
          if (order.cartId) {
            const Cart = require('../models/Cart');
            await Cart.deleteOne({ cartId: order.cartId });
            console.log('Cleared cart after successful payment:', order.cartId);
          }
        } catch (clearErr) {
          console.error('Failed to clear cart after payment', clearErr);
        }
      } catch (mailErr) {
        console.error('Failed to send order confirmation email', mailErr);
      }
    }

    return res.json({ success: true, order: order.toObject() });
  } catch (error) {
    console.error('verifyOrder error', error);
    res.status(500).json({ success: false, error: 'Server error', details: error.message });
  }
};

// Admin: list orders
const listOrders = async (req, res) => {
  try {
    const orders = await Order.find({}).sort({ created_at: -1 }).lean();
    res.json({ success: true, orders });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error', details: error.message });
  }
};

// Admin: get single order (accept either Mongo _id or order_id)
const getOrder = async (req, res) => {
  try {
    const id = req.params.id;
    let order = null;
    // Try to find by Mongo _id first when valid
    const mongoose = require('mongoose');
    if (mongoose.Types.ObjectId.isValid(id)) {
      order = await Order.findById(id).lean();
    }
    // Fallback to order_id lookup
    if (!order) {
      order = await Order.findOne({ order_id: id }).lean();
    }
    if (!order) return res.status(404).json({ success: false, error: 'Order not found' });
    res.json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error', details: error.message });
  }
};

// Admin: confirm order (toggle confirmation)
const confirmOrder = async (req, res) => {
  try {
    const id = req.params.id;
    const mongoose = require('mongoose');
    let order = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      order = await Order.findById(id);
    }
    if (!order) {
      order = await Order.findOne({ order_id: id });
    }
    if (!order) return res.status(404).json({ success: false, error: 'Order not found' });
    // set admin confirmation
    order.order_status = 'confirmed';
    if (!order.shipping) order.shipping = {};
    order.shipping.delivery_status = 'confirmed';
    await order.save();
    return res.json({ success: true, order: order.toObject() });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error', details: error.message });
  }
};

module.exports = { createOrder, verifyOrder, myOrders, listOrders, getOrder, confirmOrder };
