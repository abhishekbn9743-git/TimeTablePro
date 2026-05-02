const mongoose = require('mongoose');

const classSchema = new mongoose.Schema({
  name: { type: String, required: true },       // e.g. "CSE-A"
  semester: { type: Number, required: true },
  department: { type: String, required: true },
  // subject → faculty mapping for this class
  subjectAssignments: [{
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
    faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'Faculty' },
  }],
}, { timestamps: true });

module.exports = mongoose.model('Class', classSchema);
