const Queue = require('../models/Queue');
const Visit = require('../models/Visit');
const HttpError = require('../utils/httpError');
const { dayKey } = require('../utils/queue');

const UNITS = ['exam_room', 'emergency_room', 'laboratory', 'injection_dressing', 'dispensary'];

async function list(req, res) {
  const { unit } = req.query;
  if (!UNITS.includes(unit)) throw new HttpError(400, 'A valid unit query parameter is required');

  const queue = await Queue.find({
    unit,
    status: { $in: ['waiting', 'serving'] },
    queueDay: dayKey()
  })
    .sort({ status: 1, priority: 1, joinedAt: 1 })
    .populate('student', 'studentId fullName department year sex')
    .populate('visit', 'visitType currentLocation status')
    .lean();
  res.json({ queue });
}

async function next(req, res) {
  const queueItem = await Queue.findById(req.params.id);
  if (!queueItem) throw new HttpError(404, 'Queue item not found');
  if (queueItem.status !== 'waiting') throw new HttpError(409, 'Only waiting queue items can be called');
  if (await Queue.exists({ unit: queueItem.unit, status: 'serving' })) {
    throw new HttpError(409, 'A patient is already being served in this unit');
  }
  const firstWaiting = await Queue.findOne({ unit: queueItem.unit, status: 'waiting' })
    .sort({ priority: 1, joinedAt: 1, _id: 1 })
    .select('_id');
  if (!firstWaiting || !firstWaiting._id.equals(queueItem._id)) {
    throw new HttpError(409, 'Call the highest-priority waiting patient first');
  }

  const claimed = await Queue.findOneAndUpdate(
    { _id: queueItem._id, status: 'waiting' },
    { $set: { status: 'serving', servedAt: new Date() } },
    { new: true }
  ).populate('student', 'studentId fullName');
  if (!claimed) throw new HttpError(409, 'Queue item is no longer waiting');

  await Visit.updateOne({ _id: claimed.visit, status: 'Waiting' }, { $set: { status: 'In-Progress' } });
  req.app.get('io').to(`unit:${claimed.unit}`).emit('queue:updated', { unit: claimed.unit, action: 'serving', queueItem: claimed });
  res.json({ queueItem: claimed });
}

async function updateStatus(req, res) {
  const { status } = req.body;
  if (!['serving', 'completed'].includes(status)) {
    throw new HttpError(400, 'status must be serving or completed');
  }
  const queueItem = await Queue.findById(req.params.id);
  if (!queueItem) throw new HttpError(404, 'Queue item not found');

  if (status === 'serving') {
    if (queueItem.status !== 'waiting') throw new HttpError(409, 'Only waiting items can start serving');
    if (await Queue.exists({ unit: queueItem.unit, status: 'serving' })) {
      throw new HttpError(409, 'A patient is already being served in this unit');
    }
    const firstWaiting = await Queue.findOne({ unit: queueItem.unit, status: 'waiting' })
      .sort({ priority: 1, joinedAt: 1, _id: 1 })
      .select('_id');
    if (!firstWaiting || !firstWaiting._id.equals(queueItem._id)) {
      throw new HttpError(409, 'Call the highest-priority waiting patient first');
    }
  } else if (queueItem.status !== 'serving') {
    throw new HttpError(409, 'Only serving items can be completed');
  }

  queueItem.status = status;
  if (status === 'serving') queueItem.servedAt = new Date();
  await queueItem.save();
  if (status === 'serving') {
    await Visit.updateOne({ _id: queueItem.visit }, { $set: { status: 'In-Progress' } });
  }
  req.app.get('io').to(`unit:${queueItem.unit}`).emit('queue:updated', { unit: queueItem.unit, action: status, queueItem });
  res.json({ queueItem });
}

module.exports = { list, next, updateStatus };
