import mongoose from 'mongoose';

const businessProfileSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true },
    businessName: { type: String, required: true, default: 'Rana Iron Industries' },
    ownerName: { type: String, default: 'Owner' },
    phone: { type: String, default: '' },
    address: { type: String, default: '' },
    billPrefix: { type: String, default: 'ED' },
    nextBillSeq: { type: Number, default: 1 },
    nextOrderSeq: { type: Number, default: 1 },
    nextRoundSeq: { type: Number, default: 1 },
    defaultPrintFormat: {
      type: String,
      enum: ['A4', 'thermal_80mm'],
      default: 'A4',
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
      },
    },
  },
);

export const BusinessProfile = mongoose.model('BusinessProfile', businessProfileSchema);

export async function getOrCreateProfile() {
  let profile = await BusinessProfile.findOne({ key: 'default' });
  if (!profile) {
    profile = await BusinessProfile.create({
      key: 'default',
      businessName: 'Rana Iron Industries',
      ownerName: 'ElectroDoc Owner',
      phone: '0300-1234567',
      address: 'Industrial Area, Gujranwala',
      billPrefix: 'ED',
      nextBillSeq: 1,
      nextOrderSeq: 1,
      defaultPrintFormat: 'A4',
    });
  }
  return profile;
}
