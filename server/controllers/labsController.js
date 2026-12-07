const Visit = require('../models/Visit');
const Queue = require('../models/Queue');
const LabRecord = require('../models/LabRecord');
const HttpError = require('../utils/httpError');
const { enqueue, closeActiveQueues } = require('../utils/queue');

async function request(req, res) {
  const { visit: visitId, testsRequested } = req.body;
  const visit = await Visit.findById(visitId);
  if (!visit) throw new HttpError(404, 'Visit not found');
  if (['Completed', 'Referred'].includes(visit.status)) throw new HttpError(409, 'Visit is no longer active');
  const requestingRoom = visit.currentLocation === 'Emergency Room' || visit.visitType === 'Emergency'
    ? 'Emergency Room'
    : 'Exam Room';
  if (await LabRecord.exists({ visit: visit._id, status: 'Pending' })) {
    throw new HttpError(409, 'This visit already has a pending lab request');
  }

  const labRecord = await LabRecord.create({ visit: visit._id, requestingRoom, testsRequested });
  try {
    await closeActiveQueues(visit._id, req.app.get('io'));
    const queueItem = await enqueue({
      visit: visit._id,
      student: visit.student,
      unit: 'laboratory',
      priority: visit.visitType === 'Emergency' ? 1 : 2
    });
    visit.currentLocation = 'Laboratory';
    visit.status = 'Waiting';
    await visit.save();
    req.app.get('io').to('unit:laboratory').emit('queue:updated', { unit: 'laboratory', action: 'joined', queueItem });
    return res.status(201).json({ labRecord, queueItem });
  } catch (error) {
    await LabRecord.deleteOne({ _id: labRecord._id });
    throw error;
  }
}

async function submitResult(req, res) {
  const labRecord = await LabRecord.findOneAndUpdate(
    { _id: req.params.id, status: 'Pending' },
    { $set: { results: req.body.results, status: 'Completed', technician: req.user._id } },
    { new: true, runValidators: true }
  );
  if (!labRecord) {
    const exists = await LabRecord.exists({ _id: req.params.id });
    if (!exists) throw new HttpError(404, 'Lab request not found');
    throw new HttpError(409, 'Lab request already has results');
  }

  const labEntries = await Queue.find(
    { visit: labRecord.visit, unit: 'laboratory', status: { $in: ['waiting', 'serving'] } }
  ).lean();
  await Queue.updateMany(
    { visit: labRecord.visit, unit: 'laboratory', status: { $in: ['waiting', 'serving'] } },
    { $set: { status: 'completed' } }
  );
  const visit = await Visit.findById(labRecord.visit);
  if (!visit) throw new HttpError(404, 'Visit not found for lab request');
  const destinationUnit = labRecord.requestingRoom === 'Emergency Room' ? 'emergency_room' : 'exam_room';
  visit.currentLocation = labRecord.requestingRoom;
  visit.status = 'Waiting';
  await visit.save();

  const queueItem = await enqueue({
    visit: visit._id,
    student: visit.student,
    unit: destinationUnit,
    priority: visit.visitType === 'Emergency' ? 1 : 2
  });
  const io = req.app.get('io');
  io.to(`unit:${destinationUnit}`).emit('lab:result', { labRecord, visit: visit._id });
  io.to(`unit:${destinationUnit}`).emit('queue:updated', { unit: destinationUnit, action: 'joined', queueItem });
  for (const queueItem of labEntries) {
    io.to('unit:laboratory').emit('queue:updated', {
      unit: 'laboratory',
      action: 'completed',
      queueItem: { ...queueItem, status: 'completed' }
    });
  }

  res.json({
    labRecord,
    notification: { room: labRecord.requestingRoom, message: 'Lab results are available' },
    queueItem
  });
}

module.exports = { request, submitResult };
