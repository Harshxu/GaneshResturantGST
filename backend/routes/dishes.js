const express = require('express');
const router  = express.Router();
const Dish    = require('../models/Dish');

// GET all active dishes
router.get('/', async (req, res) => {
  try {
    const dishes = await Dish.find({ active: true }).sort({ category: 1, name: 1 });
    res.json(dishes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST add new dish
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
