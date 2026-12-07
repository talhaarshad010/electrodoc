import React, { useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ChevronRight, Plus, TrendingDown, TrendingUp } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { MonthFilterBar } from '../components/MonthFilterBar';
import { ScreenHeader } from '../components/ScreenHeader';
import { StatusBadge } from '../components/StatusBadge';
import { RootStackParamList } from '../navigation/types';
import { useAppStore } from '../store/AppStoreContext';
import { colors, radii, spacing } from '../theme/theme';
import { getRoundMetrics } from '../types/models';
import {
  currentMonthKey,
  formatMonthLabel,
  formatPKR,
  formatShortDate,
  matchesMonth,
} from '../utils/format';

type RoundFilter = 'all' | 'open' | 'closed' | 'profit' | 'loss';

export function ProfitLossScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'ProfitLoss'>>();
  const { investmentRounds, refreshing, refreshAll } = useAppStore();

  const initialMonth =
    route.params && 'initialMonth' in route.params
      ? route.params.initialMonth ?? null
      : currentMonthKey();

  const [selectedMonth, setSelectedMonth] = useState<string | null>(
    initialMonth,
  );
  const [filter, setFilter] = useState<RoundFilter>('all');

  const periodLabel = selectedMonth
    ? formatMonthLabel(selectedMonth)
    : 'All Time';

  const monthRounds = useMemo(() => {
    return investmentRounds.filter(round =>
      matchesMonth(round.roundDate, selectedMonth),
    );
  }, [investmentRounds, selectedMonth]);

  const periodSummary = useMemo(() => {
    const totals = monthRounds.reduce(
      (acc, round) => {
        const m = getRoundMetrics(round);
        acc.totalInvested += m.totalCost;
        acc.totalSold += m.soldAmount;
        acc.netProfitLoss += m.profitLoss;
        return acc;
      },
      { totalInvested: 0, totalSold: 0, netProfitLoss: 0 },
    );
    const roi =
      totals.totalInvested > 0
        ? Math.round((totals.netProfitLoss / totals.totalInvested) * 1000) / 10
        : null;
    return { ...totals, roi };
  }, [monthRounds]);

  const filteredRounds = useMemo(() => {
    return monthRounds.filter(round => {
      const m = getRoundMetrics(round);
      if (filter === 'open') return round.status === 'open';
      if (filter === 'closed') return round.status === 'closed';
      if (filter === 'profit') return m.profitLoss > 0;
      if (filter === 'loss') return m.profitLoss < 0;
      return true;
    });
  }, [monthRounds, filter]);

  const isOverallProfit = periodSummary.netProfitLoss >= 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScreenHeader
        title="Profit & Loss"
        subtitle={`${monthRounds.length} round(s) in ${periodLabel}`}
        onBack={() => navigation.goBack()}
        rightElement={
          <Button
            label="New Round"
            compact
            icon={<Plus size={15} color={colors.textInverse} />}
            onPress={() => navigation.navigate('ProfitLossForm')}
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
        {/* Month Filter Bar */}
        <MonthFilterBar
          selectedMonth={selectedMonth}
          onChange={setSelectedMonth}
        />

        {/* Period Summary Card */}
        <Card style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <Text style={styles.heroLabel}>
              NET PROFIT / LOSS ({periodLabel.toUpperCase()})
            </Text>
            {periodSummary.roi !== null ? (
              <View
                style={[
                  styles.roiPill,
                  {
                    backgroundColor: isOverallProfit
                      ? 'rgba(34, 197, 94, 0.2)'
                      : 'rgba(239, 68, 68, 0.2)',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.roiPillText,
                    { color: isOverallProfit ? '#86EFAC' : '#FCA5A5' },
                  ]}
                >
                  {periodSummary.roi >= 0 ? '+' : ''}
                  {periodSummary.roi}% ROI
                </Text>
              </View>
            ) : null}
          </View>

          <Text
            style={[
              styles.heroAmount,
              {
                color:
                  periodSummary.netProfitLoss > 0
                    ? '#86EFAC'
                    : periodSummary.netProfitLoss < 0
                    ? '#FCA5A5'
                    : colors.textInverse,
              },
            ]}
          >
            {formatPKR(periodSummary.netProfitLoss, true)}
          </Text>

          <View style={styles.heroSplit}>
            <View style={styles.flexOne}>
              <Text style={styles.heroSubLabel}>Total Invested</Text>
              <Text style={styles.heroSubVal}>
                {formatPKR(periodSummary.totalInvested)}
              </Text>
            </View>
            <View style={styles.heroDivider} />
            <View style={styles.flexOne}>
              <Text style={styles.heroSubLabel}>Total Sold</Text>
              <Text style={styles.heroSubVal}>
                {formatPKR(periodSummary.totalSold)}
              </Text>
            </View>
          </View>
        </Card>

        {/* Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {(
            [
              { key: 'all', label: 'All Rounds' },
              { key: 'open', label: 'Open' },
              { key: 'closed', label: 'Completed' },
              { key: 'profit', label: 'Profit' },
              { key: 'loss', label: 'Loss' },
            ] as { key: RoundFilter; label: string }[]
          ).map(item => {
            const active = filter === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setFilter(item.key)}
                style={[styles.pill, active && styles.pillActive]}
              >
                <Text
                  style={[styles.pillText, active && styles.pillTextActive]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Rounds List */}
        {filteredRounds.length === 0 ? (
          <EmptyState
            title={
              monthRounds.length === 0
                ? `No rounds in ${periodLabel}`
                : 'No rounds match this filter'
            }
            description={
              monthRounds.length === 0
                ? 'Add a purchase round (e.g. bought for Rs. 80,000 and sold for Rs. 94,000) or switch to All Time / another month.'
                : 'Try switching to another filter above.'
            }
            action={
              monthRounds.length === 0 ? (
                <Button
                  label="Add Investment Round"
                  onPress={() => navigation.navigate('ProfitLossForm')}
                />
              ) : undefined
            }
          />
        ) : (
          filteredRounds.map(round => {
            const m = getRoundMetrics(round);
            const isProfit = m.profitLoss > 0;
            const isLoss = m.profitLoss < 0;

            return (
              <Pressable
                key={round.id}
                onPress={() =>
                  navigation.navigate('ProfitLossDetail', { roundId: round.id })
                }
                style={({ pressed }) => pressed && styles.pressed}
              >
                <Card>
                  <View style={styles.rowBetween}>
                    <Text style={styles.roundNum}>{round.roundNumber}</Text>
                    <StatusBadge
                      label={round.status === 'closed' ? 'Completed' : 'Open'}
                      tone={round.status === 'closed' ? 'success' : 'warning'}
                    />
                  </View>

                  <View style={styles.titleRow}>
                    <View style={styles.flexOne}>
                      <Text style={styles.roundTitle}>{round.title}</Text>
                      <Text style={styles.meta}>
                        {formatShortDate(round.roundDate)}
                      </Text>
                    </View>
                    <View style={styles.profitBox}>
                      <View style={styles.profitInline}>
                        {isProfit ? (
                          <TrendingUp size={15} color={colors.success} />
                        ) : isLoss ? (
                          <TrendingDown size={15} color={colors.danger} />
                        ) : null}
                        <Text
                          style={[
                            styles.profitAmount,
                            isProfit
                              ? styles.successText
                              : isLoss
                              ? styles.dangerText
                              : styles.neutralText,
                          ]}
                        >
                          {formatPKR(m.profitLoss, true)}
                        </Text>
                      </View>
                      {m.roiPercent !== null ? (
                        <Text style={styles.roiSub}>
                          {m.roiPercent >= 0 ? '+' : ''}
                          {m.roiPercent}%
                        </Text>
                      ) : null}
                    </View>
                    <ChevronRight size={16} color={colors.textMuted} />
                  </View>

                  <View style={styles.footerBar}>
                    <Text style={styles.statText}>
                      Bought: {formatPKR(m.totalCost)}
                    </Text>
                    <Text style={styles.statText}>
                      Sold: {formatPKR(m.soldAmount)}
                    </Text>
                  </View>
                </Card>
              </Pressable>
            );
          })
        )}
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
    gap: spacing.md,
    paddingBottom: 36,
  },
  heroCard: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A3B8',
    letterSpacing: 0.6,
  },
  roiPill: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
  roiPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  heroAmount: {
    fontSize: 28,
    fontWeight: '700',
    marginTop: spacing.xs + 2,
    fontVariant: ['tabular-nums'],
  },
  heroSplit: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md + 2,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(148, 163, 184, 0.25)',
  },
  heroDivider: {
    width: 1,
    height: 26,
    backgroundColor: 'rgba(148, 163, 184, 0.25)',
    marginHorizontal: spacing.md,
  },
  heroSubLabel: {
    fontSize: 11,
    color: '#94A3B8',
  },
  heroSubVal: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textInverse,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: 2,
  },
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  pillTextActive: {
    color: colors.textInverse,
  },
  pressed: {
    opacity: 0.8,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  roundNum: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.accent,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
    gap: spacing.sm,
  },
  flexOne: {
    flex: 1,
  },
  roundTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  meta: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  profitBox: {
    alignItems: 'flex-end',
  },
  profitInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  profitAmount: {
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  roiSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
    fontVariant: ['tabular-nums'],
  },
  successText: {
    color: colors.success,
  },
  dangerText: {
    color: colors.danger,
  },
  neutralText: {
    color: colors.textPrimary,
  },
  footerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    paddingTop: spacing.sm + 2,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  statText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
});
