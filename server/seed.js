const User = require('./models/User');
const Subject = require('./models/Subject');
const Faculty = require('./models/Faculty');
const Class = require('./models/Class');
const TimeSlot = require('./models/TimeSlot');

async function seed() {
  await Promise.all([User.deleteMany(), Subject.deleteMany(), Faculty.deleteMany(), Class.deleteMany()]);

  await User.create({ name: 'Admin', email: 'admin@timetable.com', password: 'admin123' });

  // Create subjects one by one to guarantee _id availability
  const ds     = await Subject.create({ name: 'Data Structures',      code: 'CS201',  type: 'theory', hoursPerWeek: 4 });
  const dsLab  = await Subject.create({ name: 'DS Lab',               code: 'CS201L', type: 'lab',    hoursPerWeek: 2 });
  const dbms   = await Subject.create({ name: 'Database Systems',     code: 'CS301',  type: 'theory', hoursPerWeek: 3 });
  const dbmsLab= await Subject.create({ name: 'DBMS Lab',             code: 'CS301L', type: 'lab',    hoursPerWeek: 2 });
  const os     = await Subject.create({ name: 'Operating Systems',    code: 'CS401',  type: 'theory', hoursPerWeek: 4 });
  const cn     = await Subject.create({ name: 'Computer Networks',    code: 'CS501',  type: 'theory', hoursPerWeek: 3 });
  const cnLab  = await Subject.create({ name: 'Networks Lab',         code: 'CS501L', type: 'lab',    hoursPerWeek: 2 });
  const se     = await Subject.create({ name: 'Software Engineering', code: 'CS601',  type: 'theory', hoursPerWeek: 3 });
  const math   = await Subject.create({ name: 'Mathematics III',      code: 'MA301',  type: 'theory', hoursPerWeek: 4 });
  const eng    = await Subject.create({ name: 'English Communication',code: 'EN101',  type: 'theory', hoursPerWeek: 2 });

  // Create faculty one by one
  const f1 = await Faculty.create({ name: 'Dr. Priya Sharma',   email: 'priya@college.edu',  department: 'CSE',  subjects: [ds._id, dsLab._id],   maxHoursPerWeek: 22 });
  const f2 = await Faculty.create({ name: 'Prof. Rahul Verma',  email: 'rahul@college.edu',  department: 'CSE',  subjects: [dbms._id, dbmsLab._id],maxHoursPerWeek: 22 });
  const f3 = await Faculty.create({ name: 'Dr. Anita Singh',    email: 'anita@college.edu',  department: 'CSE',  subjects: [os._id],               maxHoursPerWeek: 20 });
  const f4 = await Faculty.create({ name: 'Prof. Kiran Patel',  email: 'kiran@college.edu',  department: 'CSE',  subjects: [cn._id, cnLab._id],    maxHoursPerWeek: 22 });
  const f5 = await Faculty.create({ name: 'Dr. Suresh Kumar',   email: 'suresh@college.edu', department: 'CSE',  subjects: [se._id],               maxHoursPerWeek: 20 });
  const f6 = await Faculty.create({ name: 'Prof. Meena Joshi',  email: 'meena@college.edu',  department: 'MATH', subjects: [math._id],             maxHoursPerWeek: 20 });
  const f7 = await Faculty.create({ name: 'Dr. Ravi Nair',      email: 'ravi@college.edu',   department: 'ENG',  subjects: [eng._id],              maxHoursPerWeek: 20 });

  // Verify IDs are real before creating classes
  console.log('Faculty IDs:', f1._id, f2._id, f3._id);

  await Class.create({
    name: 'CSE-A', semester: 3, department: 'CSE',
    subjectAssignments: [
      { subject: ds._id,    faculty: f1._id },
      { subject: dsLab._id, faculty: f1._id },
      { subject: dbms._id,  faculty: f2._id },
      { subject: os._id,    faculty: f3._id },
      { subject: math._id,  faculty: f6._id },
      { subject: eng._id,   faculty: f7._id },
    ],
  });

  await Class.create({
    name: 'CSE-B', semester: 3, department: 'CSE',
    subjectAssignments: [
      { subject: ds._id,      faculty: f1._id },
      { subject: dsLab._id,   faculty: f1._id },
      { subject: dbms._id,    faculty: f2._id },
      { subject: dbmsLab._id, faculty: f2._id },
      { subject: os._id,      faculty: f3._id },
      { subject: math._id,    faculty: f6._id },
    ],
  });

  await Class.create({
    name: 'CSE-C', semester: 5, department: 'CSE',
    subjectAssignments: [
      { subject: cn._id,    faculty: f4._id },
      { subject: cnLab._id, faculty: f4._id },
      { subject: se._id,    faculty: f5._id },
      { subject: os._id,    faculty: f3._id },
      { subject: math._id,  faculty: f6._id },
    ],
  });

  console.log('✅ Seed complete — admin@timetable.com / admin123');
}

module.exports = { run: seed, seedTimeSlots };

async function seedTimeSlots() {
  const defaults = [
    { order: 1,  startTime: '08:00', endTime: '09:00', isBreak: false },
    { order: 2,  startTime: '09:00', endTime: '10:00', isBreak: false },
    { order: 3,  startTime: '10:00', endTime: '11:00', isBreak: false },
    { order: 4,  startTime: '11:00', endTime: '11:15', isBreak: true,  label: 'Short Break' },
    { order: 5,  startTime: '11:15', endTime: '12:15', isBreak: false },
    { order: 6,  startTime: '12:15', endTime: '13:15', isBreak: false },
    { order: 7,  startTime: '13:15', endTime: '14:00', isBreak: true,  label: 'Lunch Break' },
    { order: 8,  startTime: '14:00', endTime: '15:00', isBreak: false },
    { order: 9,  startTime: '15:00', endTime: '16:00', isBreak: false },
  ];
  await TimeSlot.insertMany(defaults);
  console.log('✅ Default time slots seeded');
}

// Allow direct execution: node seed.js
if (require.main === module) {
  require('dotenv').config();
  const mongoose = require('mongoose');
  mongoose.connect(process.env.MONGO_URI)
    .then(seed)
    .then(() => process.exit(0))
    .catch((err) => { console.error(err); process.exit(1); });
}
