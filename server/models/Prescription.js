const mongoose = require('mongoose');

const prescriptionSchema = new mongoose.Schema({
  visit: { type: mongoose.Schema.Types.ObjectId, ref: 'Visit', required: true, index: true },
  doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  medicines: [{
    drugName: { type: String, required: true, trim: true, maxlength: 160 },
    dosage: { type: String, required: true, trim: true, maxlength: 120 },
    frequency: { type: String, required: true, trim: true, maxlength: 120 },
    duration: { type: String, required: true, trim: true, maxlength: 120 },
    quantity: { type: Number, required: true, min: 1, validate: Number.isInteger }
  }],
  status: { type: String, enum: ['Pending Dispense', 'Dispensed'], default: 'Pending Dispense', index: true }
}, { timestamps: true, strict: 'throw' });

prescriptionSchema.index({ status: 1, createdAt: 1 });

module.exports = mongoose.model('Prescription', prescriptionSchema);
