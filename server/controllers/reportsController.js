const Visit = require('../models/Visit');
const Queue = require('../models/Queue');
const Referral = require('../models/Referral');
const HttpError = require('../utils/httpError');

function dateFilter(req) {
  const filter = {};
  if (req.query.from || req.query.to) {
    const range = {};
    if (req.query.from) {
      const from = new Date(req.query.from);
      if (Number.isNaN(from.getTime())) throw new HttpError(400, 'from must be a valid date');
      range.$gte = from;
    }
    if (req.query.to) {
      const to = new Date(req.query.to);
      if (Number.isNaN(to.getTime())) throw new HttpError(400, 'to must be a valid date');
      to.setUTCHours(23, 59, 59, 999);
      range.$lte = to;
    }
    if (range.$gte && range.$lte && range.$gte > range.$lte) {
      throw new HttpError(400, 'from must not be after to');
    }
    filter.visitDate = range;
  }
  return filter;
}

async function opdRegister(req, res) {
  const visits = await Visit.find(dateFilter(req))
    .sort({ visitDate: -1 })
    .populate('student', 'studentId medicalRecordNumber fullName department year sex age')
    .lean();
  res.json({ visits });
}

async function referrals(req, res) {
  const filter = {};
  const range = {};
  if (req.query.from) {
    const from = new Date(req.query.from);
    if (Number.isNaN(from.getTime())) throw new HttpError(400, 'from must be a valid date');
    range.$gte = from;
  }
  if (req.query.to) {
    const to = new Date(req.query.to);
    if (Number.isNaN(to.getTime())) throw new HttpError(400, 'to must be a valid date');
    to.setUTCHours(23, 59, 59, 999);
    range.$lte = to;
  }
  if (Object.keys(range).length) filter.createdAt = range;
  const entries = await Referral.find(filter)
    .sort({ createdAt: -1 })
    .populate({ path: 'visit', populate: { path: 'student', select: 'studentId fullName department' } })
    .populate('referredBy', 'fullName department')
    .lean();
  res.json({ referrals: entries });
}

async function analytics(req, res) {
  const visitFilter = dateFilter(req);
  const visits = await Visit.find(visitFilter).select('_id').lean();
  const visitIds = visits.map(visit => visit._id);
  const [visitTotals, queueMetrics, workload] = await Promise.all([
    Visit.aggregate([
      { $match: visitFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    Queue.aggregate([
      { $match: { visit: { $in: visitIds }, servedAt: { $exists: true } } },
      { $project: { waitMs: { $subtract: ['$servedAt', '$joinedAt'] } } },
      { $group: { _id: null, averageWaitMs: { $avg: '$waitMs' }, servedCount: { $sum: 1 } } }
    ]),
    Queue.aggregate([
      { $match: { visit: { $in: visitIds } } },
      { $group: { _id: '$unit', total: { $sum: 1 }, waiting: { $sum: { $cond: [{ $eq: ['$status', 'waiting'] }, 1, 0] } }, completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } } } },
      { $sort: { _id: 1 } }
    ])
  ]);
  const totals = visitTotals.reduce((result, item) => {
    result[item._id.toLowerCase().replace('-', '_')] = item.count;
    result.total += item.count;
    return result;
  }, { total: 0, waiting: 0, in_progress: 0, completed: 0, referred: 0 });

  res.json({
    metrics: {
      ...totals,
      averageWaitingTimeMinutes: queueMetrics[0] ? Math.round(queueMetrics[0].averageWaitMs / 60000 * 100) / 100 : 0,
      unitWorkload: workload
    }
  });
}

module.exports = { opdRegister, referrals, analytics };
