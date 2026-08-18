const mongoose = require('mongoose');

const dishSchema = new mongoose.Schema({
  name:     { type: String, required: true, trim: true },
  price:    { type: Number, required: true, min: 0 },
  category: { type: String, default: 'General', trim: true },
  active:   { type: Boolean, default: true },
  dealerid: { type: String, default: '', trim: true }
}, { timestamps: true });

module.exports = mongoose.model('Dish', dishSchema);
