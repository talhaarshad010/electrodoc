import express from 'express';
import { getOrCreateProfile } from '../models/BusinessProfile.js';

const router = express.Router();

router.get('/', async (_req, res, next) => {
  try {
    const profile = await getOrCreateProfile();
    res.json(profile.toJSON());
  } catch (err) {
    next(err);
  }
});

router.put('/', async (req, res, next) => {
  try {
    const profile = await getOrCreateProfile();
    const {
      businessName,
      ownerName,
      phone,
      address,
      billPrefix,
      defaultPrintFormat,
    } = req.body;

    if (businessName !== undefined) profile.businessName = String(businessName).trim();
    if (ownerName !== undefined) profile.ownerName = String(ownerName).trim();
    if (phone !== undefined) profile.phone = String(phone).trim();
    if (address !== undefined) profile.address = String(address).trim();
    if (billPrefix !== undefined) {
      const cleaned = String(billPrefix).trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (cleaned) profile.billPrefix = cleaned.slice(0, 6);
    }
    if (defaultPrintFormat === 'A4' || defaultPrintFormat === 'thermal_80mm') {
      profile.defaultPrintFormat = defaultPrintFormat;
    }

    await profile.save();
    res.json(profile.toJSON());
  } catch (err) {
    next(err);
  }
});

export default router;
