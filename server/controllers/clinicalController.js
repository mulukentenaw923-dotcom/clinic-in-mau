const Visit = require('../models/Visit');
const Consultation = require('../models/Consultation');
const Prescription = require('../models/Prescription');
const HttpError = require('../utils/httpError');
const { enqueue, closeActiveQueues } = require('../utils/queue');

async function saveConsultation(req, res) {
  const { visit: visitId, vitalSigns, chiefComplaint, diagnosis, notes, medicines } = req.body;
  const visit = await Visit.findById(visitId);
  if (!visit) throw new HttpError(404, 'Visit not found');
  if (['Completed', 'Referred'].includes(visit.status)) throw new HttpError(409, 'Visit is no longer active');

  const consultation = await Consultation.create({
    visit: visit._id,
    doctor: req.user._id,
    vitalSigns,
    chiefComplaint,
    diagnosis,
    notes
  });
  await closeActiveQueues(visit._id, req.app.get('io'));

  let prescription;
  if (Array.isArray(medicines) && medicines.length > 0) {
    prescription = await Prescription.create({
      visit: visit._id,
      doctor: req.user._id,
      medicines
    });
    visit.currentLocation = 'Dispensary';
    visit.status = 'Waiting';
    await visit.save();
    const queueItem = await enqueue({
      visit: visit._id,
      student: visit.student,
      unit: 'dispensary',
      priority: visit.visitType === 'Emergency' ? 1 : 2
    });
    req.app.get('io').to('unit:dispensary').emit('queue:updated', { unit: 'dispensary', action: 'joined', queueItem });
  } else {
    visit.status = 'In-Progress';
    await visit.save();
  }

  res.status(201).json({ consultation, ...(prescription ? { prescription } : {}) });
}

module.exports = { saveConsultation };
