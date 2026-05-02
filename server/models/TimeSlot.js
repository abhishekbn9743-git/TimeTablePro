const mongoose = require('mongoose');

const timeSlotSchema = new mongoose.Schema({
  order: { type: Number, required: true },
  startTime: { type: String, required: true }, // "HH:MM"
  endTime: { type: String, required: true },   // "HH:MM"
  isBreak: { type: Boolean, default: false },
  label: { type: String }, // optional e.g. "Lunch Break"
}, { timestamps: true });

timeSlotSchema.index({ order: 1 }, { unique: true });

module.exports = mongoose.model('TimeSlot', timeSlotSchema);
