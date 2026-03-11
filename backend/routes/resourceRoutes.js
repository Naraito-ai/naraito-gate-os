// ============================================================
// NARAITO GATE OS — Resource Routes
// ============================================================

const express  = require('express');
const router   = express.Router();
const Resource = require('../models/Resource');
const { protect } = require('./authRoutes');

router.get('/', async (req, res) => {
  try {
    const { subject, category, type, search } = req.query;
    const query = { isActive: true };
    if (subject)  query.subject  = subject;
    if (category) query.category = category;
    if (type)     query.type     = type;
    if (search)   query.title    = { $regex: search, $options: 'i' };

    const resources = await Resource.find(query).sort({ rating: -1 });
    res.json({ success: true, resources });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/', protect, async (req, res) => {
  try {
    if (req.user.role !== 'admin')
      return res.status(403).json({ success: false, message: 'Admin access required' });
    const resource = await Resource.create(req.body);
    res.status(201).json({ success: true, resource });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
