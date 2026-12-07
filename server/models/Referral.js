const mongoose = require('mongoose');

const referralSchema = new mongoose.Schema({
  visit: { type: mongoose.Schema.Types.ObjectId, ref: 'Visit', required: true, index: true },
  referredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  destinationFacility: { type: String, required: true, trim: true, maxlength: 200 },
  reason: { type: String, required: true, trim: true, maxlength: 4000 },
  referralSlipNumber: { type: String, required: true, unique: true, trim: true }
}, { timestamps: true, strict: 'throw' });

referralSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Referral', referralSchema);
