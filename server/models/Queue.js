const mongoose = require('mongoose');

const queueSchema = new mongoose.Schema({
  visit: { type: mongoose.Schema.Types.ObjectId, ref: 'Visit', required: true, index: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
  unit: {
    type: String,
    enum: ['exam_room', 'emergency_room', 'laboratory', 'injection_dressing', 'dispensary'],
    required: true,
  },
  priority: { type: Number, enum: [1, 2], required: true, default: 2, index: true },
  queueNumber: { type: Number, required: true, min: 1 },
  queueDay: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  status: { type: String, enum: ['waiting', 'serving', 'completed', 'skipped'], default: 'waiting', index: true },
  joinedAt: { type: Date, required: true, default: Date.now },
  servedAt: { type: Date }
}, { timestamps: true, strict: 'throw' });

queueSchema.index({ unit: 1, status: 1, priority: 1, joinedAt: 1 });
queueSchema.index({ unit: 1, queueDay: 1, queueNumber: 1 }, { unique: true });
queueSchema.index(
  { unit: 1 },
  { unique: true, partialFilterExpression: { status: 'serving' } }
);

module.exports = mongoose.model('Queue', queueSchema);
