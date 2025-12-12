const mongoose = require('mongoose');

const verificationSchema = new mongoose.Schema({
  email: { type: String, required: true, lowercase: true, trim: true },
  code: { type: String, required: true },
  action: { type: String, enum: ['signup','login'], required: true },
  payload: { type: Object },  
  expiresAt: { type: Date, required: true }
}, { timestamps: true });

verificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('Verification', verificationSchema);
