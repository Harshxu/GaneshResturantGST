const express = require('express');
const router  = express.Router();
const Record  = require('../models/Record');

// GET records — optionally filter by date range, dealerid, and tableId
router.get('/', async (req, res) => {
  try {
    const { from, to, dealerid, tableId } = req.query;
    const query = {};

    if (dealerid && dealerid.trim()) {
      // Support matching dealerid or legacy records where dealerid is not set
      query.$or = [{ dealerid: dealerid.trim() }, { dealerid: { $exists: false } }, { dealerid: '' }];
    }

    if (tableId && tableId.trim()) {
      query.tableId = tableId.trim();
    }

    if (from && to) {
      const fromDate = new Date(from);
      fromDate.setHours(0, 0, 0, 0);
      const toDate = new Date(to);
      toDate.setHours(23, 59, 59, 999);
      query.date = { $gte: fromDate, $lte: toDate };
    }

    const records = await Record.find(query).sort({ date: -1 }).lean();
    res.json(records);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET single record by ID
router.get('/:id', async (req, res) => {
  try {
    const record = await Record.findById(req.params.id).lean();
    if (!record) return res.status(404).json({ error: 'Record not found' });
    res.json(record);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE record by MongoDB _id or billNo
router.delete('/:id', async (req, res) => {
  try {
    const target = req.params.id;
    let deleted;

    if (/^\d+$/.test(target)) {
      deleted = await Record.findOneAndDelete({ billNo: Number(target) });
    } else {
      deleted = await Record.findByIdAndDelete(target);
    }

    if (!deleted) {
      return res.status(404).json({ error: 'Bill record not found' });
    }

    res.json({ message: 'Bill record deleted successfully', deleted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
