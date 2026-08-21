const mongoose = require('mongoose');

const recordSchema = new mongoose.Schema({
  billNo:    { type: Number, required: true, unique: true, index: true },
  tableId:   { type: String, required: true, index: true },
  tableName: { type: String, required: true },
  dealerid:  { type: String, default: '1', trim: true, index: true },
  userid:    { type: String, default: '1', trim: true },
  username:  { type: String, default: 'Nitin', trim: true },
  items: [{
    dishId: { type: String },
    name:   { type: String, required: true },
    price:  { type: Number, required: true },
    qty:    { type: Number, required: true }
  }],
  subtotal:   { type: Number, required: true },
  roundOff:   { type: Number, default: 0 },
  grandTotal: { type: Number, required: true },
  totalQty:   { type: Number, required: true },
  date:       { type: Date, default: Date.now, index: true }
}, { timestamps: true });

recordSchema.index({ dealerid: 1, date: -1 });
recordSchema.index({ dealerid: 1, tableId: 1, date: -1 });

module.exports = mongoose.model('Record', recordSchema);

