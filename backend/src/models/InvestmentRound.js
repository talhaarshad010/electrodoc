import mongoose from 'mongoose';

const roundTransactionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['cost', 'sale'],
      required: true,
    },
    amount: { type: Number, required: true, min: 0.01 },
    date: { type: String, required: true },
    note: { type: String, default: '', trim: true },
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

const investmentRoundSchema = new mongoose.Schema(
  {
    roundNumber: { type: String, required: true, unique: true },
    title: { type: String, required: true, trim: true },
    roundDate: { type: String, required: true },
    investedAmount: { type: Number, required: true, min: 0 },
    otherExpenses: { type: Number, default: 0, min: 0 },
    soldAmount: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ['open', 'closed'],
      default: 'open',
    },
    notes: { type: String, default: '', trim: true },
    transactions: { type: [roundTransactionSchema], default: [] },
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

export const InvestmentRound = mongoose.model(
  'InvestmentRound',
  investmentRoundSchema,
);
