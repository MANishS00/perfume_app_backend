const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  product_id: { type: String },
  name: { type: String },
  quantity: { type: Number, default: 1 },
  price: { type: Number }
});

const paymentSchema = new mongoose.Schema({
  status: { type: String, enum: ['pending','paid','failed'], default: 'pending' },
  method: { type: String },
  transaction_id: { type: String },
  amount: { type: Number },
  currency: { type: String, default: 'USD' },
  paid_at: { type: Date }
});

const shippingSchema = new mongoose.Schema({
  name: { type: String },
  address: { type: String },
  city: { type: String },
  state: { type: String },
  postal_code: { type: String },
  country: { type: String },
  delivery_status: { type: String, default: 'pending' }
});

const orderSchema = new mongoose.Schema({
  cartId: { type: String },
  order_id: { type: String, required: true, unique: true },
  user: {
    user_id: { type: String },
    first_name: { type: String },
    last_name: { type: String },
    email: { type: String },
    phone: { type: String }
  },
  items: { type: [orderItemSchema], default: [] },
  payment: { type: paymentSchema, default: () => ({}) },
  shipping: { type: shippingSchema, default: () => ({}) },
  order_status: { type: String, default: 'created' },
  created_at: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Order', orderSchema);
