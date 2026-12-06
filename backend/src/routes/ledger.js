import express from 'express';
import { LedgerEntry } from '../models/LedgerEntry.js';
import { Shop } from '../models/Shop.js';

const router = express.Router();

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

router.get('/', async (req, res, next) => {
  try {
    const filter = req.query.shopId ? { shopId: req.query.shopId } : {};
    const entries = await LedgerEntry.find(filter).sort({
      entryDate: 1,
      createdAt: 1,
    });
    res.json(entries.map(e => e.toJSON()));
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const {
      shopId,
      entryDate,
      entryType,
      amount,
      direction,
      paymentMethod,
      referenceLabel,
      notes,
    } = req.body;

    if (!shopId) {
      return res.status(400).json({ error: 'Shop is required' });
    }
    const shop = await Shop.findById(shopId);
    if (!shop) {
      return res.status(404).json({ error: 'Shop not found' });
    }

    const numericAmount = Number(amount);
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ error: 'Amount must be greater than 0' });
    }

    const allowedTypes = ['payment', 'return', 'adjustment'];
    const type = allowedTypes.includes(entryType) ? entryType : 'payment';

    let debitAmount = 0;
    let creditAmount = 0;

    if (type === 'payment' || type === 'return') {
      creditAmount = numericAmount;
    } else {
      // adjustment can be either debit (adds to balance) or credit (reduces balance)
      if (direction === 'debit') {
        debitAmount = numericAmount;
      } else {
        creditAmount = numericAmount;
      }
    }

    const defaultLabel =
      type === 'payment'
        ? 'Payment Received'
        : type === 'return'
        ? 'Goods Returned'
        : direction === 'debit'
        ? 'Debit Adjustment'
        : 'Credit Adjustment';

    const entry = await LedgerEntry.create({
      shopId: shop._id,
      entryDate: entryDate || todayISO(),
      entryType: type,
      referenceLabel: referenceLabel ? String(referenceLabel).trim() : defaultLabel,
      debitAmount,
      creditAmount,
      paymentMethod: type === 'payment' ? paymentMethod || 'cash' : undefined,
      notes: notes ? String(notes).trim() : '',
    });

    res.status(201).json(entry.toJSON());
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const entry = await LedgerEntry.findById(req.params.id);
    if (!entry) {
      return res.status(404).json({ error: 'Ledger entry not found' });
    }
    if (entry.entryType === 'bill' && entry.referenceId) {
      return res.status(400).json({
        error: 'Bill ledger entries cannot be deleted directly. Void or delete the bill instead.',
      });
    }
    await LedgerEntry.findByIdAndDelete(entry._id);
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
});

export default router;
