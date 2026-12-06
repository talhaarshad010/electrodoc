export type ProductUnit = 'Piece' | 'Carton' | 'Dozen';
export type ProductCategory =
  | 'Dry Iron'
  | 'Steam Iron'
  | 'Heavy Weight'
  | 'Spare Parts';

export interface Product {
  id: string;
  name: string;
  modelCode: string;
  category: ProductCategory;
  unit: ProductUnit;
  defaultPrice: number;
  isActive: boolean;
}

export interface Shop {
  id: string;
  shopName: string;
  ownerName: string;
  phone: string;
  cityArea: string;
  address?: string;
  openingBalance: number;
  notes?: string;
  isActive: boolean;
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'dispatched'
  | 'billed'
  | 'cancelled';

export interface LineItem {
  id?: string;
  productId: string;
  itemName: string;
  unit: ProductUnit;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  shopId: string;
  orderDate: string;
  expectedDeliveryDate?: string;
  status: OrderStatus;
  items: LineItem[];
  totalAmount: number;
  notes?: string;
  convertedBillId?: string;
}

export type BillStatus = 'active' | 'void';

export type PaymentMethod =
  | 'cash'
  | 'bank_transfer'
  | 'jazzcash'
  | 'easypaisa'
  | 'cheque'
  | 'other';

export interface Bill {
  id: string;
  billNumber: string;
  shopId: string;
  orderId?: string;
  billDate: string;
  items: LineItem[];
  subtotal: number;
  discount: number;
  totalAmount: number;
  paidAtBilling: number;
  paymentMethod?: PaymentMethod;
  notes?: string;
  status: BillStatus;
}

export type LedgerEntryType =
  | 'opening'
  | 'bill'
  | 'payment'
  | 'return'
  | 'adjustment';

export interface LedgerEntry {
  id: string;
  shopId: string;
  entryDate: string;
  entryType: LedgerEntryType;
  referenceId?: string;
  referenceLabel?: string;
  debitAmount: number;
  creditAmount: number;
  paymentMethod?: PaymentMethod;
  notes?: string;
  createdAt?: string;
}

export interface LedgerRow extends LedgerEntry {
  runningBalance: number;
}

export interface BusinessProfile {
  id?: string;
  businessName: string;
  ownerName: string;
  phone: string;
  address: string;
  billPrefix: string;
  nextBillSeq?: number;
  nextOrderSeq?: number;
  nextRoundSeq?: number;
  defaultPrintFormat: 'A4' | 'thermal_80mm';
}

export type InvestmentRoundStatus = 'open' | 'closed';

export interface RoundTransaction {
  id: string;
  type: 'cost' | 'sale';
  amount: number;
  date: string;
  note?: string;
}

export interface InvestmentRound {
  id: string;
  roundNumber: string;
  title: string;
  roundDate: string;
  investedAmount: number;
  otherExpenses: number;
  soldAmount: number;
  status: InvestmentRoundStatus;
  notes?: string;
  transactions: RoundTransaction[];
}

export interface RoundMetrics {
  totalCost: number;
  soldAmount: number;
  profitLoss: number;
  roiPercent: number | null;
}

export function getRoundMetrics(round: {
  investedAmount: number;
  otherExpenses?: number;
  soldAmount: number;
}): RoundMetrics {
  const totalCost = (round.investedAmount || 0) + (round.otherExpenses || 0);
  const soldAmount = round.soldAmount || 0;
  const profitLoss = soldAmount - totalCost;
  const roiPercent =
    totalCost > 0 ? Math.round((profitLoss / totalCost) * 1000) / 10 : null;
  return { totalCost, soldAmount, profitLoss, roiPercent };
}
