const mongoose = require('mongoose');

const drugStockSchema = new mongoose.Schema({
  drugName: { type: String, required: true, trim: true, maxlength: 160 },
  category: { type: String, required: true, trim: true, maxlength: 120 },
  batchNumber: { type: String, required: true, trim: true, maxlength: 120 },
  quantity: { type: Number, required: true, min: 0, validate: Number.isInteger },
  unit: { type: String, required: true, enum: ['tablets', 'syrups', 'vials', 'capsules', 'bottles', 'units'] },
  expiryDate: { type: Date, required: true, index: true },
  reorderLevel: { type: Number, required: true, min: 0, validate: Number.isInteger, default: 0 }
}, { timestamps: true, strict: 'throw' });

drugStockSchema.index({ drugName: 1, batchNumber: 1 }, { unique: true });
drugStockSchema.index({ quantity: 1, reorderLevel: 1 });

module.exports = mongoose.model('DrugStock', drugStockSchema);
