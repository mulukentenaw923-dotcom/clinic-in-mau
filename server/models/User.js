const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

const ROLES = [
  'card_room',
  'exam_room',
  'emergency_room',
  'laboratory',
  'injection_dressing',
  'dispensary',
  'drug_store',
  'clinic_head',
  'admin'
];

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, trim: true, lowercase: true },
  email: { type: String, required: true, unique: true, trim: true, lowercase: true },
  password: { type: String, required: true, minlength: 12, select: false },
  role: { type: String, required: true, enum: ROLES, index: true },
  fullName: { type: String, required: true, trim: true, maxlength: 120 },
  department: { type: String, required: true, trim: true, maxlength: 120 },
  isActive: { type: Boolean, default: true, index: true }
}, { timestamps: true, strict: 'throw' });

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.index({ role: 1, isActive: 1 });

module.exports = mongoose.model('User', userSchema);
module.exports.ROLES = ROLES;
