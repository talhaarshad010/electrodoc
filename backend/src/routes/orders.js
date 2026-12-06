import express from 'express';
import { BusinessProfile, getOrCreateProfile } from '../models/BusinessProfile.js';
import { Order } from '../models/Order.js';
import { Shop } from '../models/Shop.js';

const router = express.Router();

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function normalizeItems(rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return null;
  }
  const normalized = [];
  for (const item of rawItems) {
    const qty = Number(item.quantity);
    const price = Number(item.unitPrice);
    if (!item.itemName || Number.isNaN(qty) || qty <= 0 || Number.isNaN(price) || price < 0) {
      return null;
    }
    const lineTotal = Math.round(qty * price * 100) / 100;
    normalized.push({
      productId: item.productId ? String(item.productId) : '',
      itemName: String(item.itemName).trim(),
      unit: item.unit || 'Piece',
      quantity: qty,
      unitPrice: price,
      lineTotal,
    });
  }
  return normalized;
}

router.get('/', async (_req, res, next) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders.map(o => o.toJSON()));
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const {
      shopId,
      orderDate,
      expectedDeliveryDate,
      items: rawItems,
      notes,
    } = req.body;

    if (!shopId) {
      return res.status(400).json({ error: 'Shop is required' });
    }
    const shop = await Shop.findById(shopId);
    if (!shop) {
      return res.status(404).json({ error: 'Shop not found' });
    }

    const items = normalizeItems(rawItems);
    if (!items) {
      return res.status(400).json({ error: 'At least one valid item is required' });
    }

    const totalAmount = Math.round(items.reduce((sum, i) => sum + i.lineTotal, 0) * 100) / 100;

    await getOrCreateProfile();
    const updatedProfile = await BusinessProfile.findOneAndUpdate(
      { key: 'default' },
      { $inc: { nextOrderSeq: 1 } },
      { new: false },
    );
    const seq = updatedProfile?.nextOrderSeq || 1;
    const orderNumber = `ORD-${String(seq).padStart(4, '0')}`;

    const order = await Order.create({
      orderNumber,
      shopId: shop._id,
      orderDate: orderDate || todayISO(),
      expectedDeliveryDate: expectedDeliveryDate ? String(expectedDeliveryDate).trim() : '',
      status: 'pending',
      items,
      totalAmount,
      notes: notes ? String(notes).trim() : '',
    });

    res.status(201).json(order.toJSON());
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const {
      shopId,
      orderDate,
      expectedDeliveryDate,
      items: rawItems,
      notes,
      status,
    } = req.body;

    if (shopId !== undefined) {
      const shop = await Shop.findById(shopId);
      if (!shop) return res.status(404).json({ error: 'Shop not found' });
      order.shopId = shop._id;
    }
    if (orderDate !== undefined) order.orderDate = String(orderDate);
    if (expectedDeliveryDate !== undefined) {
      order.expectedDeliveryDate = String(expectedDeliveryDate).trim();
    }
    if (notes !== undefined) order.notes = String(notes).trim();
    if (status !== undefined) order.status = status;

    if (rawItems !== undefined) {
      const items = normalizeItems(rawItems);
      if (!items) {
        return res.status(400).json({ error: 'At least one valid item is required' });
      }
      order.items = items;
      order.totalAmount = Math.round(items.reduce((sum, i) => sum + i.lineTotal, 0) * 100) / 100;
    }

    await order.save();
    res.json(order.toJSON());
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', async (req, res, next) => {
  try {
    const allowed = ['pending', 'confirmed', 'dispatched', 'billed', 'cancelled'];
    const { status } = req.body;
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Invalid order status' });
    }
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true },
    );
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json(order.toJSON());
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await Order.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
});

export default router;
