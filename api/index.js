const express    = require('express');
const cors       = require('cors');
const path       = require('path');
const connectDB  = require('../backend/db');

const authRouter     = require('../backend/routes/auth');
const dishesRouter   = require('../backend/routes/dishes');
const billingRouter  = require('../backend/routes/billing');
const recordsRouter  = require('../backend/routes/records');
const settingsRouter = require('../backend/routes/settings');

const app = express();

app.use(cors());
app.use(express.json());

// Ensure DB is connected before processing requests
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(500).json({ error: 'Database connection failed: ' + err.message });
  }
});

app.use('/api/auth',     authRouter);
app.use('/api/dishes',   dishesRouter);
app.use('/api/billing',  billingRouter);
app.use('/api/records',  recordsRouter);
app.use('/api/settings', settingsRouter);

module.exports = app;
