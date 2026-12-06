import express from 'express';
import { getOrCreateProfile } from '../models/BusinessProfile.js';
import { OwnerAccount } from '../models/OwnerAccount.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { hashPassword, signToken, verifyPassword } from '../utils/authCrypto.js';

const router = express.Router();

// Check whether the single owner account has been created yet
router.get('/status', async (_req, res, next) => {
  try {
    const [owner, profile] = await Promise.all([
      OwnerAccount.findOne({ key: 'owner' }),
      getOrCreateProfile(),
    ]);
    res.json({
      initialized: Boolean(owner),
      businessName: profile.businessName,
    });
  } catch (err) {
    next(err);
  }
});

// One-time setup for the single owner account
router.post('/setup', async (req, res, next) => {
  try {
    const existing = await OwnerAccount.findOne({ key: 'owner' });
    if (existing) {
      return res.status(403).json({
        error: 'Owner account already exists. Please sign in instead.',
      });
    }

    const { ownerName, username, password, businessName } = req.body;
    const cleanName = String(ownerName || '').trim();
    const cleanUser = String(username || '').trim().toLowerCase();
    const cleanPass = String(password || '');

    if (!cleanName) {
      return res.status(400).json({ error: 'Owner name is required' });
    }
    if (cleanUser.length < 3) {
      return res
        .status(400)
        .json({ error: 'Username must be at least 3 characters' });
    }
    if (cleanPass.length < 4) {
      return res
        .status(400)
        .json({ error: 'Password / PIN must be at least 4 characters' });
    }

    const owner = await OwnerAccount.create({
      key: 'owner',
      ownerName: cleanName,
      username: cleanUser,
      passwordHash: hashPassword(cleanPass),
    });

    // Keep BusinessProfile owner/business name in sync on initial setup
    const profile = await getOrCreateProfile();
    profile.ownerName = cleanName;
    if (businessName && String(businessName).trim()) {
      profile.businessName = String(businessName).trim();
    }
    await profile.save();

    const secret = process.env.JWT_SECRET || owner.tokenSecret;
    const token = signToken(
      { sub: String(owner._id), username: owner.username },
      secret,
    );

    res.status(201).json({
      token,
      owner: owner.toJSON(),
    });
  } catch (err) {
    next(err);
  }
});

// Owner sign in
router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body;
    const cleanUser = String(username || '').trim().toLowerCase();
    const cleanPass = String(password || '');

    if (!cleanUser || !cleanPass) {
      return res
        .status(400)
        .json({ error: 'Username and password are required' });
    }

    const owner = await OwnerAccount.findOne({ key: 'owner' });
    if (!owner) {
      return res.status(404).json({
        error: 'No owner account found yet. Please complete initial setup.',
      });
    }

    if (
      owner.username !== cleanUser ||
      !verifyPassword(cleanPass, owner.passwordHash)
    ) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const secret = process.env.JWT_SECRET || owner.tokenSecret;
    const token = signToken(
      { sub: String(owner._id), username: owner.username },
      secret,
    );

    res.json({
      token,
      owner: owner.toJSON(),
    });
  } catch (err) {
    next(err);
  }
});

// Verify current session
router.get('/me', requireAuth, async (req, res) => {
  res.json({ owner: req.owner.toJSON() });
});

// Update owner password/PIN
router.put('/change-password', requireAuth, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!verifyPassword(String(currentPassword || ''), req.owner.passwordHash)) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }
    const cleanNew = String(newPassword || '');
    if (cleanNew.length < 4) {
      return res
        .status(400)
        .json({ error: 'New password / PIN must be at least 4 characters' });
    }

    req.owner.passwordHash = hashPassword(cleanNew);
    await req.owner.save();

    const secret = process.env.JWT_SECRET || req.owner.tokenSecret;
    const token = signToken(
      { sub: String(req.owner._id), username: req.owner.username },
      secret,
    );

    res.json({
      token,
      owner: req.owner.toJSON(),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
