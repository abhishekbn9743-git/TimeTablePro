const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema(
  {
    // Single document pattern: key/value store
    key: { type: String, required: true, unique: true, trim: true },
    value: { type: mongoose.Schema.Types.Mixed, default: null },
    description: { type: String },
    updatedBy: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Setting', settingSchema);

