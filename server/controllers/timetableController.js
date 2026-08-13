const Class = require('../models/Class');
const Timetable = require('../models/Timetable');
const TimeSlot = require('../models/TimeSlot');
const { generateTimetables, validateNoInternalGaps } = require('../services/scheduler');

const deepPopulate = (q) =>
  q
    .populate({ path: 'subjectAssignments.subject' })
    .populate({ path: 'subjectAssignments.faculty', populate: { path: 'subjects' } });

exports.generate = async (req, res) => {
  try {
    // Accept optional classIds; default to all classes
    const { classIds } = req.body;
    const query = classIds?.length ? { _id: { $in: classIds } } : {};
    const classes = await deepPopulate(Class.find(query));
    if (!classes.length) return res.status(400).json({ message: 'No classes found' });

    const allTimeSlots = await TimeSlot.find().sort({ order: 1 });
    if (!allTimeSlots.length) return res.status(400).json({ message: 'No time slots configured' });

    const results = generateTimetables(classes, allTimeSlots);
    const invalidResult = results.find(({ slots }) => !validateNoInternalGaps(slots, allTimeSlots.filter((ts) => !ts.isBreak)));
    if (invalidResult) {
      return res.status(400).json({ message: 'Generated timetable violates continuous class or workload constraints.' });
    }

    const failed = results.find(({ slots, classId }) => {
      const classDoc = classes.find((c) => c._id.toString() === classId.toString());
      if (!classDoc) return true;
      for (const assignment of classDoc.subjectAssignments) {
        const subjectId = assignment.subject?._id?.toString();
        if (!subjectId) continue;
        const expected = Number(assignment.subject.hoursPerWeek) || 0;
        const actual = (slots || []).filter((slot) => slot.subject?.toString() === subjectId).length;
        if (actual < expected) return true;
      }
      return false;
    });

    if (failed) {
      return res.status(400).json({ message: 'Generated timetable is incomplete. Every subject must be fully scheduled before returning.' });
    }

    // Upsert timetables
    const saved = await Promise.all(
      results.map(({ classId, slots }) =>
        Timetable.findOneAndUpdate(
          { class: classId },
          { class: classId, slots, generatedAt: new Date() },
          { upsert: true, new: true, runValidators: true }
        )
          .populate('slots.subject')
          .populate('slots.faculty')
      )
    );

    res.json({ message: `Generated ${saved.length} timetable(s)`, timetables: saved });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getByClass = async (req, res) => {
  try {
    const tt = await Timetable.findOne({ class: req.params.classId })
      .populate('class')
      .populate('slots.subject')
      .populate('slots.faculty');
    if (!tt) return res.status(404).json({ message: 'Timetable not generated yet' });
    res.json(tt);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.getByFaculty = async (req, res) => {
  try {
    const fid = req.params.facultyId;
    const timetables = await Timetable.find({ 'slots.faculty': fid })
      .populate('class')
      .populate('slots.subject')
      .populate('slots.faculty');

    // Filter slots to only this faculty's
    const result = timetables.map((tt) => ({
      class: tt.class,
      slots: tt.slots.filter((s) => s.faculty?._id.toString() === fid),
    }));

    res.json(result);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.updateSlot = async (req, res) => {
  try {
    const { classId, day, period } = req.params;
    const update = req.body;
    const tt = await Timetable.findOne({ class: classId });
    if (!tt) return res.status(404).json({ message: 'Timetable not found' });

    const slot = tt.slots.find((s) => s.day === day && s.period === Number(period));
    if (slot) Object.assign(slot, update);
    else tt.slots.push({ day, period: Number(period), ...update });

    await tt.save();
    res.json(tt);
  } catch (err) { res.status(400).json({ message: err.message }); }
};

exports.deleteAll = async (req, res) => {
  try {
    await Timetable.deleteMany({});
    res.json({ message: 'All timetables cleared' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};
