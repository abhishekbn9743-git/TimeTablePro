const mongoose = require('mongoose');

// A single slot in the timetable grid
const slotSchema = new mongoose.Schema({
  day: { type: String, enum: ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'], required: true },
  period: { type: Number, required: true },   // 1-based period index
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
  faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'Faculty' },
  room: { type: String },
  isLab: { type: Boolean, default: false },
}, { _id: false });

const timetableSchema = new mongoose.Schema({
  class: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true, unique: true },
  slots: [slotSchema],
  generatedAt: { type: Date, default: Date.now },
  academicYear: { type: String, default: () => {
    const y = new Date().getFullYear();
    return `${y}-${y + 1}`;
  }},
}, { timestamps: true });

module.exports = mongoose.model('Timetable', timetableSchema);
