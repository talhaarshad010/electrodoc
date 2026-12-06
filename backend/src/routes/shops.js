import express from 'express';
import { Shop } from '../models/Shop.js';
import { LedgerEntry } from '../models/LedgerEntry.js';
import { Bill } from '../models/Bill.js';
import { Order } from '../models/Order.js';

const router = express.Router();

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

router.get('/', async (_req, res, next) => {
  try {
    const shops = await Shop.find().sort({ createdAt: -1 });
    res.json(shops.map(s => s.toJSON()));
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const {
      shopName,
      ownerName,
      phone,
      cityArea,
      address,
      openingBalance,
      notes,
    } = req.body;

    if (!shopName || !String(shopName).trim()) {
      return res.status(400).json({ error: 'Shop name is required' });
    }
    if (!ownerName || !String(ownerName).trim()) {
      return res.status(400).json({ error: 'Owner name is required' });
    }

    const opening = Number(openingBalance || 0);
    if (Number.isNaN(opening) || opening < 0) {
      return res.status(400).json({ error: 'Opening balance must be 0 or greater' });
    }

    const shop = await Shop.create({
      shopName: String(shopName).trim(),
      ownerName: String(ownerName).trim(),
      phone: phone ? String(phone).trim() : '',
      cityArea: cityArea ? String(cityArea).trim() : '',
      address: address ? String(address).trim() : '',
      openingBalance: opening,
      notes: notes ? String(notes).trim() : '',
      isActive: true,
    });

    let openingEntry = null;
    if (opening > 0) {
      openingEntry = await LedgerEntry.create({
        shopId: shop._id,
        entryDate: todayISO(),
        entryType: 'opening',
        referenceLabel: 'Opening Balance',
        debitAmount: opening,
        creditAmount: 0,
        notes: 'Initial balance brought forward',
      });
    }

    res.status(201).json({
      shop: shop.toJSON(),
      openingEntry: openingEntry ? openingEntry.toJSON() : null,
    });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const shop = await Shop.findById(req.params.id);
    if (!shop) {
      return res.status(404).json({ error: 'Shop not found' });
    }

    const {
      shopName,
      ownerName,
      phone,
      cityArea,
      address,
      openingBalance,
      notes,
      isActive,
    } = req.body;

    if (shopName !== undefined) shop.shopName = String(shopName).trim();
    if (ownerName !== undefined) shop.ownerName = String(ownerName).trim();
    if (phone !== undefined) shop.phone = String(phone).trim();
    if (cityArea !== undefined) shop.cityArea = String(cityArea).trim();
    if (address !== undefined) shop.address = String(address).trim();
    if (notes !== undefined) shop.notes = String(notes).trim();
    if (isActive !== undefined) shop.isActive = Boolean(isActive);

    let updatedOpeningEntry = null;
    if (openingBalance !== undefined) {
      const opening = Number(openingBalance);
      if (Number.isNaN(opening) || opening < 0) {
        return res.status(400).json({ error: 'Opening balance must be 0 or greater' });
      }
      shop.openingBalance = opening;

      const existingOpening = await LedgerEntry.findOne({
        shopId: shop._id,
        entryType: 'opening',
      });

      if (opening > 0) {
        if (existingOpening) {
          existingOpening.debitAmount = opening;
          await existingOpening.save();
          updatedOpeningEntry = existingOpening.toJSON();
        } else {
          const created = await LedgerEntry.create({
            shopId: shop._id,
            entryDate: todayISO(),
            entryType: 'opening',
            referenceLabel: 'Opening Balance',
            debitAmount: opening,
            creditAmount: 0,
            notes: 'Initial balance brought forward',
          });
          updatedOpeningEntry = created.toJSON();
        }
      } else if (existingOpening) {
        await LedgerEntry.findByIdAndDelete(existingOpening._id);
      }
    }

    await shop.save();
    res.json({
      shop: shop.toJSON(),
      openingEntry: updatedOpeningEntry,
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const shop = await Shop.findById(req.params.id);
    if (!shop) {
      return res.status(404).json({ error: 'Shop not found' });
    }

    const [billCount, orderCount] = await Promise.all([
      Bill.countDocuments({ shopId: shop._id }),
      Order.countDocuments({ shopId: shop._id }),
    ]);

    if (billCount > 0 || orderCount > 0) {
      return res.status(409).json({
        error: `Cannot delete shop with ${billCount} bill(s) and ${orderCount} order(s). Delete or clear them first.`,
      });
    }

    await LedgerEntry.deleteMany({ shopId: shop._id });
    await Shop.findByIdAndDelete(shop._id);
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
});

export default router;
