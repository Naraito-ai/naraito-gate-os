// ============================================================
// NARAITO GATE OS — Test Routes
// ============================================================

const express = require('express');
const router  = express.Router();
const Test    = require('../models/Test');
const { protect } = require('./authRoutes');

router.post('/create', protect, async (req, res) => {
  try {
    const test = await Test.create({ userId: req.user._id, username: req.user.username, ...req.body });
    res.status(201).json({ success: true, test });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/:id/submit', protect, async (req, res) => {
  try {
    const test = await Test.findByIdAndUpdate(req.params.id, {
      answers: req.body.answers,
      score: req.body.score,
      percentage: req.body.percentage,
      timeTaken: req.body.timeTaken,
      status: 'completed',
      completedAt: new Date()
    }, { new: true });
    res.json({ success: true, test });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/history', protect, async (req, res) => {
  try {
    const tests = await Test.find({ userId: req.user._id, status: 'completed' }).sort({ completedAt: -1 }).limit(20);
    res.json({ success: true, tests });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
