import mongoose from 'mongoose';
import { lineItemSchema } from './Order.js';

const billSchema = new mongoose.Schema(
  {
    billNumber: { type: String, required: true, unique: true },
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
    orderId: { type: String, default: '' },
    billDate: { type: String, required: true },
    items: { type: [lineItemSchema], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paidAtBilling: { type: Number, default: 0, min: 0 },
    paymentMethod: {
      type: String,
      enum: ['cash', 'bank_transfer', 'jazzcash', 'easypaisa', 'cheque', 'other'],
      default: 'cash',
    },
    notes: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['active', 'void'],
      default: 'active',
    },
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

export const Bill = mongoose.model('Bill', billSchema);
