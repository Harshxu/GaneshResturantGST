const express     = require('express');
const router      = express.Router();
const ActiveOrder = require('../models/ActiveOrder');
const Record      = require('../models/Record');

// GET all active orders (for billing tab overview)
router.get('/', async (req, res) => {
  try {
    const orders = await ActiveOrder.find();
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET order for a specific table
router.get('/:tableId', async (req, res) => {
  try {
    const order = await ActiveOrder.findOne({ tableId: req.params.tableId });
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

    const { items, tableName } = req.body || {};
    const safeTableName = tableName || `Table ${tableId}`;
    const safeItems = Array.isArray(items)
      ? items.filter(i => i && i.name && i.price != null).map(i => ({
          dishId: i.dishId || '',
          name: i.name,
          price: Number(i.price) || 0,
          qty: Math.max(1, Number(i.qty) || 1)
        }))
      : [];

    const order = await ActiveOrder.findOneAndUpdate(
      { tableId },
      { $set: { items: safeItems, tableName: safeTableName, updatedAt: new Date() } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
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

    let order = await ActiveOrder.findOne({ tableId });

    // Fallback to items sent in request body if DB order is not found or empty
    const reqItems = req.body && Array.isArray(req.body.items) ? req.body.items : null;
    const items = (order && Array.isArray(order.items) && order.items.length > 0)
      ? order.items
      : reqItems;

    const tableName = (order && order.tableName) || (req.body && req.body.tableName) || `Table ${tableId}`;

    if (!items || items.length === 0) {
      return res.status(400).json({ error: 'Order has no items' });
    }

    const safeItems = items.filter(i => i && i.name && i.price != null).map(i => ({
      dishId: i.dishId || '',
      name: String(i.name),
      price: Number(i.price) || 0,
      qty: Math.max(1, Number(i.qty) || 1)
    }));

    if (safeItems.length === 0) {
      return res.status(400).json({ error: 'Order has no valid items' });
    }

    // Calculate totals (no GST)
    const subtotal  = safeItems.reduce((sum, item) => sum + item.price * item.qty, 0);
    const roundedTotal = Math.round(subtotal);
    const roundOff  = parseFloat((roundedTotal - subtotal).toFixed(2));
    const totalQty  = safeItems.reduce((sum, item) => sum + item.qty, 0);

    // Auto-increment bill number safely starting from 1
    const lastRecord = await Record.findOne().sort({ billNo: -1 }).select('billNo');
    let billNo = 1;
    if (lastRecord && typeof lastRecord.billNo === 'number' && lastRecord.billNo >= 1) {
      billNo = lastRecord.billNo + 1;
    }

    // Double check for duplicate billNo to guarantee uniqueness
    const exists = await Record.exists({ billNo });
    if (exists) {
      const maxRec = await Record.findOne().sort({ billNo: -1 });
      billNo = (maxRec && maxRec.billNo ? maxRec.billNo : billNo) + 1;
    }

    const record = new Record({
      billNo,
      tableId,
      tableName,
      items:      safeItems,
      subtotal:   parseFloat(subtotal.toFixed(2)),
      roundOff:   roundOff !== 0 ? roundOff : 0,
      grandTotal: roundedTotal,
      totalQty,
      date:       new Date()
    });

    await record.save();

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
