const mongoose = require('mongoose');

const dealerMasterSchema = new mongoose.Schema({
  dealerid:    { type: String, required: true, unique: true, trim: true },
  dealername:  { type: String, required: true, trim: true },
  address:     { type: String, default: '', trim: true },
  fssainumber: { type: String, default: '', trim: true },
  phonenumber: { type: String, default: '', trim: true }
}, { timestamps: true });

module.exports = mongoose.model('DealerMaster', dealerMasterSchema, 'dealersmaster');
