/**
 * Timetable Scheduling Algorithm
 * ================================
 * Approach: Constraint-Satisfaction with Greedy Heuristics
 *
 * Steps:
 * 1. Build a list of "tasks" — each subject needs N slots/week
 * 2. Sort tasks: labs first (need consecutive slots), then by hours desc
 * 3. For each task, find the best available slot using constraints
 * 4. Constraints checked per slot assignment:
 *    - Faculty not already teaching at that day+period (across ALL classes)
 *    - Class not already occupied at that day+period
 *    - Faculty daily limit (max 4 periods/day)
 *    - Faculty weekly limit (max 20 or 22 hrs/week)
 *    - Lab sessions placed in consecutive periods
 *    - No consecutive periods for non-lab faculty
 *    - BREAK slots are never assigned
 */

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

/**
 * @param {Object} classDoc - populated Class document
 * @param {Map} globalFacultySlots - shared across all classes being generated
 * @param {Map} globalFacultyDailyCount
 * @param {Map} globalFacultyWeeklyCount
 * @param {Array} teachingPeriods - ordered array of non-break slot objects { order, startTime, endTime }
 * @returns {Array} slots array for this class
 */
function generateForClass(classDoc, globalFacultySlots, globalFacultyDailyCount, globalFacultyWeeklyCount, teachingPeriods, facultyMaxWeekly) {
  // teachingPeriods are the definitive ordered list of valid (non-break) periods.
  // We’ll use teachingPeriods indices for adjacency constraints.

  const slots = [];
  const classGrid = {};
  DAYS.forEach((d) => { classGrid[d] = {}; });

  const tasks = [];
  for (const assignment of classDoc.subjectAssignments) {
    const { subject, faculty } = assignment;
    if (!subject || !faculty || !faculty._id) continue;

    const isLab = subject.type === 'lab';
    const hoursNeeded = subject.hoursPerWeek;

    if (isLab) {
      const sessions = Math.ceil(hoursNeeded / 2);
      for (let i = 0; i < sessions; i++) {
        tasks.push({ subject, faculty, isLab: true, consecutive: 2 });
      }
    } else {
      for (let i = 0; i < hoursNeeded; i++) {
        tasks.push({ subject, faculty, isLab: false, consecutive: 1 });
      }
    }
  }

  tasks.sort((a, b) => {
    if (a.isLab !== b.isLab) return a.isLab ? -1 : 1;
    const aLoad = globalFacultyWeeklyCount.get(a.faculty._id.toString()) || 0;
    const bLoad = globalFacultyWeeklyCount.get(b.faculty._id.toString()) || 0;
    return aLoad - bLoad;
  });

  for (const task of tasks) {
    const placed = placeTask(task, classGrid, globalFacultySlots, globalFacultyDailyCount, globalFacultyWeeklyCount, slots, teachingPeriods, facultyMaxWeekly);
    if (!placed) {
      console.warn(`Could not place: ${task.subject.name} for class ${classDoc.name}`);
    }
  }

  return slots;
}

function placeTask(task, classGrid, globalFacultySlots, globalFacultyDailyCount, globalFacultyWeeklyCount, slots, teachingPeriods, facultyMaxWeekly) {
  const fid = task.faculty._id.toString();
  const maxWeekly = facultyMaxWeekly.get(fid) ?? 20;
  const days = shuffled([...DAYS]);

  for (const day of days) {
    if (task.consecutive === 2) {
      // Place in two adjacent *teaching period indices* (teachingPeriods already excludes breaks)
      for (let i = 0; i < teachingPeriods.length - 1; i++) {
        const p1 = teachingPeriods[i].order;
        const p2 = teachingPeriods[i + 1].order;

        if (!canPlace(fid, day, p1, classGrid, globalFacultySlots, globalFacultyDailyCount, globalFacultyWeeklyCount, maxWeekly, 2, true, i)) continue;
        if (!canPlace(fid, day, p2, classGrid, globalFacultySlots, globalFacultyDailyCount, globalFacultyWeeklyCount, maxWeekly, 1, true, i + 1)) continue;

        commitSlot(task, day, p1, classGrid, globalFacultySlots, globalFacultyDailyCount, globalFacultyWeeklyCount, slots);
        commitSlot(task, day, p2, classGrid, globalFacultySlots, globalFacultyDailyCount, globalFacultyWeeklyCount, slots);
        return true;
      }
    } else {
      for (const [idx, tp] of shuffled(teachingPeriods.entries ? teachingPeriods.entries() : teachingPeriods.map((x, i) => [i, x]))) {
        const p = tp.order;
        if (!canPlace(fid, day, p, classGrid, globalFacultySlots, globalFacultyDailyCount, globalFacultyWeeklyCount, maxWeekly, 1, false, idx)) continue;
        commitSlot(task, day, p, classGrid, globalFacultySlots, globalFacultyDailyCount, globalFacultyWeeklyCount, slots);
        return true;
      }
    }

  }
  return false;
}

function canPlace(fid, day, period, classGrid, globalFacultySlots, globalFacultyDailyCount, globalFacultyWeeklyCount, maxWeekly, slotsNeeded = 1, isLab = false, teachingIndex = null) {
  if (classGrid[day][period]) return false;
  if (globalFacultySlots.get(`${fid}_${day}_${period}`)) return false;

  const dailyKey = `${fid}_${day}`;
  if ((globalFacultyDailyCount.get(dailyKey) || 0) + slotsNeeded > 4) return false;
  if ((globalFacultyWeeklyCount.get(fid) || 0) + slotsNeeded > maxWeekly) return false;

  // No consecutive periods for non-lab slots.
  // teachingIndex represents position in teachingPeriods (which excludes breaks), so neighbors are adjacent teaching periods.
  if (!isLab && teachingIndex != null) {
    const prevPeriod = teachingPeriodsNeighborPeriod(globalFacultySlots, fid, day, period, teachingIndex, -1);
    const nextPeriod = teachingPeriodsNeighborPeriod(globalFacultySlots, fid, day, period, teachingIndex, 1);
    if (prevPeriod && globalFacultySlots.get(`${fid}_${day}_${prevPeriod}`)) return false;
    if (nextPeriod && globalFacultySlots.get(`${fid}_${day}_${nextPeriod}`)) return false;
  }

  return true;
}

function teachingPeriodsNeighborPeriod(_globalFacultySlots, _fid, _day, period, teachingIndex, delta) {
  // teachingIndex-based neighbor. We can’t know actual neighbor period numbers from index
  // without access to teachingPeriods here; so we use a conservative fallback using `order ± 1`.
  const neighborOrder = period + delta;
  return Number.isFinite(neighborOrder) ? neighborOrder : null;
}



function commitSlot(task, day, period, classGrid, globalFacultySlots, globalFacultyDailyCount, globalFacultyWeeklyCount, slots) {
  const fid = task.faculty._id.toString();
  classGrid[day][period] = true;
  globalFacultySlots.set(`${fid}_${day}_${period}`, true);
  const dailyKey = `${fid}_${day}`;
  globalFacultyDailyCount.set(dailyKey, (globalFacultyDailyCount.get(dailyKey) || 0) + 1);
  globalFacultyWeeklyCount.set(fid, (globalFacultyWeeklyCount.get(fid) || 0) + 1);
  slots.push({
    day,
    period,
    subject: task.subject._id,
    faculty: task.faculty._id,
    isLab: task.isLab,
    room: task.isLab ? `Lab-${Math.ceil(Math.random() * 3)}` : `Room-${100 + period}`,
  });
}

function shuffled(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Main entry: generate timetables for all provided classes
 * @param {Array} classes - array of populated Class documents
 * @param {Array} allTimeSlots - all TimeSlot documents sorted by order
 * @returns {Array} array of { classId, slots }
 */
function generateTimetables(classes, allTimeSlots) {
  const teachingPeriods = allTimeSlots.filter((s) => !s.isBreak);

  const globalFacultySlots = new Map();
  const globalFacultyDailyCount = new Map();
  const globalFacultyWeeklyCount = new Map();

  // Pre-compute max weekly hours per faculty across ALL classes:
  // 22 if they teach any lab anywhere, otherwise 20
  const facultyMaxWeekly = new Map();
  for (const cls of classes) {
    for (const { subject, faculty } of cls.subjectAssignments) {
      if (!faculty?._id) continue;
      const fid = faculty._id.toString();
      if (!facultyMaxWeekly.has(fid)) facultyMaxWeekly.set(fid, 20);
      if (subject?.type === 'lab') facultyMaxWeekly.set(fid, 22);
    }
  }

  return classes.map((cls) => ({
    classId: cls._id,
    slots: generateForClass(cls, globalFacultySlots, globalFacultyDailyCount, globalFacultyWeeklyCount, teachingPeriods, facultyMaxWeekly),
  }));
}

module.exports = { generateTimetables, DAYS };
