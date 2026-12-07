const mongoose = require('mongoose');

const consultationSchema = new mongoose.Schema({
  visit: { type: mongoose.Schema.Types.ObjectId, ref: 'Visit', required: true, index: true },
  doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  vitalSigns: {
    temperature: { type: Number, min: 25, max: 45 },
    bp: { type: String, trim: true, maxlength: 20 },
    pulse: { type: Number, min: 0, max: 300 },
    weight: { type: Number, min: 0, max: 500 }
  },
  chiefComplaint: { type: String, required: true, trim: true, maxlength: 2000 },
  diagnosis: { type: String, trim: true, maxlength: 4000, default: '' },
  notes: { type: String, trim: true, maxlength: 10000, default: '' }
}, { timestamps: true, strict: 'throw' });

consultationSchema.index({ visit: 1, createdAt: -1 });

module.exports = mongoose.model('Consultation', consultationSchema);
