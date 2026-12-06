import React, { useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ChevronRight, Plus, Search } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { ScreenHeader } from '../components/ScreenHeader';
import { RootStackParamList } from '../navigation/types';
import { useAppStore } from '../store/AppStoreContext';
import { colors, radii, spacing } from '../theme/theme';
import { formatPKR } from '../utils/format';

type FilterMode = 'all' | 'pending' | 'clear';

export function ShopsScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { shops, getShopBalance, refreshing, refreshAll } = useAppStore();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');

  const filteredShops = useMemo(() => {
    const q = query.trim().toLowerCase();
    return shops
      .map(shop => ({
        shop,
        balance: getShopBalance(shop.id),
      }))
      .filter(({ shop, balance }) => {
        if (filter === 'pending' && balance.remainingBalance <= 0) return false;
        if (filter === 'clear' && balance.remainingBalance > 0) return false;
        if (!q) return true;
        return (
          shop.shopName.toLowerCase().includes(q) ||
          shop.ownerName.toLowerCase().includes(q) ||
          shop.cityArea.toLowerCase().includes(q) ||
          shop.phone.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.balance.remainingBalance - a.balance.remainingBalance);
  }, [shops, getShopBalance, query, filter]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title="Shop Ledgers"
        subtitle={`${shops.length} shop owner account(s)`}
        rightElement={
          <Button
            label="Add"
            compact
            icon={<Plus size={15} color={colors.textInverse} />}
            onPress={() => navigation.navigate('ShopForm')}
          />
        }
      />

      <View style={styles.controlsWrap}>
        <View style={styles.searchBox}>
          <Search size={16} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search shop, owner, area, or phone..."
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
          />
        </View>
        <View style={styles.filterRow}>
          {(['all', 'pending', 'clear'] as FilterMode[]).map(mode => {
            const active = filter === mode;
            const label =
              mode === 'all'
                ? 'All Shops'
                : mode === 'pending'
                ? 'Remaining Due'
                : 'Settled';
            return (
              <Pressable
                key={mode}
                onPress={() => setFilter(mode)}
                style={[styles.filterPill, active && styles.filterPillActive]}
              >
                <Text
                  style={[
                    styles.filterText,
                    active && styles.filterTextActive,
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refreshAll} />
        }
        showsVerticalScrollIndicator={false}
      >
        {filteredShops.length === 0 ? (
          <EmptyState
            title={shops.length === 0 ? 'No shop owners yet' : 'No matching shops'}
            description={
              shops.length === 0
                ? 'Add your first shop owner along with any previous remaining balance to start their digital khata.'
                : 'Try a different search keyword or filter.'
            }
            action={
              shops.length === 0 ? (
                <Button
                  label="Add Shop Owner"
                  onPress={() => navigation.navigate('ShopForm')}
                />
              ) : undefined
            }
          />
        ) : (
          filteredShops.map(({ shop, balance }) => (
            <Pressable
              key={shop.id}
              onPress={() =>
                navigation.navigate('ShopLedger', { shopId: shop.id })
              }
              style={({ pressed }) => pressed && styles.pressed}
            >
              <Card style={styles.shopCard}>
                <View style={styles.topRow}>
                  <View style={styles.nameWrap}>
                    <Text style={styles.shopName}>{shop.shopName}</Text>
                    <Text style={styles.meta}>
                      {shop.ownerName}
                      {shop.cityArea ? ` • ${shop.cityArea}` : ''}
                    </Text>
                  </View>
                  <View style={styles.balanceWrap}>
                    <Text style={styles.balanceLabel}>Remaining</Text>
                    <View style={styles.amountRow}>
                      <Text
                        style={[
                          styles.balanceAmount,
                          balance.remainingBalance > 0
                            ? styles.dangerText
                            : styles.successText,
                        ]}
                      >
                        {formatPKR(balance.remainingBalance)}
                      </Text>
                      <ChevronRight size={16} color={colors.textMuted} />
                    </View>
                  </View>
                </View>

                <View style={styles.statsBar}>
                  <Text style={styles.statItem}>
                    Supplied: {formatPKR(balance.totalSupplied)}
                  </Text>
                  <Text style={styles.statItem}>
                    Paid: {formatPKR(balance.totalReceived)}
                  </Text>
                </View>
              </Card>
            </Pressable>
          ))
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
  controlsWrap: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.sm + 2,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    height: 40,
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.textPrimary,
    padding: 0,
  },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  filterPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceMuted,
  },
  filterPillActive: {
    backgroundColor: colors.primary,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  filterTextActive: {
    color: colors.textInverse,
  },
  scroll: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: 32,
  },
  pressed: {
    opacity: 0.8,
  },
  shopCard: {
    padding: spacing.lg,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  nameWrap: {
    flex: 1,
    paddingRight: spacing.md,
  },
  shopName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  meta: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  balanceWrap: {
    alignItems: 'flex-end',
  },
  balanceLabel: {
    fontSize: 11,
    color: colors.textMuted,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: 2,
  },
  balanceAmount: {
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  dangerText: {
    color: colors.danger,
  },
  successText: {
    color: colors.success,
  },
  statsBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    paddingTop: spacing.sm + 2,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  statItem: {
    fontSize: 12,
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
});
