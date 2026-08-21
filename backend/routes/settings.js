const express            = require('express');
const router             = express.Router();
const Table              = require('../models/Table');
const DealerTableMapping = require('../models/DealerTableMapping');

// GET all active tables (optionally filter by dealerid)
router.get('/', async (req, res) => {
  try {
    const { dealerid } = req.query;
    
    if (dealerid && dealerid.trim()) {
      // Find mapped tables for this dealer
      const mappings = await DealerTableMapping.find({ dealerid: dealerid.trim(), active: true }).sort({ name: 1 }).lean();
      if (mappings && mappings.length > 0) {
        return res.json(mappings);
      }
    }
    
    // Fallback or general query
    const tables = await Table.find({ active: true }).sort({ name: 1 }).lean();
    res.json(tables);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST add new table
router.post('/', async (req, res) => {
  try {
    const { tableId, name, capacity, dealerid } = req.body;
    const cleanDealerId = (dealerid || '1').toString().trim();
    
    // Save to Table collection
    const table = new Table({ tableId, name, capacity });
    await table.save();
    
    // Also save / upsert into DealerTableMapping
    const mapping = await DealerTableMapping.findOneAndUpdate(
      { tableId, dealerid: cleanDealerId },
      { tableId, dealerid: cleanDealerId, name, capacity, active: true },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    
    res.status(201).json(mapping || table);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE table (soft delete)
router.delete('/:id', async (req, res) => {
  try {
    const table = await Table.findByIdAndUpdate(req.params.id, { active: false });
    if (table && table.tableId) {
      await DealerTableMapping.updateMany({ tableId: table.tableId }, { active: false });
    } else {
      // Try soft deleting by mapping _id
      const mapping = await DealerTableMapping.findByIdAndUpdate(req.params.id, { active: false });
      if (mapping && mapping.tableId) {
        await Table.findOneAndUpdate({ tableId: mapping.tableId }, { active: false });
      }
    }
    res.json({ message: 'Table removed' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
