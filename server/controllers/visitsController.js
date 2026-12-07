const crypto = require('crypto');
const Student = require('../models/Student');
const Visit = require('../models/Visit');
const Queue = require('../models/Queue');
const Referral = require('../models/Referral');
const HttpError = require('../utils/httpError');
const { enqueue, closeActiveQueues } = require('../utils/queue');

const unitLocations = {
  exam_room: 'Exam Room',
  emergency_room: 'Emergency Room',
  laboratory: 'Laboratory',
  injection_dressing: 'Injection & Dressing',
  dispensary: 'Dispensary'
};

async function checkIn(req, res) {
  const { studentId, emergency = false } = req.body;
  if (typeof emergency !== 'boolean') throw new HttpError(400, 'emergency must be a boolean');
  const student = await Student.findOne({ studentId: String(studentId).trim() });
  if (!student) throw new HttpError(404, 'Student not found; register the student first');

  const unit = emergency ? 'emergency_room' : 'exam_room';
  const visit = await Visit.create({
    student: student._id,
    visitType: emergency ? 'Emergency' : 'Normal',
    currentLocation: unitLocations[unit],
    status: 'Waiting'
  });
  try {
    const queueItem = await enqueue({ visit: visit._id, student: student._id, unit, priority: emergency ? 1 : 2 });
    const io = req.app.get('io');
    io.to(`unit:${unit}`).emit('queue:updated', { unit, action: 'joined', queueItem });
    res.status(201).json({ visit, queueItem });
  } catch (error) {
    await Visit.deleteOne({ _id: visit._id });
    throw error;
  }
}

async function routeVisit(req, res) {
  const { unit, destinationFacility, reason } = req.body;
  const visit = await Visit.findById(req.params.id);
  if (!visit) throw new HttpError(404, 'Visit not found');
  if (['Completed', 'Referred'].includes(visit.status)) {
    throw new HttpError(409, `Cannot route a ${visit.status.toLowerCase()} visit`);
  }

  if (unit === 'referral') {
    if (!destinationFacility || !reason) {
      throw new HttpError(400, 'destinationFacility and reason are required for referrals');
    }
    const referral = await Referral.create({
      visit: visit._id,
      referredBy: req.user._id,
      destinationFacility,
      reason,
      referralSlipNumber: `MAU-REF-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`
    });
    await closeActiveQueues(visit._id, req.app.get('io'));
    visit.currentLocation = 'Completed';
    visit.status = 'Referred';
    await visit.save();
    return res.status(201).json({ visit, referral });
  }

  if (!unitLocations[unit]) throw new HttpError(400, 'Unsupported destination unit');
  if (await Queue.exists({
    visit: visit._id,
    unit,
    status: { $in: ['waiting', 'serving'] }
  })) {
    throw new HttpError(409, 'Visit already has an active queue entry for this unit');
  }
  const queueItem = await enqueue({
    visit: visit._id,
    student: visit.student,
    unit,
    priority: visit.visitType === 'Emergency' ? 1 : 2
  });
  await closeActiveQueues(visit._id, req.app.get('io'), unit);
  visit.currentLocation = unitLocations[unit];
  visit.status = 'Waiting';
  await visit.save();
  req.app.get('io').to(`unit:${unit}`).emit('queue:updated', { unit, action: 'joined', queueItem });
  return res.status(201).json({ visit, queueItem });
}

module.exports = { checkIn, routeVisit };
