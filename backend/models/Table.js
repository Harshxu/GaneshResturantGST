const mongoose = require('mongoose');

const tableSchema = new mongoose.Schema({
  tableId:  { type: String, required: true, unique: true },
  name:     { type: String, required: true, trim: true },
  capacity: { type: Number, default: 4 },
  active:   { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Table', tableSchema);
