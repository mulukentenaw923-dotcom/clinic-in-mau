const mongoose = require('mongoose');
const Prescription = require('../models/Prescription');
const DrugStock = require('../models/DrugStock');
const Queue = require('../models/Queue');
const Visit = require('../models/Visit');
const HttpError = require('../utils/httpError');

async function pendingPrescriptions(req, res) {
  const prescriptions = await Prescription.find({ status: 'Pending Dispense' })
    .sort({ createdAt: 1 })
    .populate({
      path: 'visit',
      select: 'visitDate visitType currentLocation',
      populate: { path: 'student', select: 'studentId fullName department year' }
    })
    .populate('doctor', 'fullName department')
    .lean();
  res.json({ prescriptions });
}

async function dispense(req, res) {
  const session = await mongoose.startSession();
  let dispensedPrescription;
  try {
    await session.withTransaction(async () => {
      const prescription = await Prescription.findOne({
        _id: req.params.id,
        status: 'Pending Dispense'
      }).session(session);
      if (!prescription) throw new HttpError(404, 'Pending prescription not found');

      for (const medicine of prescription.medicines) {
        let remaining = medicine.quantity;
        const batches = await DrugStock.find({
          drugName: { $regex: `^${medicine.drugName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
          quantity: { $gt: 0 },
          expiryDate: { $gt: new Date() }
        }).sort({ expiryDate: 1, createdAt: 1 }).session(session);

        for (const batch of batches) {
          if (remaining === 0) break;
          const deduction = Math.min(batch.quantity, remaining);
          const updated = await DrugStock.updateOne(
            { _id: batch._id, quantity: { $gte: deduction } },
            { $inc: { quantity: -deduction } },
            { session }
          );
          if (updated.modifiedCount === 1) remaining -= deduction;
        }
        if (remaining > 0) {
          throw new HttpError(409, `Insufficient unexpired stock for ${medicine.drugName}`);
        }
      }

      prescription.status = 'Dispensed';
      await prescription.save({ session });
      await Queue.updateMany(
        { visit: prescription.visit, unit: 'dispensary', status: { $in: ['waiting', 'serving'] } },
        { $set: { status: 'completed' } },
        { session }
      );
      await Visit.updateOne(
        { _id: prescription.visit },
        { $set: { status: 'Completed', currentLocation: 'Completed' } },
        { session }
      );
      dispensedPrescription = prescription;
    });
  } finally {
    await session.endSession();
  }
  req.app.get('io').to('unit:dispensary').emit('queue:updated', {
    unit: 'dispensary',
    action: 'completed',
    visit: dispensedPrescription.visit
  });
  res.json({ prescription: dispensedPrescription });
}

module.exports = { pendingPrescriptions, dispense };
