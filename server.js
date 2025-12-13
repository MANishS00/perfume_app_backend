require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const mongoose = require('mongoose');
const path = require('path');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));
// Redirect root to /admin so login is the default first page
app.get('/', (req, res) => {
  return res.redirect('/admin');
});
// Serve static assets from the `public` folder so client JS/CSS are available at /app.js, /cart.js, /style.css, etc.
app.use(express.static(path.join(__dirname, 'public')));

// Simple admin cookie-based helper (no JWT)
function _isAdminCookie(req){
  try{
    const cookie = req.headers && req.headers.cookie ? req.headers.cookie : '';
    return cookie.split(';').map(c=>c.trim()).some(kv => kv === 'admin_auth=true');
  }catch(e){ return false; }
}

// Protect admin API routes under /api/admin with a simple cookie check
app.use('/api/admin', (req, res, next) => {
  if (_isAdminCookie(req)) return next();
  return res.status(401).json({ success: false, error: 'Unauthorized - admin login required' });
});

// ✅ FIXED: MongoDB Connection for Atlas (updated syntax)
mongoose.connect(process.env.MONGODB_URI, {
  // Remove the deprecated options
  // useNewUrlParser: true,    // ❌ REMOVE THIS
  // useUnifiedTopology: true, // ❌ REMOVE THIS
  
  // Add these if needed (optional for now):
  serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of 30s
  socketTimeoutMS: 45000, // Close sockets after 45s of inactivity
})
.then(async () => {
  console.log('✅ MongoDB Atlas Connected Successfully!');
  // Seed basic templates if missing
  try {
    const Template = require('./models/Template');
    const defaults = [
      { name: 'auth.signup', subject: 'Your Signup Verification Code', body: 'Hello,\n\nYour verification code is: {{code}}\n\nEnter this code in the app to complete signup. This code expires in 10 minutes.\n\nThanks.' },
      { name: 'auth.login', subject: 'Your Login Verification Code', body: 'Hello,\n\nYour verification code is: {{code}}\n\nEnter this code in the app to complete login. This code expires in 10 minutes.\n\nThanks.' },
      { name: 'order.confirmation', subject: 'Order {{order_id}} Confirmed', body: 'Hello {{name}},\n\nYour order {{order_id}} has been confirmed. Amount: {{amount}} {{currency}}.\n\nThank you for your purchase.' },
        { name: 'site.terms', subject: 'Terms and Conditions', body: 'Terms and Conditions:\n\nWrite your terms here.' },
        { name: 'site.privacy', subject: 'Privacy Policy', body: 'Privacy Policy:\n\nWrite your privacy policy here.' },
        { name: 'site.about', subject: 'About App', body: 'About:\n\nWrite about your app here.' },
        { name: 'site.contact.email', subject: 'Contact Email', body: 'email@example.com' },
        { name: 'site.contact.phone', subject: 'Contact Phone', body: '+1-555-555-5555' }
    ];
    for (const d of defaults) {
      await Template.findOneAndUpdate({ name: d.name }, { $setOnInsert: d }, { upsert: true });
    }
  } catch (e) {
    console.warn('Template seeding skipped:', e && e.message);
  }
  // Developer convenience: detect and drop legacy `mobile` index which may
  // cause E11000 duplicate-key errors when many documents have `mobile: null`.
  // This runs only in non-production environments to avoid unexpected changes
  // in production clusters.
  try {
    if (process.env.NODE_ENV !== 'production') {
      const userColl = mongoose.connection.db.collection('users');
      const idxs = await userColl.indexes();
      const mobileIdx = idxs.find(i => i.key && (i.key.mobile === 1 || i.key.mobile === -1));
      if (mobileIdx) {
        console.log('⚠️ Found legacy mobile index on users:', mobileIdx.name);
        try {
          await userColl.dropIndex(mobileIdx.name);
          console.log('✅ Dropped legacy mobile index to avoid duplicate-key on null values');
        } catch (dropErr) {
          console.warn('Unable to drop mobile index automatically:', dropErr && dropErr.message);
          console.log('You can drop it manually using the provided script at scripts/fix_user_indexes.js');
        }
      }
    }
  } catch (idxErr) {
    console.warn('Index check skipped:', idxErr && idxErr.message);
  }
})
.catch(err => {
  console.log('❌ MongoDB Connection Error:', err.message);
  console.log('💡 Tip: Check your Atlas connection string and network settings');
});

// Import models
const Product = require('./models/Product');
const User = require('./models/User');
const Verification = require('./models/Verification');
const Cart = require('./models/Cart');

// Mount cart routes
app.use('/api/cart', require('./routes/cartRoutes'));

// Public templates (site info) - read-only
app.use('/api/templates', require('./routes/publicTemplateRoutes'));

// Payment pages for WebView
app.use('/pay', require('./routes/paymentRoutes'));

// Routes
app.get('/admin', (req, res) => {
  // If admin cookie present, show admin UI; otherwise show login page
  if (_isAdminCookie(req)) {
    return res.sendFile(path.join(__dirname, 'public', 'index.html'));
  }
  return res.sendFile(path.join(__dirname, 'public', 'admin-login.html'));
});

// Admin login (simple): checks env and sets an httpOnly cookie
app.post('/admin/login', (req, res) => {
  const { email, password } = req.body || {};
  if (email === process.env.ADMIN_EMAIL && password === process.env.ADMIN_PASSWORD) {
    // set a simple admin cookie
    res.cookie('admin_auth', 'true', { httpOnly: true, sameSite: 'lax' });
    return res.json({ success: true });
  }
  return res.status(401).json({ success: false, error: 'Invalid credentials' });
});

// Admin logout
app.post('/admin/logout', (req, res) => {
  res.clearCookie('admin_auth');
  return res.json({ success: true });
});

// Mount auth routes
app.use('/api/auth', require('./routes/authRoutes'));

// Mount checkout route
app.use('/api/checkout', require('./routes/checkoutRoutes'));

// Mount order routes
app.use('/api/orders', require('./routes/orderRoutes'));

// Admin orders
app.use('/api/admin/orders', require('./routes/adminOrderRoutes'));
// Admin users
app.use('/api/admin/users', require('./routes/adminUserRoutes'));
// Admin templates
app.use('/api/admin/templates', require('./routes/adminTemplateRoutes'));

// User profile routes (get/update current user)
app.use('/api/user', require('./routes/userRoutes'));

// Public product endpoints
app.get('/api/products', async (req, res) => {
  try {
    const products = await Product.find({});
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

// Get single product
app.get('/api/products/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json(product);
  } catch (error) {
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

// Admin product endpoints (use controller + upload middleware)
const adminController = require('./controllers/adminController');
const upload = require('./middleware/upload');

app.get('/api/admin/products', adminController.getAllProductsAdmin);
app.post('/api/admin/products', upload.array('images', 5), adminController.addProduct);
app.put('/api/admin/products/:id', adminController.updateProduct);
app.delete('/api/admin/products/:id', adminController.deleteProduct);

// Error handler to catch multer and other errors and return JSON
app.use((err, req, res, next) => {
  console.error('Express error handler:', err && err.message ? err.message : err);
  // Multer errors or custom file-filter errors
  if (err && (err.name === 'MulterError' || (err.message && err.message.toLowerCase().includes('only images')))) {
    return res.status(400).json({ success: false, error: err.message });
  }
  // Generic error
  return res.status(500).json({ success: false, error: 'Server error', details: err ? err.message : '' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📝 Test API at: http://localhost:${PORT}`);
});

// Get all carts (admin) - includes populated product details
app.get('/api/admin/carts', async (req, res) => {
  try {
    const carts = await Cart.find({}).populate('items.product');
    res.json({ success: true, carts });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error', details: error.message });
  }
});