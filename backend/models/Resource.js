const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema({
  subject:    { type: String, required: true, index: true },
  category:   { type: String, required: true },
  title:      { type: String, required: true },
  url:        { type: String, default: '#' },
  type:       { type: String, enum: ['video','book','pyq','notes','test'], required: true },
  description:{ type: String },
  duration:   { type: String },
  author:     { type: String },
  rating:     { type: Number, min: 0, max: 5 },
  views:      { type: String },
  count:      { type: Number },
  edition:    { type: String },
  tags:       [String],
  isPremium:  { type: Boolean, default: false },
  isActive:   { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Resource', resourceSchema);
