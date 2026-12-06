import {
  Bill,
  BusinessProfile,
  InvestmentRound,
  InvestmentRoundStatus,
  LedgerEntry,
  LineItem,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductCategory,
  ProductUnit,
  Shop,
} from '../types/models';

// Forwarded to PC localhost:5000 via `adb reverse tcp:5000 tcp:5000`
export const API_BASE_URL = 'http://127.0.0.1:5000/api';

let currentToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setAuthToken(token: string | null) {
  currentToken = token;
}

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

export interface OwnerUser {
  id: string;
  ownerName: string;
  username: string;
}

export interface AuthStatusResponse {
  initialized: boolean;
  businessName: string;
}

export interface AuthSessionResponse {
  token: string;
  owner: OwnerUser;
}

async function request<T>(
  path: string,
  options?: RequestInit,
  skipAuthCallback = false,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options?.headers as Record<string, string>) || {}),
  };

  if (currentToken && !headers.Authorization) {
    headers.Authorization = `Bearer ${currentToken}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const text = await response.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!response.ok) {
    if (response.status === 401 && !skipAuthCallback && unauthorizedHandler) {
      unauthorizedHandler();
    }
    const message = data?.error || `Request failed (${response.status})`;
    throw new Error(message);
  }
  return data as T;
}

export interface BootstrapResponse {
  businessProfile: BusinessProfile;
  products: Product[];
  shops: Shop[];
  orders: Order[];
  bills: Bill[];
  ledgerEntries: LedgerEntry[];
  investmentRounds: InvestmentRound[];
}

export interface InvestmentRoundInput {
  title?: string;
  roundDate?: string;
  investedAmount: number;
  otherExpenses?: number;
  soldAmount?: number;
  status?: InvestmentRoundStatus;
  notes?: string;
}

export interface RoundTransactionInput {
  type: 'cost' | 'sale';
  amount: number;
  date?: string;
  note?: string;
}

export interface ProductInput {
  name: string;
  modelCode?: string;
  category: ProductCategory;
  unit: ProductUnit;
  defaultPrice: number;
  isActive?: boolean;
}

export interface ShopInput {
  shopName: string;
  ownerName: string;
  phone?: string;
  cityArea?: string;
  address?: string;
  openingBalance?: number;
  notes?: string;
}

export interface LedgerEntryInput {
  shopId: string;
  entryDate?: string;
  entryType: 'payment' | 'return' | 'adjustment';
  amount: number;
  direction?: 'debit' | 'credit';
  paymentMethod?: PaymentMethod;
  referenceLabel?: string;
  notes?: string;
}

export interface BillInput {
  shopId: string;
  orderId?: string;
  billDate?: string;
  items: Omit<LineItem, 'id' | 'lineTotal'>[];
  discount?: number;
  paidAtBilling?: number;
  paymentMethod?: PaymentMethod;
  notes?: string;
}

export interface OrderInput {
  shopId: string;
  orderDate?: string;
  expectedDeliveryDate?: string;
  items: Omit<LineItem, 'id' | 'lineTotal'>[];
  notes?: string;
}

export const api = {
  health: () =>
    request<{ ok: boolean; dbState: string; dbName: string }>(
      '/health',
      undefined,
      true,
    ),

  authStatus: () =>
    request<AuthStatusResponse>('/auth/status', undefined, true),

  authSetup: (payload: {
    ownerName: string;
    businessName?: string;
    username: string;
    password: string;
  }) =>
    request<AuthSessionResponse>(
      '/auth/setup',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      true,
    ),

  authLogin: (payload: { username: string; password: string }) =>
    request<AuthSessionResponse>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      true,
    ),

  authMe: () => request<{ owner: OwnerUser }>('/auth/me', undefined, true),

  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    request<AuthSessionResponse>(
      '/auth/change-password',
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      true,
    ),

  bootstrap: () => request<BootstrapResponse>('/bootstrap'),

  updateProfile: (payload: Partial<BusinessProfile>) =>
    request<BusinessProfile>('/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  createProduct: (payload: ProductInput) =>
    request<Product>('/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateProduct: (id: string, payload: Partial<ProductInput>) =>
    request<Product>(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteProduct: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/products/${id}`, {
      method: 'DELETE',
    }),

  createShop: (payload: ShopInput) =>
    request<{ shop: Shop; openingEntry: LedgerEntry | null }>('/shops', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateShop: (id: string, payload: Partial<ShopInput>) =>
    request<{ shop: Shop; openingEntry: LedgerEntry | null }>(`/shops/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteShop: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/shops/${id}`, {
      method: 'DELETE',
    }),

  createLedgerEntry: (payload: LedgerEntryInput) =>
    request<LedgerEntry>('/ledger', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteLedgerEntry: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/ledger/${id}`, {
      method: 'DELETE',
    }),

  createBill: (payload: BillInput) =>
    request<{
      bill: Bill;
      ledgerEntries: LedgerEntry[];
      updatedOrder: Order | null;
    }>('/bills', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  voidBill: (id: string) =>
    request<{ bill: Bill; reversalEntries: LedgerEntry[] }>(
      `/bills/${id}/void`,
      { method: 'PATCH' },
    ),

  deleteBill: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/bills/${id}`, {
      method: 'DELETE',
    }),

  getBillPdfLink: (id: string, format?: 'A4' | 'thermal_80mm') =>
    request<{ path: string; filename: string; format: string }>(
      `/bills/${id}/pdf-link`,
      {
        method: 'POST',
        body: JSON.stringify(format ? { format } : {}),
      },
    ),

  createOrder: (payload: OrderInput) =>
    request<Order>('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateOrder: (id: string, payload: Partial<OrderInput>) =>
    request<Order>(`/orders/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  updateOrderStatus: (id: string, status: OrderStatus) =>
    request<Order>(`/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  deleteOrder: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/orders/${id}`, {
      method: 'DELETE',
    }),

  createInvestmentRound: (payload: InvestmentRoundInput) =>
    request<InvestmentRound>('/investment-rounds', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateInvestmentRound: (id: string, payload: Partial<InvestmentRoundInput>) =>
    request<InvestmentRound>(`/investment-rounds/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  addRoundTransaction: (id: string, payload: RoundTransactionInput) =>
    request<InvestmentRound>(`/investment-rounds/${id}/transactions`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteRoundTransaction: (id: string, txId: string) =>
    request<InvestmentRound>(`/investment-rounds/${id}/transactions/${txId}`, {
      method: 'DELETE',
    }),

  deleteInvestmentRound: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/investment-rounds/${id}`, {
      method: 'DELETE',
    }),
};
