import cors from 'cors';
import express from 'express';
import mongoose from 'mongoose';
import { config } from './config.js';
import { requireAuth } from './middleware/requireAuth.js';
import authRouter from './routes/auth.js';
import bootstrapRouter from './routes/bootstrap.js';
import profileRouter from './routes/profile.js';
import productsRouter from './routes/products.js';
import shopsRouter from './routes/shops.js';
import ledgerRouter from './routes/ledger.js';
import billsRouter, { handleBillPdfDownload } from './routes/bills.js';
import ordersRouter from './routes/orders.js';
import investmentRoundsRouter from './routes/investmentRounds.js';

let connectPromise = null;

export async function ensureDbConnected() {
  if (mongoose.connection.readyState === 1) {
    return;
  }
  if (!config.mongoUrl) {
    throw new Error('Missing MONGO_URL environment variable');
  }
  if (!connectPromise) {
    connectPromise = mongoose
      .connect(config.mongoUrl, {
        dbName: config.dbName,
        family: 4,
        serverSelectionTimeoutMS: 12000,
      })
      .then(() => {
        console.log(`Connected to MongoDB database: ${mongoose.connection.name}`);
      })
      .catch(err => {
        connectPromise = null;
        throw err;
      });
  }
  return connectPromise;
}

const app = express();

app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Root ping for Vercel health verification
app.get('/', (_req, res) => {
  res.json({
    ok: true,
    service: 'electrodoc-backend',
    endpoints: '/api/health',
  });
});

app.get('/api/health', async (_req, res) => {
  try {
    await ensureDbConnected();
  } catch (err) {
    return res.status(503).json({
      ok: false,
      service: 'electrodoc-backend',
      dbState: 'disconnected',
      error: err?.message || 'Database connection failed',
    });
  }
  res.json({
    ok: true,
    service: 'electrodoc-backend',
    dbState: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    dbName: mongoose.connection.name,
  });
});

// Ensure MongoDB connection is ready on every API request (serverless-safe)
app.use('/api', async (req, res, next) => {
  if (req.path === '/health') return next();
  try {
    await ensureDbConnected();
    next();
  } catch (err) {
    return res.status(503).json({
      error:
        'Database disconnected. Verify MONGO_URL and allow 0.0.0.0/0 in MongoDB Atlas → Network Access.',
    });
  }
});

// Public auth routes (status, one-time owner setup, login) + protected /me & /change-password
app.use('/api/auth', authRouter);

// Signed-link PDF download endpoint (verifies signed ?t= token or Bearer token)
app.get('/api/bills/:id/pdf', handleBillPdfDownload);

// Protected single-owner business routes
app.use('/api/bootstrap', requireAuth, bootstrapRouter);
app.use('/api/profile', requireAuth, profileRouter);
app.use('/api/products', requireAuth, productsRouter);
app.use('/api/shops', requireAuth, shopsRouter);
app.use('/api/ledger', requireAuth, ledgerRouter);
app.use('/api/bills', requireAuth, billsRouter);
app.use('/api/orders', requireAuth, ordersRouter);
app.use('/api/investment-rounds', requireAuth, investmentRoundsRouter);

// Error handler
app.use((err, _req, res, _next) => {
  console.error('[API Error]', err);
  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid ID format' });
  }
  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: err.message });
  }
  res.status(500).json({ error: err.message || 'Internal server error' });
});

export default app;
