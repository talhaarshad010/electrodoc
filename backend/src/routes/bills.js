import express from 'express';
import { Bill } from '../models/Bill.js';
import { BusinessProfile, getOrCreateProfile } from '../models/BusinessProfile.js';
import { LedgerEntry } from '../models/LedgerEntry.js';
import { Order } from '../models/Order.js';
import { OwnerAccount } from '../models/OwnerAccount.js';
import { Shop } from '../models/Shop.js';
import { signToken, verifyToken } from '../utils/authCrypto.js';
import { streamBillPdf } from '../utils/billPdf.js';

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
    const bills = await Bill.find().sort({ createdAt: -1 });
    res.json(bills.map(b => b.toJSON()));
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const {
      shopId,
      orderId,
      billDate,
      items: rawItems,
      discount: rawDiscount,
      paidAtBilling: rawPaid,
      paymentMethod,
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

    const subtotal = Math.round(items.reduce((sum, i) => sum + i.lineTotal, 0) * 100) / 100;
    const discount = Math.max(0, Number(rawDiscount || 0));
    const totalAmount = Math.max(0, Math.round((subtotal - discount) * 100) / 100);
    const paidAtBilling = Math.max(0, Number(rawPaid || 0));

    // Ensure profile exists and atomically increment bill sequence
    await getOrCreateProfile();
    const updatedProfile = await BusinessProfile.findOneAndUpdate(
      { key: 'default' },
      { $inc: { nextBillSeq: 1 } },
      { new: false },
    );
    const seq = updatedProfile?.nextBillSeq || 1;
    const prefix = updatedProfile?.billPrefix || 'ED';
    const billNumber = `${prefix}-${String(seq).padStart(4, '0')}`;
    const dateStr = billDate || todayISO();

    const bill = await Bill.create({
      billNumber,
      shopId: shop._id,
      orderId: orderId ? String(orderId) : '',
      billDate: dateStr,
      items,
      subtotal,
      discount,
      totalAmount,
      paidAtBilling,
      paymentMethod: paymentMethod || 'cash',
      notes: notes ? String(notes).trim() : '',
      status: 'active',
    });

    const createdLedger = [];
    const billLedger = await LedgerEntry.create({
      shopId: shop._id,
      entryDate: dateStr,
      entryType: 'bill',
      referenceId: String(bill._id),
      referenceLabel: `Bill ${billNumber}`,
      debitAmount: totalAmount,
      creditAmount: 0,
      notes: notes ? String(notes).trim() : '',
    });
    createdLedger.push(billLedger.toJSON());

    if (paidAtBilling > 0) {
      const payLedger = await LedgerEntry.create({
        shopId: shop._id,
        entryDate: dateStr,
        entryType: 'payment',
        referenceId: String(bill._id),
        referenceLabel: `Paid on ${billNumber}`,
        debitAmount: 0,
        creditAmount: paidAtBilling,
        paymentMethod: paymentMethod || 'cash',
      });
      createdLedger.push(payLedger.toJSON());
    }

    let updatedOrder = null;
    if (orderId) {
      const order = await Order.findById(orderId);
      if (order) {
        order.status = 'billed';
        order.convertedBillId = String(bill._id);
        await order.save();
        updatedOrder = order.toJSON();
      }
    }

    res.status(201).json({
      bill: bill.toJSON(),
      ledgerEntries: createdLedger,
      updatedOrder,
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/void', async (req, res, next) => {
  try {
    const bill = await Bill.findById(req.params.id);
    if (!bill) {
      return res.status(404).json({ error: 'Bill not found' });
    }
    if (bill.status === 'void') {
      return res.status(400).json({ error: 'Bill is already void' });
    }

    bill.status = 'void';
    await bill.save();

    const dateStr = todayISO();
    const reversalEntries = [];

    // Reverse the billed debit with a credit adjustment
    if (bill.totalAmount > 0) {
      const revBill = await LedgerEntry.create({
        shopId: bill.shopId,
        entryDate: dateStr,
        entryType: 'adjustment',
        referenceId: String(bill._id),
        referenceLabel: `Void ${bill.billNumber}`,
        debitAmount: 0,
        creditAmount: bill.totalAmount,
        notes: 'Bill voided',
      });
      reversalEntries.push(revBill.toJSON());
    }

    // Reverse any payment recorded at billing time
    if (bill.paidAtBilling > 0) {
      const revPay = await LedgerEntry.create({
        shopId: bill.shopId,
        entryDate: dateStr,
        entryType: 'adjustment',
        referenceId: String(bill._id),
        referenceLabel: `Void Payment (${bill.billNumber})`,
        debitAmount: bill.paidAtBilling,
        creditAmount: 0,
        notes: 'Reversal of payment recorded on voided bill',
      });
      reversalEntries.push(revPay.toJSON());
    }

    res.json({
      bill: bill.toJSON(),
      reversalEntries,
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const bill = await Bill.findById(req.params.id);
    if (!bill) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    await LedgerEntry.deleteMany({ referenceId: String(bill._id) });

    if (bill.orderId) {
      const order = await Order.findById(bill.orderId);
      if (order && order.convertedBillId === String(bill._id)) {
        order.status = 'dispatched';
        order.convertedBillId = '';
        await order.save();
      }
    }

    await Bill.findByIdAndDelete(bill._id);
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
});

// Generate a short-lived signed download link for the mobile browser / PDF viewer
router.post('/:id/pdf-link', async (req, res, next) => {
  try {
    const bill = await Bill.findById(req.params.id);
    if (!bill) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    const profile = await getOrCreateProfile();
    const requested = req.body?.format;
    const format =
      requested === 'thermal_80mm' || requested === 'A4'
        ? requested
        : profile.defaultPrintFormat || 'A4';

    const secret = process.env.JWT_SECRET || req.owner.tokenSecret;
    const pdfToken = signToken(
      {
        sub: String(req.owner._id),
        purpose: 'bill_pdf',
        billId: String(bill._id),
        format,
      },
      secret,
      60 * 10, // valid for 10 minutes
    );

    res.json({
      path: `/bills/${bill._id}/pdf?format=${encodeURIComponent(format)}&t=${encodeURIComponent(pdfToken)}`,
      filename: `${bill.billNumber}.pdf`,
      format,
    });
  } catch (err) {
    next(err);
  }
});

export async function handleBillPdfDownload(req, res, next) {
  try {
    const owner = await OwnerAccount.findOne({ key: 'owner' });
    if (!owner) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const secret = process.env.JWT_SECRET || owner.tokenSecret;
    const header = req.headers.authorization || '';
    const bearerMatch = header.match(/^Bearer\s+(.+)$/i);
    const token = req.query.t ? String(req.query.t) : bearerMatch?.[1]?.trim();

    const payload = verifyToken(token, secret);
    if (!payload || payload.sub !== String(owner._id)) {
      return res.status(401).json({ error: 'Invalid or expired PDF link' });
    }
    if (payload.purpose === 'bill_pdf' && payload.billId !== req.params.id) {
      return res.status(403).json({ error: 'Token does not match bill' });
    }

    const bill = await Bill.findById(req.params.id);
    if (!bill) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    const [shop, profile, shopEntries] = await Promise.all([
      Shop.findById(bill.shopId),
      getOrCreateProfile(),
      LedgerEntry.find({ shopId: bill.shopId }),
    ]);

    const shopRemainingBalance = shopEntries.reduce(
      (sum, e) => sum + (e.debitAmount || 0) - (e.creditAmount || 0),
      0,
    );

    // Compute exact balance immediately prior to this bill
    const billIdStr = String(bill._id);
    const billCreatedMs = bill.createdAt ? new Date(bill.createdAt).getTime() : Date.now();
    const previousBalance = shopEntries.reduce((sum, e) => {
      if (String(e.referenceId || '') === billIdStr) return sum;
      const entryMs = e.createdAt ? new Date(e.createdAt).getTime() : 0;
      if (entryMs <= billCreatedMs) {
        return sum + (e.debitAmount || 0) - (e.creditAmount || 0);
      }
      return sum;
    }, 0);

    const requested = req.query.format ? String(req.query.format) : '';
    const format =
      requested === 'thermal_80mm' || requested === 'A4'
        ? requested
        : 'A4';

    const safeFilename = `${bill.billNumber.replace(/[^A-Za-z0-9_-]/g, '_')}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${safeFilename}"`,
    );

    streamBillPdf(res, {
      bill: bill.toJSON(),
      shop: shop ? shop.toJSON() : null,
      profile: profile.toJSON(),
      previousBalance,
      shopRemainingBalance,
      format,
    });
  } catch (err) {
    next(err);
  }
}

export default router;
