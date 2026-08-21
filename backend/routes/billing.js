const express      = require('express');
const router       = express.Router();
const ActiveOrder  = require('../models/ActiveOrder');
const Record       = require('../models/Record');
const Subscription = require('../models/Subscription');

// GET check subscription status for a user
router.get('/subscription/check', async (req, res) => {
  try {
    const username = req.query.username || 'Nitin';
    let sub = await Subscription.findOne({ username: { $regex: new RegExp(`^${username}$`, 'i') } });
    if (!sub) {
      sub = await Subscription.create({ username, attempts: 0, isSubscribed: 0 });
    }

    const now = new Date();
    let hasActiveSubscription = false;

    if (sub.isSubscribed === 1) {
      if (sub.subscribedTill && new Date(sub.subscribedTill) >= now) {
        hasActiveSubscription = true;
      } else {
        // Expired subscription -> reset automatically
        sub.isSubscribed = 0;
        await sub.save();
      }
    }

    if (!hasActiveSubscription && sub.attempts >= 3) {
      return res.status(403).json({
        allowed: false,
        error: 'DB limit hit. Please increase storage to continue billing.',
        attempts: sub.attempts,
        isSubscribed: sub.isSubscribed
      });
    }

    res.json({
      allowed: true,
      attempts: sub.attempts,
      isSubscribed: sub.isSubscribed,
      subscribedTill: sub.subscribedTill
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET all active orders (for billing tab overview)
router.get('/', async (req, res) => {
  try {
    const orders = await ActiveOrder.find().lean();
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET order for a specific table
router.get('/:tableId', async (req, res) => {
  try {
    const order = await ActiveOrder.findOne({ tableId: req.params.tableId }).lean();
    res.json(order || null);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create/update order for a table
router.post('/:tableId', async (req, res) => {
  try {
    const tableId = req.params.tableId;
    if (!tableId || tableId === 'null' || tableId === 'undefined') {
      return res.status(400).json({ error: 'Invalid table ID' });
    }

    const { items, tableName, isBulk } = req.body || {};
    const safeTableName = tableName || `Table ${tableId}`;
    const safeItems = Array.isArray(items)
      ? items.filter(i => i && i.name && i.price != null).map(i => ({
          dishId: i.dishId || '',
          name: i.name,
          price: Number(i.price) || 0,
          qty: Math.max(1, Number(i.qty) || 1),
          printedQty: Number(i.printedQty) || 0
        }))
      : [];

    const updateData = { items: safeItems, tableName: safeTableName, updatedAt: new Date() };
    if (typeof isBulk === 'boolean') updateData.isBulk = isBulk;

    const order = await ActiveOrder.findOneAndUpdate(
      { tableId },
      { $set: updateData },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    res.json(order);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST mark KOT printed (syncs printedQty with qty)
router.post('/:tableId/kot-printed', async (req, res) => {
  try {
    const tableId = req.params.tableId;
    const order = await ActiveOrder.findOne({ tableId });
    if (!order) return res.status(404).json({ error: 'Order not found' });

    if (Array.isArray(order.items)) {
      order.items.forEach(item => {
        item.printedQty = item.qty;
      });
    }
    order.kotNumber = (order.kotNumber || 1) + 1;
    order.updatedAt = new Date();
    await order.save();
    res.json(order);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST generate bill — saves to records, clears active order
router.post('/:tableId/checkout', async (req, res) => {
  try {
    const tableId = req.params.tableId;
    if (!tableId || tableId === 'null' || tableId === 'undefined') {
      return res.status(400).json({ error: 'Invalid table ID' });
    }

    // --- Subscription & Attempt Limit Verification ---
    const username = req.body.username || 'Nitin';
    let sub = await Subscription.findOne({ username: { $regex: new RegExp(`^${username}$`, 'i') } });
    if (!sub) {
      sub = await Subscription.create({ username, attempts: 0, isSubscribed: 0 });
    }

    const now = new Date();
    let hasActiveSubscription = false;

    if (sub.isSubscribed === 1) {
      if (sub.subscribedTill && new Date(sub.subscribedTill) >= now) {
        hasActiveSubscription = true;
      } else {
        // Expired subscription -> reset isSubscribed status automatically
        sub.isSubscribed = 0;
        await sub.save();
      }
    }

    if (!hasActiveSubscription) {
      if (sub.attempts >= 3) {
        return res.status(403).json({
          error: 'DB limit hit. Please increase storage to continue billing.'
        });
      }
    }

    const order = await ActiveOrder.findOne({ tableId });
    const fallbackItems = Array.isArray(req.body.items) ? req.body.items : [];
    const fallbackTableName = req.body.tableName || `Table ${tableId}`;

    const itemsToProcess = (order && Array.isArray(order.items) && order.items.length > 0)
      ? order.items
      : fallbackItems;
    const tableNameToUse = (order && order.tableName) ? order.tableName : fallbackTableName;

    if (!itemsToProcess || itemsToProcess.length === 0) {
      return res.status(400).json({ error: 'No items in order to bill' });
    }

    const safeItems = itemsToProcess.map(i => ({
      dishId: i.dishId || '',
      name: i.name || 'Item',
      price: Number(i.price) || 0,
      qty: Math.max(1, Number(i.qty) || 1)
    }));

    const totalQty = safeItems.reduce((s, i) => s + i.qty, 0);
    const subtotal = safeItems.reduce((s, i) => s + (i.price * i.qty), 0);
    const roundedTotal = Math.round(subtotal);
    const roundOff = parseFloat((roundedTotal - subtotal).toFixed(2));

    // Get next bill number safely
    let billNo = 1;
    const lastRecord = await Record.findOne().sort({ billNo: -1 });
    if (lastRecord && typeof lastRecord.billNo === 'number') {
      billNo = lastRecord.billNo + 1;
    }

    // Double check for duplicate billNo to guarantee uniqueness
    const exists = await Record.exists({ billNo });
    if (exists) {
      const maxRec = await Record.findOne().sort({ billNo: -1 });
      billNo = (maxRec && maxRec.billNo ? maxRec.billNo : billNo) + 1;
    }

    const dealerid = (req.body.dealerid || '1').toString().trim();
    const userid   = (req.body.userid || '1').toString().trim();

    const record = new Record({
      billNo,
      tableId,
      tableName: tableNameToUse,
      dealerid,
      userid,
      username,
      items:      safeItems,
      subtotal:   parseFloat(subtotal.toFixed(2)),
      roundOff:   roundOff !== 0 ? roundOff : 0,
      grandTotal: roundedTotal,
      totalQty,
      date:       new Date()
    });

    await record.save();

    // If checkout succeeds and user is not subscribed, increment attempts atomically in DB
    if (!hasActiveSubscription) {
      await Subscription.findOneAndUpdate(
        { username: { $regex: new RegExp(`^${username}$`, 'i') } },
        { $inc: { attempts: 1 } }
      );
    }

    if (order) {
      await ActiveOrder.findByIdAndDelete(order._id);
    } else {
      await ActiveOrder.findOneAndDelete({ tableId });
    }

    res.json(record);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE clear/cancel order
router.delete('/:tableId', async (req, res) => {
  try {
    await ActiveOrder.findOneAndDelete({ tableId: req.params.tableId });
    res.json({ message: 'Order cleared' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
