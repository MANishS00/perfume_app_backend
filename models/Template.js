const mongoose = require('mongoose');

const templateSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  subject: { type: String },
  body: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Template', templateSchema);
