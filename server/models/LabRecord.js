const mongoose = require('mongoose');

const labRecordSchema = new mongoose.Schema({
  visit: { type: mongoose.Schema.Types.ObjectId, ref: 'Visit', required: true, index: true },
  requestingRoom: { type: String, enum: ['Exam Room', 'Emergency Room'], required: true },
  testsRequested: { type: [String], required: true, validate: values => values.length > 0 },
  status: { type: String, enum: ['Pending', 'Completed'], default: 'Pending', index: true },
  results: { type: String, trim: true, maxlength: 20000, default: '' },
  technician: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true, strict: 'throw' });

module.exports = mongoose.model('LabRecord', labRecordSchema);
