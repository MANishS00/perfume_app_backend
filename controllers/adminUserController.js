const User = require('../models/User');

const listUsers = async (req, res) => {
  try {
    const q = req.query.q;
    const filter = {};
    if (q) {
      const re = new RegExp(q, 'i');
      filter.$or = [{ email: re }, { firstName: re }, { lastName: re }, { phone: re }];
    }
    const users = await User.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ success: true, users });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error', details: error.message });
  }
};

const getUser = async (req, res) => {
  try {
    const id = req.params.id;
    const user = await User.findById(id).lean();
    if (!user) return res.status(404).json({ success: false, error: 'User not found' });
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error', details: error.message });
  }
};

module.exports = { listUsers, getUser };
