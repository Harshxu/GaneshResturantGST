const mongoose = require('mongoose');

const dealerTableMappingSchema = new mongoose.Schema({
  tableId:  { type: String, required: true, trim: true },
  dealerid: { type: String, required: true, trim: true },
  name:     { type: String, required: true, trim: true },
  capacity: { type: Number, default: 4 },
  active:   { type: Boolean, default: true }
}, { timestamps: true });

// Compound index on tableId and dealerid
dealerTableMappingSchema.index({ tableId: 1, dealerid: 1 });

module.exports = mongoose.model('DealerTableMapping', dealerTableMappingSchema, 'dealertablemapping');
