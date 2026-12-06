import mongoose from 'mongoose';

const shopSchema = new mongoose.Schema(
  {
    shopName: { type: String, required: true, trim: true },
    ownerName: { type: String, required: true, trim: true },
    phone: { type: String, default: '', trim: true },
    cityArea: { type: String, default: '', trim: true },
    address: { type: String, default: '', trim: true },
    openingBalance: { type: Number, default: 0 },
    notes: { type: String, default: '', trim: true },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (_, ret) => {
        ret.id = String(ret._id);
        delete ret._id;
      },
    },
  },
);

export const Shop = mongoose.model('Shop', shopSchema);
