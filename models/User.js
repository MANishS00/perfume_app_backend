const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  firstName: { type: String, trim: true },
  lastName: { type: String, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
   // Make phone indexed but sparse so multiple documents without a phone don't
   // violate a unique/index constraint on null values created previously.
   phone: { type: String, trim: true, index: { sparse: true } },
  shippingAddress: {
    address_line1: { type: String },
    address_line2: { type: String },
    city: { type: String },
    state: { type: String },
    postal_code: { type: String }
  },
  passwordHash: { type: String },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);


