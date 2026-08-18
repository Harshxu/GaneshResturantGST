const express    = require('express');
const cors       = require('cors');
const path       = require('path');
const connectDB  = require('./db');

const authRouter     = require('./routes/auth');
const dishesRouter   = require('./routes/dishes');
const billingRouter  = require('./routes/billing');
const recordsRouter  = require('./routes/records');
const settingsRouter = require('./routes/settings');

const app = express();

// Connect MongoDB
connectDB();

// Middleware
app.use(cors());
app.use(express.json());

// Serve frontend static files
app.use(express.static(path.join(__dirname, '../frontend')));

// API Routes
app.use('/api/auth',     authRouter);
app.use('/api/dishes',   dishesRouter);
app.use('/api/billing',  billingRouter);
app.use('/api/records',  recordsRouter);
app.use('/api/settings', settingsRouter);

// Catch-all: serve frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log('');
  console.log('🪔  ================================');
  console.log('🪔   GANESH BHOJANALAY BILLING');
  console.log(`🪔   Running → http://localhost:${PORT}`);
  console.log('🪔  ================================');
  console.log('');
});
