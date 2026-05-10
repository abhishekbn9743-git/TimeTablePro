const Setting = require('../models/Setting');

exports.getAll = async (req, res) => {
  try {
    const settings = await Setting.find({}).sort({ updatedAt: -1 });
    res.json(settings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Idempotent bulk upsert for settings
exports.bulkUpsert = async (req, res) => {
  try {
    const items = req.body;
    if (!Array.isArray(items)) return res.status(400).json({ message: 'Settings payload must be an array' });

    if (items.length === 0) return res.status(400).json({ message: 'Settings array cannot be empty' });

    const operations = items.map((item) => {
      if (!item?.key) throw new Error('Each setting must include a key');
      return {
        updateOne: {
          filter: { key: item.key },
          update: {
            $set: {
              key: item.key,
              value: item.value ?? null,
              description: item.description ?? undefined,
              updatedBy: item.updatedBy ?? undefined,
            },
          },
          upsert: true,
        },
      };
    });

    await Setting.bulkWrite(operations);
    const updated = await Setting.find({ key: { $in: items.map((x) => x.key) } }).sort({ updatedAt: -1 });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    const { key } = req.params;
    if (!key) return res.status(400).json({ message: 'key is required' });
    await Setting.findOneAndDelete({ key });
    res.json({ message: 'Setting deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

