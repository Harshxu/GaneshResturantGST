const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true
  },
  attempts: {
    type: Number,
    default: 0
  },
  isSubscribed: {
    type: Number,
    default: 0
  },
  subscribedTill: {
    type: Date,
    default: null
  },
  lastSubscribed: {
    type: Date,
    default: null
  }
}, { timestamps: true });

module.exports = mongoose.model('Subscription', subscriptionSchema);
