require('dotenv').config();
const mongoose = require('mongoose');
const connectDatabase = require('./config/db');
const User = require('./models/User');
const Student = require('./models/Student');

const staff = [
  ['admin', 'System Administrator', 'Administration'],
  ['card_room', 'Card Room Staff', 'Card Room'],
  ['exam_room', 'Exam Room Clinician', 'Exam Room'],
  ['emergency_room', 'Emergency Clinician', 'Emergency Room'],
  ['laboratory', 'Laboratory Technician', 'Laboratory'],
  ['injection_dressing', 'Injection and Dressing Staff', 'Injection & Dressing'],
  ['dispensary', 'Dispensary Pharmacist', 'Dispensary'],
  ['drug_store', 'Drug Store Officer', 'Drug Store'],
  ['clinic_head', 'Clinic Head', 'Clinic Administration']
];

const students = [
  {
    studentId: '1600021',
    fullName: 'Sample Student One',
    department: 'Computer Science',
    year: 2,
    sex: 'Male',
    age: 20,
    phone: '+251900000001',
    knownAllergies: []
  },
  {
    studentId: '1600022',
    fullName: 'Sample Student Two',
    department: 'Nursing',
    year: 3,
    sex: 'Female',
    age: 21,
    phone: '+251900000002',
    knownAllergies: ['Penicillin']
  }
];

async function seed() {
  if (process.env.NODE_ENV === 'production' && !process.env.SEED_PASSWORD) {
    throw new Error('SEED_PASSWORD must be set before seeding in production');
  }
  const password = process.env.SEED_PASSWORD || 'ChangeMe123!';
  if (process.env.NODE_ENV !== 'production') {
    console.warn('Using development seed password; change it immediately after first login.');
  }
  await connectDatabase();

  for (const [role, fullName, department] of staff) {
    const username = `mau_${role}`;
    const existing = await User.findOne({ username });
    if (!existing) {
      await User.create({
        username,
        email: `${role}@clinic.mau.local`,
        password,
        role,
        fullName,
        department
      });
    }
  }
  for (const student of students) {
    const existing = await Student.exists({ studentId: student.studentId });
    if (!existing) await Student.create(student);
  }
  console.log('Seed data is ready. Seeded usernames use mau_<role>.');
}

seed()
  .catch(error => {
    console.error('Seeding failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
