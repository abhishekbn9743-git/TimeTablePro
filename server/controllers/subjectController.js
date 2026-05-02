const Subject = require('../models/Subject');

exports.getAll = async (_, res) => {
  try { res.json(await Subject.find()); }
  catch (err) { res.status(500).json({ message: err.message }); }
};

exports.create = async (req, res) => {
  try { res.status(201).json(await Subject.create(req.body)); }
  catch (err) { res.status(400).json({ message: err.message }); }
};

exports.update = async (req, res) => {
  try {
    const s = await Subject.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!s) return res.status(404).json({ message: 'Not found' });
    res.json(s);
  } catch (err) { res.status(400).json({ message: err.message }); }
};

exports.remove = async (req, res) => {
  try {
    await Subject.findByIdAndDelete(req.params.id);
    res.json({ message: 'Subject deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};
