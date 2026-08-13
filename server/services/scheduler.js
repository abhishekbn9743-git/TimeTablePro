/**
 * Timetable Scheduling Algorithm
 * ================================
 * Approach: Constraint-Satisfaction with Backtracking
 *
 * Key design decisions:
 * - Labs: scheduled as a single consecutive block of N periods on one day
 * - Theory: scheduled 1 period per day, spread across days
 * - Tasks sorted: labs first, then by hours descending (most constrained first)
 * - Backtracking fully restores ALL state on rollback
 * - Gap validation uses teaching-slot index adjacency, not raw order numbers
 */

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function toMinutes(time24) {
  if (!time24) return 0;
  const [h, m] = time24.split(':').map(Number);
  return h * 60 + m;
}

/**
 * Returns the teaching-slot index (0-based into teachingPeriods array) of the
 * last slot whose startTime is <= 15:00. Classes must reach at least this index.
 */
function getCutoffIndex(teachingPeriods) {
  const cutoff = 15 * 60; // 15:00
  let idx = -1;
  for (let i = 0; i < teachingPeriods.length; i++) {
    if (toMinutes(teachingPeriods[i].startTime) <= cutoff) idx = i;
  }
  return idx; // -1 means no cutoff applies
}

/**
 * Build task list. Each task represents one "placement unit":
 * - Lab subject  → one task, blockSize = hoursPerWeek (all consecutive on one day)
 * - Theory subject → one task per required hour (blockSize = 1, placed on different days)
 */
function buildTasks(classDoc) {
  const tasks = [];
  for (const assignment of classDoc.subjectAssignments) {
    const { subject, faculty } = assignment;
    if (!subject || !faculty?._id) continue;
    const hours = Number(subject.hoursPerWeek) || 0;
    if (hours <= 0) continue;

    if (subject.type === 'lab') {
      // One task: place all lab hours consecutively on a single day
      tasks.push({ subject, faculty, isLab: true, blockSize: hours });
    } else {
      // One task per hour: each placed individually (1 period per day)
      for (let i = 0; i < hours; i++) {
        tasks.push({ subject, faculty, isLab: false, blockSize: 1 });
      }
    }
  }

  // Sort: labs first (need consecutive slots → harder to place), then by blockSize desc
  tasks.sort((a, b) => {
    if (a.isLab !== b.isLab) return a.isLab ? -1 : 1;
    return b.blockSize - a.blockSize;
  });

  return tasks;
}

/**
 * Check whether `blockSize` consecutive teaching slots starting at `tpIndex`
 * can be placed for faculty `fid` on `day`.
 *
 * `alreadyCommittedToday` = number of periods already committed for this faculty
 * on this day WITHIN the current block being evaluated (for multi-period labs).
 */
function canPlaceBlock(fid, day, tpIndex, blockSize, teachingPeriods,
  classGrid, globalFacultySlots, globalFacultyDailyCount, globalFacultyWeeklyCount, maxWeekly) {

  if (tpIndex + blockSize > teachingPeriods.length) return false;

  const dailyKey = `${fid}_${day}`;
  const currentDaily = globalFacultyDailyCount.get(dailyKey) || 0;
  const currentWeekly = globalFacultyWeeklyCount.get(fid) || 0;

  if (currentDaily + blockSize > 4) return false;
  if (currentWeekly + blockSize > maxWeekly) return false;

  // Verify each period in the block is free and consecutive in index
  for (let offset = 0; offset < blockSize; offset++) {
    const tp = teachingPeriods[tpIndex + offset];
    if (!tp) return false;
    const order = tp.order;
    if (classGrid[day][order]) return false;
    if (globalFacultySlots.has(`${fid}_${day}_${order}`)) return false;
  }

  return true;
}

function commitBlock(task, day, tpIndex, blockSize, teachingPeriods,
  classGrid, globalFacultySlots, globalFacultyDailyCount, globalFacultyWeeklyCount, slots) {

  const fid = task.faculty._id.toString();
  const dailyKey = `${fid}_${day}`;
  const committed = [];

  for (let offset = 0; offset < blockSize; offset++) {
    const tp = teachingPeriods[tpIndex + offset];
    const order = tp.order;

    classGrid[day][order] = true;
    globalFacultySlots.set(`${fid}_${day}_${order}`, true);
    globalFacultyDailyCount.set(dailyKey, (globalFacultyDailyCount.get(dailyKey) || 0) + 1);
    globalFacultyWeeklyCount.set(fid, (globalFacultyWeeklyCount.get(fid) || 0) + 1);

    const slot = {
      day,
      period: order,
      subject: task.subject._id,
      faculty: task.faculty._id,
      isLab: task.isLab,
      room: task.isLab ? `Lab-${Math.ceil(Math.random() * 3)}` : `Room-${100 + order}`,
    };
    slots.push(slot);
    committed.push({ order, slotRef: slot });
  }

  return committed;
}

function rollbackBlock(task, day, committed,
  classGrid, globalFacultySlots, globalFacultyDailyCount, globalFacultyWeeklyCount, slots) {

  const fid = task.faculty._id.toString();
  const dailyKey = `${fid}_${day}`;

  for (const { order, slotRef } of committed) {
    delete classGrid[day][order];
    globalFacultySlots.delete(`${fid}_${day}_${order}`);

    const d = (globalFacultyDailyCount.get(dailyKey) || 1) - 1;
    if (d <= 0) globalFacultyDailyCount.delete(dailyKey);
    else globalFacultyDailyCount.set(dailyKey, d);

    const w = (globalFacultyWeeklyCount.get(fid) || 1) - 1;
    if (w <= 0) globalFacultyWeeklyCount.delete(fid);
    else globalFacultyWeeklyCount.set(fid, w);

    const idx = slots.indexOf(slotRef);
    if (idx !== -1) slots.splice(idx, 1);
  }
}

/**
 * Score a candidate placement. Lower = better.
 *
 * Goals (in priority order):
 * 1. The block's last teaching-slot index must reach cutoffIndex (3 PM).
 *    If the day already has slots, the combined last index must reach cutoff.
 * 2. Prefer days that already have slots (pack days, avoid spreading thin).
 * 3. Within a day, prefer the placement that makes the day's block end latest
 *    (push toward 3 PM).
 */
function scoreCandidate(day, tpIndex, blockSize, teachingPeriods, classGrid, cutoffIndex) {
  const existingOrders = Object.keys(classGrid[day]).map(Number).sort((a, b) => a - b);
  const lastTpIndex = tpIndex + blockSize - 1; // index of last new slot

  // Compute what the day's last teaching-index will be after this placement
  let dayLastIndex = lastTpIndex;
  if (existingOrders.length > 0) {
    const existingIndices = existingOrders.map((o) =>
      teachingPeriods.findIndex((tp) => tp.order === o)
    );
    dayLastIndex = Math.max(dayLastIndex, ...existingIndices);
  }

  // Heavy penalty if the day won't reach cutoff (only when day has enough slots to matter)
  const totalDaySlots = existingOrders.length + blockSize;
  const cutoffPenalty = (cutoffIndex >= 0 && dayLastIndex < cutoffIndex && totalDaySlots >= 3) ? 1000 : 0;

  // Prefer days that already have slots (pack them; avoid spreading across all days)
  const packingScore = existingOrders.length === 0 ? 200 : 0;

  // Within a day, prefer placements that end later (closer to / past cutoff)
  // Negate lastTpIndex so higher index = lower score
  const latenessScore = (teachingPeriods.length - 1 - dayLastIndex) * 10;

  return cutoffPenalty + packingScore + latenessScore;
}

function generateForClass(classDoc, globalFacultySlots, globalFacultyDailyCount,
  globalFacultyWeeklyCount, teachingPeriods, facultyMaxWeekly) {

  const slots = [];
  const classGrid = {};
  DAYS.forEach((d) => { classGrid[d] = {}; });

  const tasks = buildTasks(classDoc);
  const cutoffIndex = getCutoffIndex(teachingPeriods);

  // For theory tasks of the same subject, track which days are already used
  // so we don't place two periods of the same subject on the same day.
  // Key: subjectId → Set of days used
  const subjectDaysUsed = {};

  const backtrack = (taskIndex) => {
    if (taskIndex >= tasks.length) return true;

    const task = tasks[taskIndex];
    const fid = task.faculty._id.toString();
    const subjectId = task.subject._id.toString();
    const maxWeekly = facultyMaxWeekly.get(fid) ?? 20;

    if (!subjectDaysUsed[subjectId]) subjectDaysUsed[subjectId] = new Set();
    const usedDays = subjectDaysUsed[subjectId];

    const candidates = [];

    for (const day of DAYS) {
      // For theory (blockSize=1): don't place same subject twice on same day
      if (!task.isLab && usedDays.has(day)) continue;

      for (let tpIndex = 0; tpIndex <= teachingPeriods.length - task.blockSize; tpIndex++) {
        if (!canPlaceBlock(fid, day, tpIndex, task.blockSize, teachingPeriods,
          classGrid, globalFacultySlots, globalFacultyDailyCount, globalFacultyWeeklyCount, maxWeekly)) {
          continue;
        }

        // For theory: ensure no gap would be created.
        // The new period must be immediately adjacent (by teaching index) to the
        // existing contiguous block on that day — either extending it forward or
        // starting a fresh day.
        if (!task.isLab) {
          const dayOrders = Object.keys(classGrid[day]).map(Number).sort((a, b) => a - b);
          if (dayOrders.length > 0) {
            // Find the teaching indices of existing slots
            const existingIndices = dayOrders.map((o) =>
              teachingPeriods.findIndex((tp) => tp.order === o)
            ).sort((a, b) => a - b);
            const minIdx = existingIndices[0];
            const maxIdx = existingIndices[existingIndices.length - 1];
            // New slot must be immediately before minIdx or immediately after maxIdx
            const adjacentBefore = tpIndex === minIdx - 1;
            const adjacentAfter  = tpIndex === maxIdx + 1;
            if (!adjacentBefore && !adjacentAfter) continue;
          }
        }

        const score = scoreCandidate(day, tpIndex, task.blockSize, teachingPeriods, classGrid, cutoffIndex);
        candidates.push({ day, tpIndex, score });
      }
    }

    candidates.sort((a, b) => a.score - b.score || DAYS.indexOf(a.day) - DAYS.indexOf(b.day));

    for (const { day, tpIndex } of candidates) {
      if (!task.isLab) usedDays.add(day);

      const committed = commitBlock(task, day, tpIndex, task.blockSize, teachingPeriods,
        classGrid, globalFacultySlots, globalFacultyDailyCount, globalFacultyWeeklyCount, slots);

      if (backtrack(taskIndex + 1)) return true;

      rollbackBlock(task, day, committed,
        classGrid, globalFacultySlots, globalFacultyDailyCount, globalFacultyWeeklyCount, slots);

      if (!task.isLab) usedDays.delete(day);
    }

    return false;
  };

  if (!backtrack(0)) {
    throw new Error(`Unable to schedule all required hours for class ${classDoc.name}. A hard constraint prevented placement.`);
  }

  // ── Post-generation validation ──────────────────────────────────────────────

  // 1. No internal gaps
  if (!validateNoInternalGaps(slots, teachingPeriods)) {
    throw new Error(`Internal free periods detected for class ${classDoc.name}`);
  }

  // 2. Every subject fully scheduled
  const requiredBySubject = {};
  for (const a of classDoc.subjectAssignments) {
    const sid = a.subject?._id?.toString();
    if (sid) requiredBySubject[sid] = Number(a.subject.hoursPerWeek) || 0;
  }
  const scheduledBySubject = {};
  for (const s of slots) {
    const k = s.subject?.toString();
    if (k) scheduledBySubject[k] = (scheduledBySubject[k] || 0) + 1;
  }
  for (const [sid, expected] of Object.entries(requiredBySubject)) {
    const actual = scheduledBySubject[sid] || 0;
    if (actual < expected) {
      throw new Error(`Subject ${sid} under-scheduled for ${classDoc.name}: need ${expected}, got ${actual}`);
    }
  }

  return slots;
}

/**
 * Validate that each day's scheduled periods form a contiguous block
 * (no internal gaps). Uses teaching-slot index adjacency, NOT raw order numbers,
 * because break slots create gaps in the order sequence.
 */
function validateNoInternalGaps(slots, teachingPeriods) {
  if (!Array.isArray(slots) || slots.length === 0) return true;

  // Build order → teaching index map
  const orderToIndex = new Map();
  teachingPeriods.forEach((tp, i) => orderToIndex.set(tp.order, i));

  const byDay = {};
  for (const slot of slots) {
    if (!slot?.day || typeof slot.period !== 'number') return false;
    if (!byDay[slot.day]) byDay[slot.day] = [];
    byDay[slot.day].push(slot.period);
  }

  for (const day of DAYS) {
    const orders = [...new Set(byDay[day] || [])].sort((a, b) => a - b);
    if (orders.length <= 1) continue;

    const indices = orders.map((o) => orderToIndex.get(o));
    if (indices.some((i) => i === undefined)) return false;

    for (let i = 1; i < indices.length; i++) {
      if (indices[i] - indices[i - 1] !== 1) return false;
    }
  }

  return true;
}

/**
 * Main entry: generate timetables for all provided classes.
 */
function generateTimetables(classes, allTimeSlots) {
  const teachingPeriods = allTimeSlots.filter((s) => !s.isBreak);

  const globalFacultySlots = new Map();
  const globalFacultyDailyCount = new Map();
  const globalFacultyWeeklyCount = new Map();

  const facultyMaxWeekly = new Map();
  for (const cls of classes) {
    for (const { faculty } of cls.subjectAssignments) {
      if (!faculty?._id) continue;
      const fid = faculty._id.toString();
      const configured = Number(faculty.maxHoursPerWeek) || 20;
      facultyMaxWeekly.set(fid, Math.min(configured, 20));
    }
  }

  return classes.map((cls) => ({
    classId: cls._id,
    slots: generateForClass(cls, globalFacultySlots, globalFacultyDailyCount,
      globalFacultyWeeklyCount, teachingPeriods, facultyMaxWeekly),
  }));
}

module.exports = { generateTimetables, DAYS, validateNoInternalGaps };
