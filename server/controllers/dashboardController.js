const Faculty = require('../models/Faculty');
const Subject = require('../models/Subject');
const Class = require('../models/Class');
const Timetable = require('../models/Timetable');

exports.getStats = async (_, res) => {
  try {
    const [facultyCount, subjectCount, classCount, timetables] = await Promise.all([
      Faculty.countDocuments(),
      Subject.countDocuments(),
      Class.countDocuments(),
      Timetable.find().populate('class').populate('slots.faculty').populate('slots.subject'),
    ]);

    // Compute per-faculty workload from all timetables
    const workloadMap = {};
    for (const tt of timetables) {
      for (const slot of tt.slots) {
        if (!slot.faculty) continue;
        const fid = slot.faculty._id.toString();
        if (!workloadMap[fid]) {
          workloadMap[fid] = { name: slot.faculty.name, hours: 0, maxHours: slot.faculty.maxHoursPerWeek };
        }
        workloadMap[fid].hours += 1;
      }
    }

    const workloads = Object.values(workloadMap);
    const conflicts = workloads.filter((w) => w.hours > w.maxHours);

    res.json({
      counts: { faculty: facultyCount, subjects: subjectCount, classes: classCount, timetables: timetables.length },
      workloads,
      conflicts,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
