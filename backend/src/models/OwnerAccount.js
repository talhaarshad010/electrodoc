import crypto from 'node:crypto';
import mongoose from 'mongoose';

const ownerAccountSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'owner', unique: true },
    ownerName: { type: String, required: true, trim: true },
    username: { type: String, required: true, trim: true, lowercase: true },
    passwordHash: { type: String, required: true },
    tokenSecret: {
      type: String,
      required: true,
      default: () => crypto.randomBytes(32).toString('hex'),
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (_, ret) => {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.key;
        delete ret.passwordHash;
        delete ret.tokenSecret;
      },
    },
  },
);

export const OwnerAccount = mongoose.model('OwnerAccount', ownerAccountSchema);
