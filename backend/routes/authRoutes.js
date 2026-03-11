// ============================================================
// NARAITO GATE OS — Auth Routes
// ============================================================

const express = require('express');
const router  = express.Router();
const jwt     = require('jsonwebtoken');
const bcrypt  = require('bcryptjs');
const User    = require('../models/User');

const JWT_SECRET  = process.env.JWT_SECRET  || 'naraito_gate_os_jwt_secret_2024';
const JWT_EXPIRES = process.env.JWT_EXPIRES || '7d';

// ── Middleware: Protect Route ──
const protect = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ success: false, message: 'Unauthorized' });
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password');
    if (!req.user) return res.status(401).json({ success: false, message: 'User not found' });
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Invalid token' });
  }
};

// ── POST /api/auth/register ──
router.post('/register', async (req, res) => {
  try {
    const { username, password, name, email, gateYear } = req.body;

    if (!username || !password || !name || !email)
      return res.status(400).json({ success: false, message: 'All fields required' });

    if (await User.findOne({ $or: [{ username }, { email }] }))
      return res.status(409).json({ success: false, message: 'Username or email already exists' });

    const avatar = name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
    const user   = await User.create({ username, password, name, email, gateYear, avatar });

    const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
    res.status(201).json({ success: true, token, user: user.toSafeObject() });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── POST /api/auth/login ──
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password)
      return res.status(400).json({ success: false, message: 'Username and password required' });

    const user = await User.findOne({ username });
    if (!user || !(await user.comparePassword(password)))
      return res.status(401).json({ success: false, message: 'Invalid credentials' });

    const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
    res.json({ success: true, token, user: user.toSafeObject() });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET /api/auth/me ──
router.get('/me', protect, (req, res) => {
  res.json({ success: true, user: req.user });
});

// ── PUT /api/auth/stats ──
router.put('/stats', protect, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { stats: req.body.stats } },
      { new: true }
    ).select('-password');
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET /api/auth/leaderboard ──
router.get('/leaderboard', async (req, res) => {
  try {
    const users = await User.find({ role: 'student' }).select('username name avatar stats').limit(50);
    const leaderboard = users.map(u => ({
      username: u.username,
      name:     u.name,
      avatar:   u.avatar,
      solved:   u.stats?.totalSolved || 0,
      correct:  u.stats?.correct || 0,
      score:    (u.stats?.correct || 0) * 4 + (u.stats?.totalSolved || 0)
    })).sort((a, b) => b.score - a.score);
    res.json({ success: true, leaderboard });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
module.exports.protect = protect;
