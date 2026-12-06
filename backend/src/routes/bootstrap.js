import express from 'express';
import { getOrCreateProfile } from '../models/BusinessProfile.js';
import { Product } from '../models/Product.js';
import { Shop } from '../models/Shop.js';
import { Order } from '../models/Order.js';
import { Bill } from '../models/Bill.js';
import { LedgerEntry } from '../models/LedgerEntry.js';
import { InvestmentRound } from '../models/InvestmentRound.js';

const router = express.Router();

router.get('/', async (_req, res, next) => {
  try {
    const [
      businessProfile,
      products,
      shops,
      orders,
      bills,
      ledgerEntries,
      investmentRounds,
    ] = await Promise.all([
      getOrCreateProfile(),
      Product.find().sort({ createdAt: -1 }),
      Shop.find().sort({ createdAt: -1 }),
      Order.find().sort({ createdAt: -1 }),
      Bill.find().sort({ createdAt: -1 }),
      LedgerEntry.find().sort({ entryDate: 1, createdAt: 1 }),
      InvestmentRound.find().sort({ roundDate: -1, createdAt: -1 }),
    ]);

    res.json({
      businessProfile: businessProfile.toJSON(),
      products: products.map(p => p.toJSON()),
      shops: shops.map(s => s.toJSON()),
      orders: orders.map(o => o.toJSON()),
      bills: bills.map(b => b.toJSON()),
      ledgerEntries: ledgerEntries.map(l => l.toJSON()),
      investmentRounds: investmentRounds.map(r => r.toJSON()),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
