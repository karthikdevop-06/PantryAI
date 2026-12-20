const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const { connectDatabase, getDbMode } = require('./config/db');
const { seedIfEmpty } = require('./services/storeService');
const { getAiMode } = require('./services/aiMealService');
const authRoutes = require('./routes/auth');
const apiRoutes = require('./routes/api');

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Ensure DB connection is ready on every request (critical for Vercel Serverless cold starts)
let initialized = false;
app.use(async (req, res, next) => {
  try {
    if (!initialized || req.path.startsWith('/api')) {
      await connectDatabase();
      if (!initialized) {
        await seedIfEmpty();
        initialized = true;
      }
    }
    next();
  } catch (err) {
    next(err);
  }
});

// Auth & Protected REST API
app.use('/api/auth', authRoutes);
app.use('/api', apiRoutes);

// Serve built React client when running standalone Node server (not on Vercel CDN)
const clientDistPath = path.join(__dirname, '..', 'client', 'dist');
if (!process.env.VERCEL && fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

// Centralized error handler
app.use((err, req, res, _next) => {
  console.error('[API Error]', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

// Only call listen() when executed directly (not when imported by Vercel serverless)
if (require.main === module) {
  (async () => {
    await connectDatabase();
    await seedIfEmpty();
    initialized = true;
    app.listen(PORT, () => {
      console.log('====================================================');
      console.log(`  AI Smart Meal Planner Server running on port ${PORT}`);
      console.log(`  API Base   : http://localhost:${PORT}/api`);
      console.log(`  Database   : ${getDbMode()}`);
      console.log(`  AI Engine  : ${getAiMode()}`);
      console.log('====================================================');
    });
  })();
}

module.exports = app;
