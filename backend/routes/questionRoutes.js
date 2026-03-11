// ============================================================
// NARAITO GATE OS — Question Routes
// ============================================================

const express  = require('express');
const router   = express.Router();
const Question = require('../models/Question');
const { protect } = require('./authRoutes');

// GET /api/questions — Get all questions with filters
router.get('/', async (req, res) => {
  try {
    const { subject, topic, difficulty, year, limit = 20, page = 1 } = req.query;
    const query = {};
    if (subject)    query.subject    = subject;
    if (topic)      query.topic      = { $regex: topic, $options: 'i' };
    if (difficulty) query.difficulty = difficulty;
    if (year)       query.year       = parseInt(year);

    const total     = await Question.countDocuments(query);
    const questions = await Question.find(query)
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .sort({ year: -1 });

    res.json({ success: true, total, page: parseInt(page), questions });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/questions/random — Get random questions for mock test
router.get('/random', async (req, res) => {
  try {
    const { subject, count = 20 } = req.query;
    const match = subject ? { subject } : {};
    const questions = await Question.aggregate([
      { $match: match },
      { $sample: { size: parseInt(count) } }
    ]);
    res.json({ success: true, questions });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/questions/:id — Get single question
router.get('/:id', async (req, res) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) return res.status(404).json({ success: false, message: 'Question not found' });
    res.json({ success: true, question });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/questions — Create question (admin only)
router.post('/', protect, async (req, res) => {
  try {
    if (req.user.role !== 'admin')
      return res.status(403).json({ success: false, message: 'Admin access required' });
    const question = await Question.create(req.body);
    res.status(201).json({ success: true, question });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/questions/stats/subjects — Get question counts per subject
router.get('/stats/subjects', async (req, res) => {
  try {
    const stats = await Question.aggregate([
      { $group: { _id: '$subject', count: { $sum: 1 }, avgDifficulty: { $push: '$difficulty' } } },
      { $sort: { count: -1 } }
    ]);
    res.json({ success: true, stats });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
