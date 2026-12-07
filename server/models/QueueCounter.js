const mongoose = require('mongoose');

const queueCounterSchema = new mongoose.Schema({
  unit: { type: String, required: true },
  day: { type: String, required: true },
  sequence: { type: Number, required: true, default: 0 }
}, { timestamps: true, strict: 'throw' });

queueCounterSchema.index({ unit: 1, day: 1 }, { unique: true });

module.exports = mongoose.model('QueueCounter', queueCounterSchema);
