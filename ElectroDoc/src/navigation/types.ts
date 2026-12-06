export type MainTabParamList = {
  Home: undefined;
  Shops: undefined;
  Orders: undefined;
  Bills: undefined;
  More: undefined;
};

export type RootStackParamList = {
  MainTabs: undefined;
  Products: undefined;
  BusinessProfile: undefined;
  ShopForm: { shopId?: string } | undefined;
  ShopLedger: { shopId: string };
  BillForm: { shopId?: string; fromOrderId?: string } | undefined;
  BillDetail: { billId: string };
  OrderForm: { orderId?: string; shopId?: string } | undefined;
  OrderDetail: { orderId: string };
  ProfitLoss: { initialMonth?: string | null } | undefined;
  ProfitLossForm: { roundId?: string } | undefined;
  ProfitLossDetail: { roundId: string };
};
