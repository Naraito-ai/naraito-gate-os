const mongoose = require('mongoose');

const testSchema = new mongoose.Schema({
  userId:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  username:   { type: String, required: true },
  subject:    { type: String, default: 'all' },
  questions:  [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],
  answers:    { type: Map, of: String },
  score:      { type: Number, default: 0 },
  total:      { type: Number, default: 20 },
  percentage: { type: Number, default: 0 },
  timeTaken:  { type: Number },
  status:     { type: String, enum: ['ongoing','completed','abandoned'], default: 'ongoing' },
  completedAt:{ type: Date }
}, { timestamps: true });

module.exports = mongoose.model('Test', testSchema);
