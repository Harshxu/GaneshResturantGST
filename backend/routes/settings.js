const express = require('express');
const router  = express.Router();
const Table   = require('../models/Table');

// GET all active tables
router.get('/', async (req, res) => {
  try {
    const tables = await Table.find({ active: true }).sort({ name: 1 });
    res.json(tables);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST add new table
router.post('/', async (req, res) => {
  try {
    const table = new Table(req.body);
    await table.save();
    res.status(201).json(table);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE table (soft delete)
router.delete('/:id', async (req, res) => {
  try {
    await Table.findByIdAndUpdate(req.params.id, { active: false });
    res.json({ message: 'Table removed' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
