const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username:  { type: String, required: true, unique: true, trim: true, minlength: 3 },
  password:  { type: String, required: true, minlength: 6 },
  name:      { type: String, required: true, trim: true },
  email:     { type: String, required: true, unique: true, lowercase: true },
  role:      { type: String, enum: ['student','admin'], default: 'student' },
  gateYear:  { type: Number, default: 2026 },
  avatar:    { type: String, default: 'U' },
  stats: {
    totalSolved:  { type: Number, default: 0 },
    correct:      { type: Number, default: 0 },
    wrong:        { type: Number, default: 0 },
    streak:       { type: Number, default: 0 },
    lastActivity: { type: Date, default: null },
    testHistory:  [{ date: Date, score: Number, total: Number, pct: Number }],
    subjectStats: { type: Map, of: new mongoose.Schema({ solved: Number, correct: Number }) }
  }
}, { timestamps: true });

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toSafeObject = function() {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
