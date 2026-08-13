const express = require('express');
const router  = express.Router();
const Record  = require('../models/Record');

// GET records — optionally filter by date range
router.get('/', async (req, res) => {
  try {
    const { from, to } = req.query;
    const query = {};

    if (from && to) {
      const fromDate = new Date(from);
      fromDate.setHours(0, 0, 0, 0);
      const toDate = new Date(to);
      toDate.setHours(23, 59, 59, 999);
      query.date = { $gte: fromDate, $lte: toDate };
    }

    const records = await Record.find(query).sort({ date: -1 });
    res.json(records);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET single record by ID
router.get('/:id', async (req, res) => {
  try {
    const record = await Record.findById(req.params.id);
    if (!record) return res.status(404).json({ error: 'Record not found' });
    res.json(record);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
