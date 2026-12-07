const crypto = require('crypto');
const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  studentId: { type: String, required: true, unique: true, trim: true, maxlength: 32, index: true },
  fullName: { type: String, required: true, trim: true, maxlength: 120 },
  department: { type: String, required: true, trim: true, maxlength: 120 },
  year: { type: Number, required: true, min: 1, max: 12 },
  sex: { type: String, required: true, enum: ['Male', 'Female', 'Other'] },
  age: { type: Number, required: true, min: 1, max: 120 },
  phone: { type: String, trim: true, maxlength: 32, default: '' },
  knownAllergies: { type: [String], default: [] },
  medicalRecordNumber: { type: String, unique: true, trim: true, immutable: true }
}, { timestamps: true, strict: 'throw' });

studentSchema.pre('validate', function generateMedicalRecordNumber() {
  if (!this.medicalRecordNumber) {
    const suffix = crypto.randomBytes(5).toString('hex').toUpperCase();
    this.medicalRecordNumber = `MAU-${new Date().getFullYear()}-${suffix}`;
  }
});

studentSchema.index({ fullName: 1 });

module.exports = mongoose.model('Student', studentSchema);
