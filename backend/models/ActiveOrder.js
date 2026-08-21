const mongoose = require('mongoose');

const activeOrderSchema = new mongoose.Schema({
  tableId:   { type: String, required: true, unique: true, index: true },
  tableName: { type: String, required: true },
  isBulk:    { type: Boolean, default: false, index: true },
  kotNumber: { type: Number, default: 1 },
  items: [{
    dishId:     { type: String },
    name:       { type: String, required: true },
    price:      { type: Number, required: true },
    qty:        { type: Number, required: true, min: 1 },
    printedQty: { type: Number, default: 0 }
  }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('ActiveOrder', activeOrderSchema);

