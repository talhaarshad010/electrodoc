import mongoose from 'mongoose';

export const lineItemSchema = new mongoose.Schema(
  {
    productId: { type: String, default: '' },
    itemName: { type: String, required: true, trim: true },
    unit: {
      type: String,
      enum: ['Piece', 'Carton', 'Dozen'],
      default: 'Piece',
    },
    quantity: { type: Number, required: true, min: 0.01 },
    unitPrice: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  {
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        ret.id = String(ret._id);
        delete ret._id;
      },
    },
  },
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
    orderDate: { type: String, required: true },
    expectedDeliveryDate: { type: String, default: '' },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'dispatched', 'billed', 'cancelled'],
      default: 'pending',
    },
    items: { type: [lineItemSchema], required: true },
    totalAmount: { type: Number, required: true, min: 0 },
    notes: { type: String, default: '', trim: true },
    convertedBillId: { type: String, default: '' },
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

export const Order = mongoose.model('Order', orderSchema);
