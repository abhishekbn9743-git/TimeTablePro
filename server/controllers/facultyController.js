const Faculty = require('../models/Faculty');

exports.getAll = async (req, res) => {
  try {
    const faculty = await Faculty.find().populate('subjects');
    res.json(faculty);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

function computeMaxHours(subjects) {
  return subjects.some((s) => s.type === 'lab') ? 22 : 20;
}

exports.create = async (req, res) => {
  try {
    const faculty = new Faculty(req.body);
    await faculty.populate('subjects');
    faculty.maxHoursPerWeek = computeMaxHours(faculty.subjects);
    await faculty.save();
    res.status(201).json(faculty);
  } catch (err) { res.status(400).json({ message: err.message }); }
};

exports.update = async (req, res) => {
  try {
    const faculty = await Faculty.findById(req.params.id);
    if (!faculty) return res.status(404).json({ message: 'Faculty not found' });
    Object.assign(faculty, req.body);
    await faculty.populate('subjects');
    faculty.maxHoursPerWeek = computeMaxHours(faculty.subjects);
    await faculty.save();
    await faculty.populate('subjects');
    res.json(faculty);
  } catch (err) { res.status(400).json({ message: err.message }); }
};

exports.remove = async (req, res) => {
  try {
    await Faculty.findByIdAndDelete(req.params.id);
    res.json({ message: 'Faculty deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.getOne = async (req, res) => {
  try {
    const faculty = await Faculty.findById(req.params.id).populate('subjects');
    if (!faculty) return res.status(404).json({ message: 'Not found' });
    res.json(faculty);
  } catch (err) { res.status(500).json({ message: err.message }); }
};
