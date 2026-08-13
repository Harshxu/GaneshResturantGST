const mongoose = require('mongoose');

const activeOrderSchema = new mongoose.Schema({
  tableId:   { type: String, required: true, unique: true },
  tableName: { type: String, required: true },
  items: [{
    dishId: { type: String },
    name:   { type: String, required: true },
    price:  { type: Number, required: true },
    qty:    { type: Number, required: true, min: 1 }
  }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('ActiveOrder', activeOrderSchema);
