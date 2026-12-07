const mongoose = require('mongoose');

const visitSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
  visitDate: { type: Date, required: true, default: Date.now, index: true },
  visitType: { type: String, enum: ['Normal', 'Emergency'], required: true },
  currentLocation: {
    type: String,
    enum: [
      'Card Room',
      'Exam Room',
      'Emergency Room',
      'Laboratory',
      'Injection & Dressing',
      'Dispensary',
      'Completed'
    ],
    required: true
  },
  status: { type: String, enum: ['Waiting', 'In-Progress', 'Completed', 'Referred'], default: 'Waiting', index: true }
}, { timestamps: true, strict: 'throw' });

visitSchema.index({ student: 1, createdAt: -1 });
visitSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Visit', visitSchema);
