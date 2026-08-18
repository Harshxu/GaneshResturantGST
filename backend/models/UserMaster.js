const mongoose = require('mongoose');

const userMasterSchema = new mongoose.Schema({
  userid:      { type: String, required: true, unique: true, trim: true },
  dealerid:    { type: String, required: true, trim: true },
  username:    { type: String, required: true, unique: true, trim: true },
  password:    { type: String, required: true },
  fullname:    { type: String, required: true, trim: true },
  phonenumber: { type: String, default: '', trim: true },
  isactive:    { type: Boolean, default: true }
}, { timestamps: true });

// Case-insensitive index on username for fast lookups
userMasterSchema.index({ username: 1 }, { collation: { locale: 'en', strength: 2 } });

module.exports = mongoose.model('UserMaster', userMasterSchema, 'usermaster');
