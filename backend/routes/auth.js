const express      = require('express');
const router       = express.Router();
const UserMaster   = require('../models/UserMaster');
const DealerMaster = require('../models/DealerMaster');
const Subscription = require('../models/Subscription');

/**
 * GET /api/auth/getUserInfo?username=xxx
 *
 * Fetches user from usermaster (case-insensitive), joins with dealersmaster
 * by dealerid, and includes subscription details from subscriptions collection.
 *
 * Response:
 *   200 { userid, username, fullname, dealerid, dealername, address,
 *          fssainumber, phonenumber, isactive, password,
 *          subscription: { isSubscribed, subscribedTill, attempts } }
 *   200 { isactive: false, message: 'User is inactive' }  (inactive user)
 *   404 { error: 'User not found' }
 *   500 { error: '...' }
 */
router.get('/getUserInfo', async (req, res) => {
  try {
    const { username } = req.query;
    if (!username || !username.trim()) {
      return res.status(400).json({ error: 'username query param is required' });
    }

    // Case-insensitive lookup in usermaster
    const user = await UserMaster.findOne({
      username: { $regex: new RegExp(`^${username.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // If inactive, tell frontend immediately
    if (!user.isactive) {
      return res.status(200).json({ isactive: false, message: 'User is inactive. Please contact admin.' });
    }

    // Fetch dealer info
    const dealer = await DealerMaster.findOne({ dealerid: user.dealerid });

    // Fetch subscription info (optional — may not exist yet)
    let sub = await Subscription.findOne({
      username: { $regex: new RegExp(`^${user.username.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }
    });

    // Auto-create subscription record if it doesn't exist
    if (!sub) {
      sub = await Subscription.create({ username: user.username, attempts: 0, isSubscribed: 0 });
    }

    // Check if subscription expired, reset if needed
    const now = new Date();
    if (sub.isSubscribed === 1 && sub.subscribedTill && new Date(sub.subscribedTill) < now) {
      sub.isSubscribed = 0;
      await sub.save();
    }

    res.json({
      userid:      user.userid,
      username:    user.username,
      password:    user.password,      // sent for client-side validation
      fullname:    user.fullname,
      phonenumber: user.phonenumber,
      isactive:    user.isactive,
      dealerid:    user.dealerid,

      // Dealer info (fallback to empty strings if no dealer found)
      dealername:  dealer ? dealer.dealername  : '',
      address:     dealer ? dealer.address     : '',
      fssainumber: dealer ? dealer.fssainumber : '',
      dealerphone: dealer ? dealer.phonenumber : '',

      subscription: {
        isSubscribed:   sub.isSubscribed,
        subscribedTill: sub.subscribedTill,
        attempts:       sub.attempts
      }
    });
  } catch (err) {
    console.error('getUserInfo error:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
