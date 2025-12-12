const Verification = require('../models/Verification');
const User = require('../models/User');
const { sendTemplatedEmail } = require('../utils/mailer');
const jwt = require('jsonwebtoken');

function genCode() {
  // 5-digit numeric code
  return Math.floor(10000 + Math.random() * 90000).toString();
}

exports.requestCode = async (req, res) => {
  try {
    const { email, action } = req.body || {};
    if (!email || !action) return res.status(400).json({ success: false, error: 'email and action required' });
    if (!['signup','login'].includes(action)) return res.status(400).json({ success: false, error: 'invalid action' });

    const code = genCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); 

    await Verification.create({ email: email.toLowerCase(), code, action, expiresAt });

    try {
      await sendTemplatedEmail({
        to: email,
        templateName: action === 'signup' ? 'auth.signup' : 'auth.login',
        vars: { code }
      });
    } catch (e) {
      console.warn('Failed to send code email:', e && e.message);
    }

    return res.json({ success: true, message: 'Code sent' });
  } catch (error) {
    console.error('requestCode error', error);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
};

exports.verifyCode = async (req, res) => {
  try {
    const { email, code, action, tempCartId } = req.body || {};
    if (!email || !code || !action) return res.status(400).json({ success: false, error: 'email, code and action required' });

    const v = await Verification.findOne({ email: email.toLowerCase(), code, action });
    if (!v) return res.status(400).json({ success: false, error: 'Invalid or expired code' });

    await Verification.deleteOne({ _id: v._id });

    let user = await User.findOne({ email: email.toLowerCase() }).lean();
    if (!user) {
      const created = await User.create({ email: email.toLowerCase(), firstName: '', lastName: '' });
      user = created.toObject();
    }

    const secret = process.env.JWT_SECRET || 'changeit';
    const token = jwt.sign({ email: user.email }, secret, { subject: String(user._id), expiresIn: '7d' });

    return res.json({ success: true, token, user, cartId: tempCartId || null });
  } catch (error) {
    console.error('verifyCode error', error);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
};
// const User = require('../models/User');
// const jwt = require('jsonwebtoken');
// const bcrypt = require('bcryptjs');

// // Generate JWT token
// const generateToken = (user) => {
//   return jwt.sign(
//     { id: user._id, email: user.email },
//     process.env.JWT_SECRET || "MY_JWT_SECRET",
//     { expiresIn: "7d" }
//   );
// };
// z
// // ---------------------
// // SIGNUP
// // ---------------------
// exports.signup = async (req, res) => {
//   try {
//     const { email, password } = req.body;

//     if (!email || !password)
//       return res.status(400).json({ success: false, message: "Email & Password are required" });

//     const existing = await User.findOne({ email });
//     if (existing)
//       return res.status(400).json({ success: false, message: "Email already registered" });

//     const hashed = await bcrypt.hash(password, 10);

//     const user = await User.create({
//       email,
//       password: hashed
//     });

//     return res.json({
//       success: true,
//       message: "User Registered Successfully",
//       token: generateToken(user)
//     });

//   } catch (err) {
//     return res.status(500).json({ success: false, message: err.message });
//   }
// };

// // ---------------------
// // LOGIN
// // ---------------------
// exports.login = async (req, res) => {
//   try {
//     const { email, password } = req.body;

//     if (!email || !password)
//       return res.status(400).json({ success: false, message: "Email & Password are required" });

//     const user = await User.findOne({ email });

//     if (!user)
//       return res.status(400).json({ success: false, message: "User not found" });

//     const match = await bcrypt.compare(password, user.password);

//     if (!match)
//       return res.status(400).json({ success: false, message: "Invalid Password" });

//     return res.json({
//       success: true,
//       message: "Login Successful",
//       token: generateToken(user)
//     });

//   } catch (err) {
//     return res.status(500).json({ success: false, message: err.message });
//   }
// };

// // ---------------------
// // GET CURRENT USER DETAILS
// // ---------------------
exports.getUser = async (req, res) => {
  try {
    return res.json({
      success: true,
      user: req.user
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
