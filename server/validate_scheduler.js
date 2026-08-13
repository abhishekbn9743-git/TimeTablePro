/**
 * Standalone scheduler validation — run with:
 *   node server/validate_scheduler.js
 *
 * Tests against seed data (CSE-A) and validates all required constraints.
 */

'use strict';

const { generateTimetables, DAYS, validateNoInternalGaps } = require('./services/scheduler');

// ── Mock time slots (matches seed.js seedTimeSlots) ──────────────────────────
const allTimeSlots = [
  { order: 1, startTime: '08:00', endTime: '09:00', isBreak: false },
  { order: 2, startTime: '09:00', endTime: '10:00', isBreak: false },
  { order: 3, startTime: '10:00', endTime: '11:00', isBreak: false },
  { order: 4, startTime: '11:00', endTime: '11:15', isBreak: true,  label: 'Short Break' },
  { order: 5, startTime: '11:15', endTime: '12:15', isBreak: false },
  { order: 6, startTime: '12:15', endTime: '13:15', isBreak: false },
  { order: 7, startTime: '13:15', endTime: '14:00', isBreak: true,  label: 'Lunch Break' },
  { order: 8, startTime: '14:00', endTime: '15:00', isBreak: false },
  { order: 9, startTime: '15:00', endTime: '16:00', isBreak: false },
];

// Teaching periods only (orders: 1,2,3,5,6,8,9)
const teachingPeriods = allTimeSlots.filter((s) => !s.isBreak);

// ── Mock IDs ──────────────────────────────────────────────────────────────────
function id(n) {
  return { toString: () => `id_${n}`, _id: { toString: () => `id_${n}` } }._id;
}

// Subjects (matching CSE-A seed)
const ds     = { _id: id('ds'),     name: 'Data Structures',      type: 'theory', hoursPerWeek: 4 };
const dsLab  = { _id: id('dsLab'),  name: 'DS Lab',               type: 'lab',    hoursPerWeek: 2 };
const dbms   = { _id: id('dbms'),   name: 'Database Systems',     type: 'theory', hoursPerWeek: 3 };
const os     = { _id: id('os'),     name: 'Operating Systems',    type: 'theory', hoursPerWeek: 4 };
const math   = { _id: id('math'),   name: 'Mathematics III',      type: 'theory', hoursPerWeek: 4 };
const eng    = { _id: id('eng'),    name: 'English Communication',type: 'theory', hoursPerWeek: 2 };

// Faculty
const f1 = { _id: id('f1'), name: 'Dr. Priya Sharma',  maxHoursPerWeek: 20 };
const f2 = { _id: id('f2'), name: 'Prof. Rahul Verma', maxHoursPerWeek: 20 };
const f3 = { _id: id('f3'), name: 'Dr. Anita Singh',   maxHoursPerWeek: 20 };
const f6 = { _id: id('f6'), name: 'Prof. Meena Joshi', maxHoursPerWeek: 20 };
const f7 = { _id: id('f7'), name: 'Dr. Ravi Nair',     maxHoursPerWeek: 20 };

// CSE-A class (matches seed)
const csea = {
  _id: id('csea'),
  name: 'CSE-A',
  subjectAssignments: [
    { subject: ds,    faculty: f1 },
    { subject: dsLab, faculty: f1 },
    { subject: dbms,  faculty: f2 },
    { subject: os,    faculty: f3 },
    { subject: math,  faculty: f6 },
    { subject: eng,   faculty: f7 },
  ],
};

// ── Run scheduler ─────────────────────────────────────────────────────────────
console.log('\n=== Timetable Scheduler Validation ===\n');

let results;
try {
  results = generateTimetables([csea], allTimeSlots);
  console.log('✅ Scheduler completed without throwing.\n');
} catch (err) {
  console.error('❌ Scheduler threw:', err.message);
  process.exit(1);
}

const { slots } = results[0];

// ── Print timetable ───────────────────────────────────────────────────────────
const orderToSlot = {};
for (const ts of allTimeSlots) orderToSlot[ts.order] = ts;

const subjectName = (sid) => {
  const all = [ds, dsLab, dbms, os, math, eng];
  const s = all.find((x) => x._id.toString() === sid.toString());
  return s ? s.name.padEnd(22) : sid.toString().padEnd(22);
};

console.log('Generated timetable for CSE-A:');
for (const day of DAYS) {
  const daySlots = slots.filter((s) => s.day === day).sort((a, b) => a.period - b.period);
  if (daySlots.length === 0) continue;
  console.log(`  ${day}:`);
  for (const s of daySlots) {
    const ts = orderToSlot[s.period];
    console.log(`    Period ${s.period} (${ts?.startTime}-${ts?.endTime})  ${subjectName(s.subject)}  ${s.isLab ? '[LAB]' : '     '}`);
  }
}

// ── Constraint validation ─────────────────────────────────────────────────────
let passed = 0;
let failed = 0;

function check(label, condition, detail = '') {
  if (condition) {
    console.log(`  ✅ ${label}`);
    passed++;
  } else {
    console.log(`  ❌ ${label}${detail ? ' — ' + detail : ''}`);
    failed++;
  }
}

console.log('\n--- Constraint Checks ---\n');

// 1. Every subject gets exactly its required hours
console.log('1. Subject hour coverage:');
const scheduledBySubject = {};
for (const s of slots) {
  const k = s.subject.toString();
  scheduledBySubject[k] = (scheduledBySubject[k] || 0) + 1;
}
for (const { subject } of csea.subjectAssignments) {
  const sid = subject._id.toString();
  const got = scheduledBySubject[sid] || 0;
  const need = subject.hoursPerWeek;
  check(`  ${subject.name}: need ${need}, got ${got}`, got === need, `got ${got}`);
}

// 2. No subject silently skipped
console.log('\n2. No subject skipped:');
const allScheduled = csea.subjectAssignments.every(({ subject }) =>
  (scheduledBySubject[subject._id.toString()] || 0) > 0
);
check('  All subjects appear in timetable', allScheduled);

// 3 & 4. Faculty weekly ≤ 20, daily ≤ 4
console.log('\n3-4. Faculty load limits:');
const facultyWeekly = {};
const facultyDaily = {};
for (const s of slots) {
  const fid = s.faculty.toString();
  facultyWeekly[fid] = (facultyWeekly[fid] || 0) + 1;
  const dk = `${fid}_${s.day}`;
  facultyDaily[dk] = (facultyDaily[dk] || 0) + 1;
}
const allFaculty = [f1, f2, f3, f6, f7];
for (const f of allFaculty) {
  const fid = f._id.toString();
  const weekly = facultyWeekly[fid] || 0;
  if (weekly === 0) continue;
  check(`  ${f.name} weekly: ${weekly} ≤ 20`, weekly <= 20);
  for (const day of DAYS) {
    const dk = `${fid}_${day}`;
    const daily = facultyDaily[dk] || 0;
    if (daily > 0) check(`  ${f.name} ${day}: ${daily} ≤ 4`, daily <= 4);
  }
}

// 5. No faculty teaches two classes at same time (single class here, trivially true)
console.log('\n5. No faculty double-booking:');
const slotKeys = new Set();
let doubleBooked = false;
for (const s of slots) {
  const key = `${s.faculty}_${s.day}_${s.period}`;
  if (slotKeys.has(key)) { doubleBooked = true; break; }
  slotKeys.add(key);
}
check('  No faculty double-booked', !doubleBooked);

// 6. No classroom conflict (same room, same day, same period)
console.log('\n6. No room conflict:');
const roomKeys = new Set();
let roomConflict = false;
for (const s of slots) {
  const key = `${s.room}_${s.day}_${s.period}`;
  if (roomKeys.has(key)) { roomConflict = true; break; }
  roomKeys.add(key);
}
check('  No room double-booked', !roomConflict);

// 7 & 8. No free periods before first class, no internal gaps
console.log('\n7-8. No free periods / internal gaps:');
const gapFree = validateNoInternalGaps(slots, teachingPeriods);
check('  No internal gaps in any day', gapFree);

// 9. Classes continue to at least 3:00 PM where sufficient hours exist
console.log('\n9. Classes reach 3:00 PM:');
const totalHours = csea.subjectAssignments.reduce((s, a) => s + a.subject.hoursPerWeek, 0);
const hoursPerDay = Math.ceil(totalHours / DAYS.length);
// Only check days that have slots
const daysWithSlots = DAYS.filter((d) => slots.some((s) => s.day === d));
let reaches3pm = true;
for (const day of daysWithSlots) {
  const daySlots = slots.filter((s) => s.day === day);
  const maxOrder = Math.max(...daySlots.map((s) => s.period));
  const maxTs = orderToSlot[maxOrder];
  // 3:00 PM = order 9 starts at 15:00; order 8 ends at 15:00
  // Requirement: last period end time >= 15:00 OR last period start >= 14:00
  const endMinutes = maxTs ? toMinutes(maxTs.endTime) : 0;
  if (endMinutes < 15 * 60 && daySlots.length >= 3) {
    reaches3pm = false;
    console.log(`    ${day}: last period ends ${maxTs?.endTime} (before 15:00)`);
  }
}
check('  Days with ≥3 slots end at or after 15:00', reaches3pm);

// 10. Labs get exactly required hours
console.log('\n10. Lab hours exact:');
const labSid = dsLab._id.toString();
const labGot = scheduledBySubject[labSid] || 0;
check(`  DS Lab: need ${dsLab.hoursPerWeek}, got ${labGot}`, labGot === dsLab.hoursPerWeek);

// 11. No fake/extra hours (total slots = sum of required hours)
console.log('\n11. No extra hours:');
const totalRequired = csea.subjectAssignments.reduce((s, a) => s + a.subject.hoursPerWeek, 0);
check(`  Total slots ${slots.length} === total required ${totalRequired}`, slots.length === totalRequired);

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\n=== Results: ${passed} passed, ${failed} failed ===\n`);
if (failed > 0) process.exit(1);

function toMinutes(t) {
  if (!t) return 0;
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}
