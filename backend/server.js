// ============================================================
// NARAITO GATE OS — Express Backend Server
// Built by Naraito
// ============================================================

const express    = require('express');
const cors       = require('cors');
const path       = require('path');
require('dotenv').config();

const connectDB  = require('./config/database');
const authRoutes     = require('./routes/authRoutes');
const questionRoutes = require('./routes/questionRoutes');
const resourceRoutes = require('./routes/resourceRoutes');
const testRoutes     = require('./routes/testRoutes');

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ──
app.use(cors({ origin: process.env.CLIENT_ORIGIN || '*', credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Serve Frontend Static Files ──
app.use(express.static(path.join(__dirname, '../frontend')));

// ── API Routes ──
app.use('/api/auth',      authRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/tests',     testRoutes);

// ── Health Check ──
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'Naraito GATE OS',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// ── Catch-all: serve frontend ──
app.get(/.*/, (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/login.html'));
});

// ── Error Handler ──
app.use((err, req, res, next) => {
  console.error('❌ Error:', err.message);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

// ── Start Server ──
async function startServer() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log('');
      console.log('  ╔══════════════════════════════════════╗');
      console.log('  ║   🎯  NARAITO GATE OS  BACKEND  🎯   ║');
      console.log('  ║      Smart Preparation System         ║');
      console.log('  ║        Built by Naraito               ║');
      console.log('  ╠══════════════════════════════════════╣');
      console.log(`  ║  Server running on port ${PORT}           ║`);
      console.log(`  ║  http://localhost:${PORT}                ║`);
      console.log('  ╚══════════════════════════════════════╝');
      console.log('');
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();

module.exports = app;
