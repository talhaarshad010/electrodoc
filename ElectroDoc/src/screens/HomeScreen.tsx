import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  ClipboardList,
  FilePlus2,
  Plus,
  TrendingUp,
  WifiOff,
} from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card } from '../components/Card';
import { MetricCard } from '../components/MetricCard';
import { MonthFilterBar } from '../components/MonthFilterBar';
import { ScreenHeader } from '../components/ScreenHeader';
import { StatusBadge } from '../components/StatusBadge';
import { RootStackParamList } from '../navigation/types';
import { useAppStore } from '../store/AppStoreContext';
import { colors, radii, spacing, typography } from '../theme/theme';
import { getRoundMetrics } from '../types/models';
import {
  currentMonthKey,
  formatMonthLabel,
  formatPKR,
  formatShortDate,
  matchesMonth,
} from '../utils/format';

export function HomeScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    businessProfile,
    shops,
    bills,
    orders,
    ledgerEntries,
    investmentRounds,
    getShopBalance,
    getShopById,
    totals,
    loading,
    refreshing,
    connected,
    error,
    refreshAll,
  } = useAppStore();

  const [selectedMonth, setSelectedMonth] = useState<string | null>(
    currentMonthKey(),
  );

  const periodLabel = selectedMonth
    ? formatMonthLabel(selectedMonth)
    : 'All Time';

  const periodStats = useMemo(() => {
    const periodBills = bills.filter(
      b => b.status === 'active' && matchesMonth(b.billDate, selectedMonth),
    );
    const totalBilled = periodBills.reduce((s, b) => s + b.totalAmount, 0);

    const periodPayments = ledgerEntries.filter(
      e => e.entryType === 'payment' && matchesMonth(e.entryDate, selectedMonth),
    );
    const totalCollected = periodPayments.reduce(
      (s, e) => s + e.creditAmount,
      0,
    );

    const periodOpenOrders = orders.filter(
      o =>
        (o.status === 'pending' ||
          o.status === 'confirmed' ||
          o.status === 'dispatched') &&
        matchesMonth(o.orderDate, selectedMonth),
    ).length;

    const periodRounds = investmentRounds.filter(r =>
      matchesMonth(r.roundDate, selectedMonth),
    );
    const pl = periodRounds.reduce(
      (acc, r) => {
        const m = getRoundMetrics(r);
        acc.invested += m.totalCost;
        acc.sold += m.soldAmount;
        acc.net += m.profitLoss;
        return acc;
      },
      { invested: 0, sold: 0, net: 0 },
    );

    const periodEntries = ledgerEntries
      .filter(e => matchesMonth(e.entryDate, selectedMonth))
      .reverse()
      .slice(0, 5);

    return {
      billsCount: periodBills.length,
      totalBilled,
      totalCollected,
      periodOpenOrders,
      roundsCount: periodRounds.length,
      plInvested: pl.invested,
      plNet: pl.net,
      recentEntries: periodEntries,
    };
  }, [bills, ledgerEntries, orders, investmentRounds, selectedMonth]);

  const topPendingShops = useMemo(() => {
    return [...shops]
      .map(shop => ({
        shop,
        balance: getShopBalance(shop.id).remainingBalance,
      }))
      .filter(item => item.balance > 0)
      .sort((a, b) => b.balance - a.balance)
      .slice(0, 4);
  }, [shops, getShopBalance]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title="ElectroDoc"
        subtitle={businessProfile.businessName}
        rightElement={
          <StatusBadge
            label={connected ? 'MongoDB Live' : 'Offline'}
            tone={connected ? 'success' : 'danger'}
          />
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refreshAll} />
        }
        showsVerticalScrollIndicator={false}
      >
        {!connected && error ? (
          <Pressable onPress={refreshAll} style={styles.errorBanner}>
            <WifiOff size={16} color={colors.danger} />
            <Text style={styles.errorText}>{error} — Tap to retry</Text>
          </Pressable>
        ) : null}

        {loading ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.loadingText}>Syncing with MongoDB...</Text>
          </View>
        ) : null}

        {/* Month Filter Bar */}
        <MonthFilterBar
          selectedMonth={selectedMonth}
          onChange={setSelectedMonth}
        />

        {/* Primary Market Remaining Card (Always Live Overall Balance) */}
        <Card style={styles.heroCard}>
          <Text style={styles.heroLabel}>TOTAL MARKET REMAINING (BAQAYA)</Text>
          <Text style={styles.heroAmount}>
            {formatPKR(totals.totalMarketRemaining)}
          </Text>
          <Text style={styles.heroMeta}>
            Live total receivable across {shops.length} shop owner(s)
          </Text>
        </Card>

        {/* Period-Filtered KPI Metrics */}
        <View style={styles.metricsRow}>
          <MetricCard
            label={`Billed (${periodLabel})`}
            value={formatPKR(periodStats.totalBilled)}
            helper={`${periodStats.billsCount} active bill(s)`}
          />
          <View style={styles.gapMd} />
          <MetricCard
            label={`Collected (${periodLabel})`}
            value={formatPKR(periodStats.totalCollected)}
            helper="Payments received"
            tone="success"
          />
        </View>

        <View style={styles.metricsRow}>
          <MetricCard
            label={`Open Orders (${periodLabel})`}
            value={String(periodStats.periodOpenOrders)}
            helper="Awaiting billing"
            tone="warning"
          />
          <View style={styles.gapMd} />
          <MetricCard
            label="Shop Accounts"
            value={String(shops.length)}
            helper="Digital khata"
          />
        </View>

        {/* Period-Filtered Profit & Loss Card */}
        <Pressable
          onPress={() =>
            navigation.navigate('ProfitLoss', { initialMonth: selectedMonth })
          }
          style={({ pressed }) => pressed && styles.pressed}
        >
          <Card style={styles.plCard}>
            <View style={styles.plRow}>
              <View
                style={[
                  styles.plIconWrap,
                  {
                    backgroundColor:
                      periodStats.plNet >= 0
                        ? colors.successSoft
                        : colors.dangerSoft,
                  },
                ]}
              >
                <TrendingUp
                  size={18}
                  color={
                    periodStats.plNet >= 0 ? colors.success : colors.danger
                  }
                />
              </View>
              <View style={styles.rowLeft}>
                <Text style={styles.rowTitle}>
                  Profit & Loss ({periodLabel})
                </Text>
                <Text style={styles.rowSub}>
                  {periodStats.roundsCount} round(s) • Invested{' '}
                  {formatPKR(periodStats.plInvested)}
                </Text>
              </View>
              <View style={styles.rowRight}>
                <Text
                  style={[
                    styles.entryAmount,
                    {
                      color:
                        periodStats.plNet > 0
                          ? colors.success
                          : periodStats.plNet < 0
                          ? colors.danger
                          : colors.textPrimary,
                    },
                  ]}
                >
                  {formatPKR(periodStats.plNet, true)}
                </Text>
                <ChevronRight size={16} color={colors.textMuted} />
              </View>
            </View>
          </Card>
        </Pressable>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsRow}>
          <Pressable
            style={({ pressed }) => [
              styles.actionTile,
              pressed && styles.pressed,
            ]}
            onPress={() => navigation.navigate('BillForm')}
          >
            <View
              style={[
                styles.actionIcon,
                { backgroundColor: colors.accentSoft },
              ]}
            >
              <FilePlus2 size={18} color={colors.accent} />
            </View>
            <Text style={styles.actionText}>New Bill</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.actionTile,
              pressed && styles.pressed,
            ]}
            onPress={() => navigation.navigate('OrderForm')}
          >
            <View
              style={[
                styles.actionIcon,
                { backgroundColor: colors.warningSoft },
              ]}
            >
              <ClipboardList size={18} color={colors.warning} />
            </View>
            <Text style={styles.actionText}>New Order</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.actionTile,
              pressed && styles.pressed,
            ]}
            onPress={() => navigation.navigate('ShopForm')}
          >
            <View
              style={[
                styles.actionIcon,
                { backgroundColor: colors.successSoft },
              ]}
            >
              <Plus size={18} color={colors.success} />
            </View>
            <Text style={styles.actionText}>Add Shop</Text>
          </Pressable>
        </View>

        {/* Top Pending Shop Balances */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Highest Remaining Balances</Text>
        </View>

        <Card padded={false}>
          {topPendingShops.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                No pending balances yet. Add a shop or issue a bill to get
                started.
              </Text>
            </View>
          ) : (
            topPendingShops.map(({ shop, balance }, index) => (
              <Pressable
                key={shop.id}
                onPress={() =>
                  navigation.navigate('ShopLedger', { shopId: shop.id })
                }
                style={({ pressed }) => [
                  styles.listRow,
                  index < topPendingShops.length - 1 && styles.rowDivider,
                  pressed && styles.pressedRow,
                ]}
              >
                <View style={styles.rowLeft}>
                  <Text style={styles.rowTitle}>{shop.shopName}</Text>
                  <Text style={styles.rowSub}>
                    {shop.ownerName}
                    {shop.cityArea ? ` • ${shop.cityArea}` : ''}
                  </Text>
                </View>
                <View style={styles.rowRight}>
                  <Text style={styles.pendingAmount}>{formatPKR(balance)}</Text>
                  <ChevronRight size={16} color={colors.textMuted} />
                </View>
              </Pressable>
            ))
          )}
        </Card>

        {/* Recent Activity (Filtered by Month) */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Recent Activity ({periodLabel})
          </Text>
        </View>

        <Card padded={false}>
          {periodStats.recentEntries.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                No ledger activity recorded for {periodLabel}.
              </Text>
            </View>
          ) : (
            periodStats.recentEntries.map((entry, index) => {
              const shop = getShopById(entry.shopId);
              const isCredit = entry.creditAmount > 0;
              return (
                <Pressable
                  key={entry.id}
                  onPress={() => {
                    if (entry.entryType === 'bill' && entry.referenceId) {
                      navigation.navigate('BillDetail', {
                        billId: entry.referenceId,
                      });
                    } else if (shop) {
                      navigation.navigate('ShopLedger', { shopId: shop.id });
                    }
                  }}
                  style={[
                    styles.listRow,
                    index < periodStats.recentEntries.length - 1 &&
                      styles.rowDivider,
                  ]}
                >
                  <View
                    style={[
                      styles.entryIcon,
                      {
                        backgroundColor: isCredit
                          ? colors.successSoft
                          : colors.dangerSoft,
                      },
                    ]}
                  >
                    {isCredit ? (
                      <ArrowDownLeft size={16} color={colors.success} />
                    ) : (
                      <ArrowUpRight size={16} color={colors.danger} />
                    )}
                  </View>
                  <View style={styles.rowLeft}>
                    <Text style={styles.rowTitle}>
                      {shop?.shopName ?? 'Shop'}
                    </Text>
                    <Text style={styles.rowSub}>
                      {entry.referenceLabel ?? entry.entryType} •{' '}
                      {formatShortDate(entry.entryDate)}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.entryAmount,
                      {
                        color: isCredit ? colors.success : colors.textPrimary,
                      },
                    ]}
                  >
                    {isCredit
                      ? `+${formatPKR(entry.creditAmount)}`
                      : formatPKR(entry.debitAmount)}
                  </Text>
                </Pressable>
              );
            })
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  scroll: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: 32,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: radii.sm,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.danger,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  loadingText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  heroCard: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    marginBottom: spacing.md,
  },
  heroLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A3B8',
    letterSpacing: 0.6,
  },
  heroAmount: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.textInverse,
    marginTop: spacing.xs + 2,
    fontVariant: ['tabular-nums'],
  },
  heroMeta: {
    fontSize: 12,
    color: '#CBD5E1',
    marginTop: spacing.xs,
  },
  metricsRow: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  plCard: {
    marginBottom: spacing.sm,
    paddingVertical: spacing.md,
  },
  plRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  plIconWrap: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  gapMd: {
    width: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    ...typography.sectionTitle,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
  },
  actionTile: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
  },
  actionIcon: {
    width: 38,
    height: 38,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  pressed: {
    opacity: 0.75,
  },
  emptyCard: {
    padding: spacing.lg,
  },
  emptyText: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  pressedRow: {
    backgroundColor: colors.surfaceMuted,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLeft: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  rowSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  pendingAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.danger,
    fontVariant: ['tabular-nums'],
  },
  entryIcon: {
    width: 32,
    height: 32,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  entryAmount: {
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
