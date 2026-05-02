const mongoose = require('mongoose');

const facultySchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  department: { type: String, required: true },
  subjects: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Subject' }],
  maxHoursPerWeek: { type: Number, default: 20 },
}, { timestamps: true });

module.exports = mongoose.model('Faculty', facultySchema);
