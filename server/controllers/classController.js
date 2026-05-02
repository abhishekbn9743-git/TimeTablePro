const Class = require('../models/Class');

const POPULATE = [
  { path: 'subjectAssignments.subject' },
  { path: 'subjectAssignments.faculty' },
];

const populateDoc = (doc) => doc.populate(POPULATE);
const populateQuery = (q) => q.populate(POPULATE);

exports.getAll = async (_, res) => {
  try { res.json(await populateQuery(Class.find())); }
  catch (err) { res.status(500).json({ message: err.message }); }
};

exports.create = async (req, res) => {
  try {
    const doc = await Class.create(req.body);
    res.status(201).json(await populateDoc(doc));
  } catch (err) { res.status(400).json({ message: err.message }); }
};

exports.update = async (req, res) => {
  try {
    const c = await populateQuery(Class.findByIdAndUpdate(req.params.id, req.body, { new: true }));
    if (!c) return res.status(404).json({ message: 'Not found' });
    res.json(c);
  } catch (err) { res.status(400).json({ message: err.message }); }
};

exports.remove = async (req, res) => {
  try {
    await Class.findByIdAndDelete(req.params.id);
    res.json({ message: 'Class deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.getOne = async (req, res) => {
  try {
    const c = await populateQuery(Class.findById(req.params.id));
    if (!c) return res.status(404).json({ message: 'Not found' });
    res.json(c);
  } catch (err) { res.status(500).json({ message: err.message }); }
};
