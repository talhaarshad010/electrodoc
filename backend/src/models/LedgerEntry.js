import mongoose from 'mongoose';

const ledgerEntrySchema = new mongoose.Schema(
  {
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
    entryDate: { type: String, required: true },
    entryType: {
      type: String,
      enum: ['opening', 'bill', 'payment', 'return', 'adjustment'],
      required: true,
    },
    referenceId: { type: String, default: '' },
    referenceLabel: { type: String, default: '' },
    debitAmount: { type: Number, default: 0, min: 0 },
    creditAmount: { type: Number, default: 0, min: 0 },
    paymentMethod: {
      type: String,
      enum: ['cash', 'bank_transfer', 'jazzcash', 'easypaisa', 'cheque', 'other'],
      default: undefined,
    },
    notes: { type: String, default: '', trim: true },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (_, ret) => {
        ret.id = String(ret._id);
        ret.shopId = String(ret.shopId);
        delete ret._id;
      },
    },
  },
);

export const LedgerEntry = mongoose.model('LedgerEntry', ledgerEntrySchema);
