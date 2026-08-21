const express = require('express');
const router  = express.Router();
const Dish    = require('../models/Dish');

// GET all active dishes — filter by dealerid if provided
// If dealerid is provided: return dishes for that dealer + dishes with no dealerid assigned (unassigned/global dishes)
// If no dealerid: return all active dishes (admin/backward compat)
router.get('/', async (req, res) => {
  try {
    const { dealerid } = req.query;
    let query = { active: true };

    if (dealerid && dealerid.trim()) {
      // Return dishes belonging to this dealer OR dishes not yet assigned to any dealer
      query = { active: true, $or: [{ dealerid: dealerid.trim() }, { dealerid: '' }, { dealerid: { $exists: false } }] };
    }

    const dishes = await Dish.find(query).sort({ category: 1, name: 1 }).lean();
    res.json(dishes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST add new dish — accepts dealerid in body
router.post('/', async (req, res) => {
  try {
    const dish = new Dish(req.body);
    await dish.save();
    res.status(201).json(dish);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT update dish
router.put('/:id', async (req, res) => {
  try {
    const dish = await Dish.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!dish) return res.status(404).json({ error: 'Dish not found' });
    res.json(dish);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE dish (soft delete)
router.delete('/:id', async (req, res) => {
  try {
    await Dish.findByIdAndUpdate(req.params.id, { active: false });
    res.json({ message: 'Dish removed successfully' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
