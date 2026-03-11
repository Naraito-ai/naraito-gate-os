const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  subject:     { type: String, required: true, index: true },
  topic:       { type: String, required: true },
  year:        { type: Number },
  question:    { type: String, required: true },
  options:     [{ type: String, required: true }],
  answer:      { type: String, required: true },
  explanation: { type: String },
  difficulty:  { type: String, enum: ['easy','medium','hard'], default: 'medium' },
  tags:        [String],
  source:      { type: String, default: 'GATE' },
  verified:    { type: Boolean, default: false },
  attempts:    { type: Number, default: 0 },
  correctAttempts: { type: Number, default: 0 }
}, { timestamps: true });

questionSchema.index({ subject: 1, topic: 1 });
questionSchema.index({ difficulty: 1 });
questionSchema.index({ year: -1 });

module.exports = mongoose.model('Question', questionSchema);
