import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    modelCode: { type: String, default: '', trim: true },
    category: {
      type: String,
      enum: ['Dry Iron', 'Steam Iron', 'Heavy Weight', 'Spare Parts'],
      default: 'Dry Iron',
    },
    unit: {
      type: String,
      enum: ['Piece', 'Carton', 'Dozen'],
      default: 'Piece',
    },
    defaultPrice: { type: Number, required: true, min: 0 },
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

export const Product = mongoose.model('Product', productSchema);
