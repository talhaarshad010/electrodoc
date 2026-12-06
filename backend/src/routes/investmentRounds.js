import express from 'express';
import { BusinessProfile, getOrCreateProfile } from '../models/BusinessProfile.js';
import { InvestmentRound } from '../models/InvestmentRound.js';

const router = express.Router();

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

router.get('/', async (_req, res, next) => {
  try {
    const rounds = await InvestmentRound.find().sort({
      roundDate: -1,
      createdAt: -1,
    });
    res.json(rounds.map(r => r.toJSON()));
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const {
      title,
      roundDate,
      investedAmount,
      otherExpenses,
      soldAmount,
      status,
      notes,
    } = req.body;

    const invested = Number(investedAmount);
    const expenses = Number(otherExpenses || 0);
    const sold = Number(soldAmount || 0);

    if (Number.isNaN(invested) || invested < 0) {
      return res.status(400).json({ error: 'Valid invested amount is required' });
    }
    if (Number.isNaN(expenses) || expenses < 0) {
      return res.status(400).json({ error: 'Other expenses must be 0 or greater' });
    }
    if (Number.isNaN(sold) || sold < 0) {
      return res.status(400).json({ error: 'Sold amount must be 0 or greater' });
    }

    await getOrCreateProfile();
    const updatedProfile = await BusinessProfile.findOneAndUpdate(
      { key: 'default' },
      { $inc: { nextRoundSeq: 1 } },
      { new: false },
    );
    const seq = updatedProfile?.nextRoundSeq || 1;
    const roundNumber = `INV-${String(seq).padStart(4, '0')}`;
    const dateStr = roundDate || todayISO();
    const cleanTitle =
      title && String(title).trim() ? String(title).trim() : `Investment Round #${seq}`;

    const initialTransactions = [];
    if (invested > 0) {
      initialTransactions.push({
        type: 'cost',
        amount: invested,
        date: dateStr,
        note: 'Initial purchase / investment',
      });
    }
    if (expenses > 0) {
      initialTransactions.push({
        type: 'cost',
        amount: expenses,
        date: dateStr,
        note: 'Extra expenses',
      });
    }
    if (sold > 0) {
      initialTransactions.push({
        type: 'sale',
        amount: sold,
        date: dateStr,
        note: 'Sale revenue',
      });
    }

    const round = await InvestmentRound.create({
      roundNumber,
      title: cleanTitle,
      roundDate: dateStr,
      investedAmount: invested,
      otherExpenses: expenses,
      soldAmount: sold,
      status: status === 'closed' ? 'closed' : 'open',
      notes: notes ? String(notes).trim() : '',
      transactions: initialTransactions,
    });

    res.status(201).json(round.toJSON());
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const round = await InvestmentRound.findById(req.params.id);
    if (!round) {
      return res.status(404).json({ error: 'Investment round not found' });
    }

    const {
      title,
      roundDate,
      investedAmount,
      otherExpenses,
      soldAmount,
      status,
      notes,
    } = req.body;

    if (title !== undefined && String(title).trim()) {
      round.title = String(title).trim();
    }
    if (roundDate !== undefined) round.roundDate = String(roundDate).trim();
    if (investedAmount !== undefined) {
      const val = Number(investedAmount);
      if (Number.isNaN(val) || val < 0) {
        return res.status(400).json({ error: 'Invalid invested amount' });
      }
      round.investedAmount = val;
    }
    if (otherExpenses !== undefined) {
      const val = Number(otherExpenses);
      if (Number.isNaN(val) || val < 0) {
        return res.status(400).json({ error: 'Invalid expenses amount' });
      }
      round.otherExpenses = val;
    }
    if (soldAmount !== undefined) {
      const val = Number(soldAmount);
      if (Number.isNaN(val) || val < 0) {
        return res.status(400).json({ error: 'Invalid sold amount' });
      }
      round.soldAmount = val;
    }
    if (status === 'open' || status === 'closed') {
      round.status = status;
    }
    if (notes !== undefined) round.notes = String(notes).trim();

    await round.save();
    res.json(round.toJSON());
  } catch (err) {
    next(err);
  }
});

// Add an incremental sale or extra cost entry to an existing investment round
router.post('/:id/transactions', async (req, res, next) => {
  try {
    const round = await InvestmentRound.findById(req.params.id);
    if (!round) {
      return res.status(404).json({ error: 'Investment round not found' });
    }

    const { type, amount, date, note } = req.body;
    if (type !== 'cost' && type !== 'sale') {
      return res.status(400).json({ error: 'Transaction type must be cost or sale' });
    }
    const num = Number(amount);
    if (Number.isNaN(num) || num <= 0) {
      return res.status(400).json({ error: 'Amount must be greater than 0' });
    }

    round.transactions.push({
      type,
      amount: num,
      date: date ? String(date).trim() : todayISO(),
      note: note ? String(note).trim() : type === 'sale' ? 'Sale added' : 'Expense added',
    });

    if (type === 'sale') {
      round.soldAmount = Math.round((round.soldAmount + num) * 100) / 100;
    } else {
      round.otherExpenses = Math.round((round.otherExpenses + num) * 100) / 100;
    }

    await round.save();
    res.status(201).json(round.toJSON());
  } catch (err) {
    next(err);
  }
});

// Delete a transaction entry and adjust totals
router.delete('/:id/transactions/:txId', async (req, res, next) => {
  try {
    const round = await InvestmentRound.findById(req.params.id);
    if (!round) {
      return res.status(404).json({ error: 'Investment round not found' });
    }

    const tx = round.transactions.id(req.params.txId);
    if (!tx) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    if (tx.type === 'sale') {
      round.soldAmount = Math.max(
        0,
        Math.round((round.soldAmount - tx.amount) * 100) / 100,
      );
    } else {
      // Subtract from otherExpenses first, then investedAmount if needed
      if (round.otherExpenses >= tx.amount) {
        round.otherExpenses =
          Math.round((round.otherExpenses - tx.amount) * 100) / 100;
      } else {
        const rem = tx.amount - round.otherExpenses;
        round.otherExpenses = 0;
        round.investedAmount = Math.max(
          0,
          Math.round((round.investedAmount - rem) * 100) / 100,
        );
      }
    }

    tx.deleteOne();
    await round.save();
    res.json(round.toJSON());
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await InvestmentRound.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Investment round not found' });
    }
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
});

export default router;
