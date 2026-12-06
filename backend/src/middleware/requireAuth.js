import { OwnerAccount } from '../models/OwnerAccount.js';
import { verifyToken } from '../utils/authCrypto.js';

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const token = match[1].trim();
    const owner = await OwnerAccount.findOne({ key: 'owner' });
    if (!owner) {
      return res.status(401).json({ error: 'Owner account not initialized' });
    }

    const secret = process.env.JWT_SECRET || owner.tokenSecret;
    const payload = verifyToken(token, secret);
    if (!payload || payload.sub !== String(owner._id)) {
      return res.status(401).json({ error: 'Session expired. Please sign in again.' });
    }

    req.owner = owner;
    next();
  } catch (err) {
    next(err);
  }
}
