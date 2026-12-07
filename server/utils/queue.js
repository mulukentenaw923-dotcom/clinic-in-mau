const Queue = require('../models/Queue');
const QueueCounter = require('../models/QueueCounter');

function dayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

async function enqueue({ visit, student, unit, priority }) {
  const day = dayKey();
  let counter;
  try {
    counter = await QueueCounter.findOneAndUpdate(
      { unit, day },
      { $inc: { sequence: 1 } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
  } catch (error) {
    if (error.code !== 11000) throw error;
    counter = await QueueCounter.findOneAndUpdate(
      { unit, day },
      { $inc: { sequence: 1 } },
      { new: true }
    );
  }

  return Queue.create({
    visit,
    student,
    unit,
    priority,
    queueNumber: counter.sequence,
    queueDay: day,
    joinedAt: new Date()
  });
}

async function closeActiveQueues(visit, io, exceptUnit) {
  const filter = { visit, status: { $in: ['waiting', 'serving'] } };
  if (exceptUnit) filter.unit = { $ne: exceptUnit };
  const active = await Queue.find(filter).lean();
  if (!active.length) return;
  await Queue.updateMany(
    { _id: { $in: active.map(item => item._id) }, status: { $in: ['waiting', 'serving'] } },
    { $set: { status: 'completed' } }
  );
  for (const queueItem of active) {
    io.to(`unit:${queueItem.unit}`).emit('queue:updated', {
      unit: queueItem.unit,
      action: 'completed',
      queueItem: { ...queueItem, status: 'completed' }
    });
  }
}

module.exports = { enqueue, dayKey, closeActiveQueues };
