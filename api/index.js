const express    = require('express');
const cors       = require('cors');
const path       = require('path');
const connectDB  = require('../backend/db');

const dishesRouter   = require('../backend/routes/dishes');
const billingRouter  = require('../backend/routes/billing');
const recordsRouter  = require('../backend/routes/records');
const settingsRouter = require('../backend/routes/settings');

const app = express();

connectDB();

app.use(cors());
app.use(express.json());

app.use('/api/dishes',   dishesRouter);
app.use('/api/billing',  billingRouter);
app.use('/api/records',  recordsRouter);
app.use('/api/settings', settingsRouter);

module.exports = app;
