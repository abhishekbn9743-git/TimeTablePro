const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema({
  name: { type: String, required: true },
  code: { type: String, required: true, unique: true },
  type: { type: String, enum: ['theory', 'lab'], default: 'theory' },
  hoursPerWeek: { type: Number, required: true, min: 1 },
}, { timestamps: true });

module.exports = mongoose.model('Subject', subjectSchema);
