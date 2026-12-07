import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  api,
  BillInput,
  InvestmentRoundInput,
  LedgerEntryInput,
  OrderInput,
  ProductInput,
  RoundTransactionInput,
  ShopInput,
} from '../api/client';
import { initialBusinessProfile } from '../data/sampleData';
import { loadBootstrapCache, saveBootstrapCache } from '../utils/tokenStorage';
import {
  Bill,
  BusinessProfile,
  getRoundMetrics,
  InvestmentRound,
  LedgerEntry,
  LedgerRow,
  Order,
  OrderStatus,
  Product,
  Shop,
} from '../types/models';

export interface ShopBalanceSummary {
  totalSupplied: number;
  totalReceived: number;
  remainingBalance: number;
}

interface AppStoreValue {
  businessProfile: BusinessProfile;
  products: Product[];
  shops: Shop[];
  orders: Order[];
  bills: Bill[];
  ledgerEntries: LedgerEntry[];
  investmentRounds: InvestmentRound[];
  loading: boolean;
  refreshing: boolean;
  connected: boolean;
  error: string | null;
  refreshAll: () => Promise<void>;
  getShopBalance: (shopId: string) => ShopBalanceSummary;
  getShopLedgerRows: (shopId: string) => LedgerRow[];
  getShopById: (shopId: string) => Shop | undefined;
  getOrderById: (orderId: string) => Order | undefined;
  getBillById: (billId: string) => Bill | undefined;
  getRoundById: (roundId: string) => InvestmentRound | undefined;
  totals: {
    totalMarketRemaining: number;
    totalSales: number;
    totalCollected: number;
    pendingOrdersCount: number;
  };
  profitSummary: {
    totalInvested: number;
    totalSold: number;
    netProfitLoss: number;
    overallRoi: number | null;
    openRoundsCount: number;
  };
  updateBusinessProfile: (profile: Partial<BusinessProfile>) => Promise<BusinessProfile>;
  createProduct: (input: ProductInput) => Promise<Product>;
  updateProduct: (id: string, input: Partial<ProductInput>) => Promise<Product>;
  deleteProduct: (id: string) => Promise<void>;
  createShop: (input: ShopInput) => Promise<Shop>;
  updateShop: (id: string, input: Partial<ShopInput>) => Promise<Shop>;
  deleteShop: (id: string) => Promise<void>;
  recordLedgerEntry: (input: LedgerEntryInput) => Promise<LedgerEntry>;
  deleteLedgerEntry: (id: string) => Promise<void>;
  createBill: (input: BillInput) => Promise<Bill>;
  voidBill: (id: string) => Promise<Bill>;
  deleteBill: (id: string) => Promise<void>;
  createOrder: (input: OrderInput) => Promise<Order>;
  updateOrder: (id: string, input: Partial<OrderInput>) => Promise<Order>;
  updateOrderStatus: (id: string, status: OrderStatus) => Promise<Order>;
  deleteOrder: (id: string) => Promise<void>;
  createInvestmentRound: (input: InvestmentRoundInput) => Promise<InvestmentRound>;
  updateInvestmentRound: (
    id: string,
    input: Partial<InvestmentRoundInput>,
  ) => Promise<InvestmentRound>;
  addRoundTransaction: (
    id: string,
    input: RoundTransactionInput,
  ) => Promise<InvestmentRound>;
  deleteRoundTransaction: (
    id: string,
    txId: string,
  ) => Promise<InvestmentRound>;
  deleteInvestmentRound: (id: string) => Promise<void>;
}

const AppStoreContext = createContext<AppStoreValue | null>(null);

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [businessProfile, setBusinessProfile] = useState<BusinessProfile>(
    initialBusinessProfile,
  );
  const [products, setProducts] = useState<Product[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [ledgerEntries, setLedgerEntries] = useState<LedgerEntry[]>([]);
  const [investmentRounds, setInvestmentRounds] = useState<InvestmentRound[]>(
    [],
  );

  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [connected, setConnected] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadBootstrap = useCallback(async (isRefresh = false, silent = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else if (!silent) {
        setLoading(true);
      }
      setError(null);
      const data = await api.bootstrap();
      setBusinessProfile(data.businessProfile);
      setProducts(data.products);
      setShops(data.shops);
      setOrders(data.orders);
      setBills(data.bills);
      setLedgerEntries(data.ledgerEntries);
      setInvestmentRounds(data.investmentRounds || []);
      setConnected(true);
      saveBootstrapCache(data).catch(() => {});
    } catch (err: any) {
      setConnected(false);
      setError(err?.message || 'Unable to connect to ElectroDoc server');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function hydrateAndSync() {
      const cached = await loadBootstrapCache();
      if (cached && active) {
        setBusinessProfile(cached.businessProfile);
        setProducts(cached.products || []);
        setShops(cached.shops || []);
        setOrders(cached.orders || []);
        setBills(cached.bills || []);
        setLedgerEntries(cached.ledgerEntries || []);
        setInvestmentRounds(cached.investmentRounds || []);
        setConnected(true);
        setLoading(false);
        loadBootstrap(false, true);
      } else if (active) {
        loadBootstrap(false, false);
      }
    }
    hydrateAndSync();
    return () => {
      active = false;
    };
  }, [loadBootstrap]);

  const refreshAll = useCallback(async () => {
    await loadBootstrap(true);
  }, [loadBootstrap]);

  const updateBusinessProfile = useCallback(
    async (payload: Partial<BusinessProfile>) => {
      const updated = await api.updateProfile(payload);
      setBusinessProfile(updated);
      return updated;
    },
    [],
  );

  const createProduct = useCallback(async (input: ProductInput) => {
    const created = await api.createProduct(input);
    setProducts(prev => [created, ...prev]);
    return created;
  }, []);

  const updateProduct = useCallback(
    async (id: string, input: Partial<ProductInput>) => {
      const updated = await api.updateProduct(id, input);
      setProducts(prev => prev.map(p => (p.id === id ? updated : p)));
      return updated;
    },
    [],
  );

  const deleteProduct = useCallback(async (id: string) => {
    await api.deleteProduct(id);
    setProducts(prev => prev.filter(p => p.id !== id));
  }, []);

  const createShop = useCallback(async (input: ShopInput) => {
    const res = await api.createShop(input);
    setShops(prev => [res.shop, ...prev]);
    if (res.openingEntry) {
      setLedgerEntries(prev => [...prev, res.openingEntry!]);
    }
    return res.shop;
  }, []);

  const updateShop = useCallback(
    async (id: string, input: Partial<ShopInput>) => {
      const res = await api.updateShop(id, input);
      setShops(prev => prev.map(s => (s.id === id ? res.shop : s)));
      // Sync opening ledger entry cleanly
      setLedgerEntries(prev => {
        const withoutOpening = prev.filter(
          e => !(e.shopId === id && e.entryType === 'opening'),
        );
        return res.openingEntry
          ? [res.openingEntry, ...withoutOpening]
          : withoutOpening;
      });
      return res.shop;
    },
    [],
  );

  const deleteShop = useCallback(async (id: string) => {
    await api.deleteShop(id);
    setShops(prev => prev.filter(s => s.id !== id));
    setLedgerEntries(prev => prev.filter(e => e.shopId !== id));
  }, []);

  const recordLedgerEntry = useCallback(async (input: LedgerEntryInput) => {
    const entry = await api.createLedgerEntry(input);
    setLedgerEntries(prev => [...prev, entry]);
    return entry;
  }, []);

  const deleteLedgerEntry = useCallback(async (id: string) => {
    await api.deleteLedgerEntry(id);
    setLedgerEntries(prev => prev.filter(e => e.id !== id));
  }, []);

  const createBill = useCallback(async (input: BillInput) => {
    const res = await api.createBill(input);
    setBills(prev => [res.bill, ...prev]);
    if (res.ledgerEntries.length > 0) {
      setLedgerEntries(prev => [...prev, ...res.ledgerEntries]);
    }
    if (res.updatedOrder) {
      setOrders(prev =>
        prev.map(o => (o.id === res.updatedOrder!.id ? res.updatedOrder! : o)),
      );
    }
    return res.bill;
  }, []);

  const voidBill = useCallback(async (id: string) => {
    const res = await api.voidBill(id);
    setBills(prev => prev.map(b => (b.id === id ? res.bill : b)));
    if (res.reversalEntries.length > 0) {
      setLedgerEntries(prev => [...prev, ...res.reversalEntries]);
    }
    return res.bill;
  }, []);

  const deleteBill = useCallback(async (id: string) => {
    await api.deleteBill(id);
    setBills(prev => prev.filter(b => b.id !== id));
    setLedgerEntries(prev => prev.filter(e => e.referenceId !== id));
    setOrders(prev =>
      prev.map(o =>
        o.convertedBillId === id
          ? { ...o, status: 'dispatched', convertedBillId: '' }
          : o,
      ),
    );
  }, []);

  const createOrder = useCallback(async (input: OrderInput) => {
    const created = await api.createOrder(input);
    setOrders(prev => [created, ...prev]);
    return created;
  }, []);

  const updateOrder = useCallback(
    async (id: string, input: Partial<OrderInput>) => {
      const updated = await api.updateOrder(id, input);
      setOrders(prev => prev.map(o => (o.id === id ? updated : o)));
      return updated;
    },
    [],
  );

  const updateOrderStatus = useCallback(
    async (id: string, status: OrderStatus) => {
      const updated = await api.updateOrderStatus(id, status);
      setOrders(prev => prev.map(o => (o.id === id ? updated : o)));
      return updated;
    },
    [],
  );

  const deleteOrder = useCallback(async (id: string) => {
    await api.deleteOrder(id);
    setOrders(prev => prev.filter(o => o.id !== id));
  }, []);

  const createInvestmentRound = useCallback(
    async (input: InvestmentRoundInput) => {
      const created = await api.createInvestmentRound(input);
      setInvestmentRounds(prev => [created, ...prev]);
      return created;
    },
    [],
  );

  const updateInvestmentRound = useCallback(
    async (id: string, input: Partial<InvestmentRoundInput>) => {
      const updated = await api.updateInvestmentRound(id, input);
      setInvestmentRounds(prev => prev.map(r => (r.id === id ? updated : r)));
      return updated;
    },
    [],
  );

  const addRoundTransaction = useCallback(
    async (id: string, input: RoundTransactionInput) => {
      const updated = await api.addRoundTransaction(id, input);
      setInvestmentRounds(prev => prev.map(r => (r.id === id ? updated : r)));
      return updated;
    },
    [],
  );

  const deleteRoundTransaction = useCallback(
    async (id: string, txId: string) => {
      const updated = await api.deleteRoundTransaction(id, txId);
      setInvestmentRounds(prev => prev.map(r => (r.id === id ? updated : r)));
      return updated;
    },
    [],
  );

  const deleteInvestmentRound = useCallback(async (id: string) => {
    await api.deleteInvestmentRound(id);
    setInvestmentRounds(prev => prev.filter(r => r.id !== id));
  }, []);

  const value = useMemo<AppStoreValue>(() => {
    const getShopBalance = (shopId: string): ShopBalanceSummary => {
      let totalSupplied = 0;
      let totalReceived = 0;
      for (const entry of ledgerEntries) {
        if (entry.shopId === shopId) {
          totalSupplied += entry.debitAmount;
          totalReceived += entry.creditAmount;
        }
      }
      return {
        totalSupplied,
        totalReceived,
        remainingBalance: totalSupplied - totalReceived,
      };
    };

    const getShopLedgerRows = (shopId: string): LedgerRow[] => {
      const shopEntries = ledgerEntries
        .filter(e => e.shopId === shopId)
        .sort((a, b) => {
          const dateCmp = a.entryDate.localeCompare(b.entryDate);
          if (dateCmp !== 0) return dateCmp;
          return (a.createdAt || '').localeCompare(b.createdAt || '');
        });

      let running = 0;
      return shopEntries.map(entry => {
        running += entry.debitAmount - entry.creditAmount;
        return {
          ...entry,
          runningBalance: running,
        };
      });
    };

    const getShopById = (shopId: string) =>
      shops.find(shop => shop.id === shopId);

    const getOrderById = (orderId: string) =>
      orders.find(order => order.id === orderId);

    const getBillById = (billId: string) =>
      bills.find(bill => bill.id === billId);

    const getRoundById = (roundId: string) =>
      investmentRounds.find(round => round.id === roundId);

    const profitTotals = investmentRounds.reduce(
      (acc, round) => {
        const m = getRoundMetrics(round);
        acc.totalInvested += m.totalCost;
        acc.totalSold += m.soldAmount;
        acc.netProfitLoss += m.profitLoss;
        if (round.status === 'open') acc.openRoundsCount += 1;
        return acc;
      },
      { totalInvested: 0, totalSold: 0, netProfitLoss: 0, openRoundsCount: 0 },
    );

    const overallRoi =
      profitTotals.totalInvested > 0
        ? Math.round(
            (profitTotals.netProfitLoss / profitTotals.totalInvested) * 1000,
          ) / 10
        : null;

    const totalMarketRemaining = shops.reduce(
      (sum, shop) => sum + Math.max(0, getShopBalance(shop.id).remainingBalance),
      0,
    );

    const totalSales = bills
      .filter(b => b.status === 'active')
      .reduce((sum, b) => sum + b.totalAmount, 0);

    const totalCollected = ledgerEntries
      .filter(e => e.entryType === 'payment')
      .reduce((sum, e) => sum + e.creditAmount, 0);

    const pendingOrdersCount = orders.filter(
      o =>
        o.status === 'pending' ||
        o.status === 'confirmed' ||
        o.status === 'dispatched',
    ).length;

    return {
      businessProfile,
      products,
      shops,
      orders,
      bills,
      ledgerEntries,
      investmentRounds,
      loading,
      refreshing,
      connected,
      error,
      refreshAll,
      getShopBalance,
      getShopLedgerRows,
      getShopById,
      getOrderById,
      getBillById,
      getRoundById,
      totals: {
        totalMarketRemaining,
        totalSales,
        totalCollected,
        pendingOrdersCount,
      },
      profitSummary: {
        ...profitTotals,
        overallRoi,
      },
      updateBusinessProfile,
      createProduct,
      updateProduct,
      deleteProduct,
      createShop,
      updateShop,
      deleteShop,
      recordLedgerEntry,
      deleteLedgerEntry,
      createBill,
      voidBill,
      deleteBill,
      createOrder,
      updateOrder,
      updateOrderStatus,
      deleteOrder,
      createInvestmentRound,
      updateInvestmentRound,
      addRoundTransaction,
      deleteRoundTransaction,
      deleteInvestmentRound,
    };
  }, [
    businessProfile,
    products,
    shops,
    orders,
    bills,
    ledgerEntries,
    investmentRounds,
    loading,
    refreshing,
    connected,
    error,
    refreshAll,
    updateBusinessProfile,
    createProduct,
    updateProduct,
    deleteProduct,
    createShop,
    updateShop,
    deleteShop,
    recordLedgerEntry,
    deleteLedgerEntry,
    createBill,
    voidBill,
    deleteBill,
    createOrder,
    updateOrder,
    updateOrderStatus,
    deleteOrder,
    createInvestmentRound,
    updateInvestmentRound,
    addRoundTransaction,
    deleteRoundTransaction,
    deleteInvestmentRound,
  ]);

  return (
    <AppStoreContext.Provider value={value}>
      {children}
    </AppStoreContext.Provider>
  );
}

export function useAppStore(): AppStoreValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error('useAppStore must be used inside AppStoreProvider');
  }
  return ctx;
}
