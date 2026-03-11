// ============================================================
// NARAITO GATE OS — MongoDB Connection
// ============================================================

const mongoose = require('mongoose');

const connectDB = async () => {
  const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/naraito-gate-os';

  try {
    const conn = await mongoose.connect(MONGO_URI, {
      useNewUrlParser:    true,
      useUnifiedTopology: true,
    });
    console.log(`✅ MongoDB connected: ${conn.connection.host}`);
  } catch (err) {
    console.error(`❌ MongoDB connection failed: ${err.message}`);
    console.log('⚠️  Running without database — using localStorage fallback');
    // Don't exit — allow frontend-only mode
  }
};

module.exports = connectDB;
