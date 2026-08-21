const mongoose = require('mongoose');

const dishSchema = new mongoose.Schema({
  name:     { type: String, required: true, trim: true },
  price:    { type: Number, required: true, min: 0 },
  category: { type: String, default: 'General', trim: true },
  active:   { type: Boolean, default: true, index: true },
  dealerid: { type: String, default: '', trim: true, index: true }
}, { timestamps: true });

dishSchema.index({ active: 1, dealerid: 1, category: 1, name: 1 });

module.exports = mongoose.model('Dish', dishSchema);

