const jwt = require('jsonwebtoken');
const User = require('../models/User');

function getTokenFromHeader(req) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  return auth.split(' ')[1];
}

const getProfile = async (req, res) => {
  try {
    const token = getTokenFromHeader(req);
    if (!token) return res.status(401).json({ success: false, error: 'Unauthorized' });
    const secret = process.env.JWT_SECRET || 'changeit';
    let payload;
    try {
      payload = jwt.verify(token, secret);
    } catch (e) {
      return res.status(401).json({ success: false, error: 'Invalid token' });
    }
    const user = await User.findById(payload.sub).lean();
    if (!user) return res.status(404).json({ success: false, error: 'User not found' });
    return res.json({ success: true, user: { id: user._id, email: user.email, firstName: user.firstName || '', lastName: user.lastName || '', phone: user.phone || '', shippingAddress: user.shippingAddress || {} } });
  } catch (error) {
    console.error('getProfile error', error);
    return res.status(500).json({ success: false, error: 'Server error', details: error.message });
  }
};

const updateProfile = async (req, res) => {
  try {
    const token = getTokenFromHeader(req);
    if (!token) return res.status(401).json({ success: false, error: 'Unauthorized' });
    const secret = process.env.JWT_SECRET || 'changeit';
    let payload;
    try {
      payload = jwt.verify(token, secret);
    } catch (e) {
      return res.status(401).json({ success: false, error: 'Invalid token' });
    }

    const user = await User.findById(payload.sub);
    if (!user) return res.status(404).json({ success: false, error: 'User not found' });

    if (req.body.email && req.body.email !== user.email) {
      return res.status(400).json({ success: false, error: 'Email cannot be changed' });
    }

    const { firstName, lastName, phone, shippingAddress } = req.body;
    if (typeof firstName === 'string') user.firstName = firstName;
    if (typeof lastName === 'string') user.lastName = lastName;
    if (typeof phone === 'string') user.phone = phone;
    if (shippingAddress && typeof shippingAddress === 'object') {
      user.shippingAddress = { ...(user.shippingAddress || {}), ...shippingAddress };
    }

    await user.save();

    return res.json({ success: true, user: { id: user._id, email: user.email, firstName: user.firstName || '', lastName: user.lastName || '', phone: user.phone || '', shippingAddress: user.shippingAddress || {} } });
  } catch (error) {
    console.error('updateProfile error', error);
    return res.status(500).json({ success: false, error: 'Server error', details: error.message });
  }
};

module.exports = { getProfile, updateProfile };
