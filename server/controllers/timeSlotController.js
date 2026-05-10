const mongoose = require('mongoose');
const TimeSlot = require('../models/TimeSlot');

const toMinutes = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

function validateSlots(slots) {
  // Must have at least one non-break slot
  if (!slots.some((s) => !s.isBreak)) return 'At least one non-break slot is required';

  // Check chronological order and no overlaps
  for (let i = 0; i < slots.length; i++) {
    if (toMinutes(slots[i].startTime) >= toMinutes(slots[i].endTime))
      return `Slot ${i + 1}: start time must be before end time`;
    if (i > 0 && toMinutes(slots[i].startTime) < toMinutes(slots[i - 1].endTime))
      return `Slot ${i + 1} overlaps with slot ${i}`;
  }
  return null;
}

exports.getAll = async (_, res) => {
  try {
    res.json(await TimeSlot.find().sort({ order: 1 }));
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.bulkUpdate = async (req, res) => {
  let session;
  try {
    session = await TimeSlot.startSession();
    session.startTransaction();

    const slots = req.body; // array of { startTime, endTime, isBreak, label }
    if (!Array.isArray(slots) || slots.length === 0) {
      return res.status(400).json({ message: 'Slots array required' });
    }


    // Assign order by array position
    const normalized = slots.map((s, i) => ({
      ...s,
      order: i + 1,
      startTime: s.startTime,
      endTime: s.endTime,
      isBreak: !!s.isBreak,
      label: s.label,
    }));

    const err = validateSlots(normalized);
    if (err) return res.status(400).json({ message: err });

    // Atomic replace using transaction
    await TimeSlot.deleteMany({}, { session });
    const saved = await TimeSlot.insertMany(normalized, { session });

    await session.commitTransaction();
    res.json(saved);
  } catch (err) {
    if (session) {
      try { await session.abortTransaction(); } catch (e) {}
    }
    res.status(400).json({ message: err.message });
  } finally {
    if (session) session.endSession();
  }
};

