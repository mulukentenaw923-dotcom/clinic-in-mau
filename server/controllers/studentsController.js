const Student = require('../models/Student');
const Visit = require('../models/Visit');
const Consultation = require('../models/Consultation');
const LabRecord = require('../models/LabRecord');
const Prescription = require('../models/Prescription');
const Referral = require('../models/Referral');
const HttpError = require('../utils/httpError');

async function create(req, res) {
  const student = await Student.create(req.body);
  res.status(201).json({ student });
}

async function search(req, res) {
  const q = req.query.q.trim();
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const students = await Student.find({
    $or: [
      { studentId: { $regex: escaped, $options: 'i' } },
      { fullName: { $regex: escaped, $options: 'i' } }
    ]
  }).limit(25).sort({ fullName: 1 }).lean();

  const studentIds = students.map(student => student._id);
  const visits = await Visit.find({ student: { $in: studentIds } })
    .sort({ visitDate: -1 })
    .populate('student', 'studentId fullName')
    .lean();
  res.json({ students: students.map(student => ({
    ...student,
    visits: visits.filter(visit => String(visit.student._id) === String(student._id))
  })) });
}

async function getById(req, res) {
  const query = /^[0-9a-fA-F]{24}$/.test(req.params.id)
    ? { _id: req.params.id }
    : { studentId: req.params.id };
  const student = await Student.findOne(query).lean();
  if (!student) throw new HttpError(404, 'Student not found');

  const visits = await Visit.find({ student: student._id }).sort({ visitDate: -1 }).lean();
  const visitIds = visits.map(visit => visit._id);
  const [consultations, labs, prescriptions, referrals] = await Promise.all([
    Consultation.find({ visit: { $in: visitIds } }).populate('doctor', 'fullName department').lean(),
    LabRecord.find({ visit: { $in: visitIds } }).populate('technician', 'fullName').lean(),
    Prescription.find({ visit: { $in: visitIds } }).populate('doctor', 'fullName').lean(),
    Referral.find({ visit: { $in: visitIds } }).populate('referredBy', 'fullName').lean()
  ]);
  const byVisit = records => records.reduce((map, record) => {
    const key = String(record.visit);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(record);
    return map;
  }, new Map());
  const consultationMap = byVisit(consultations);
  const labMap = byVisit(labs);
  const prescriptionMap = byVisit(prescriptions);
  const referralMap = byVisit(referrals);

  res.json({
    student,
    visits: visits.map(visit => ({
      ...visit,
      consultations: consultationMap.get(String(visit._id)) || [],
      labRecords: labMap.get(String(visit._id)) || [],
      prescriptions: prescriptionMap.get(String(visit._id)) || [],
      referrals: referralMap.get(String(visit._id)) || []
    }))
  });
}

module.exports = { create, search, getById };
