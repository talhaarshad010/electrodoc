import React, { useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ChevronRight, Plus } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { ScreenHeader } from '../components/ScreenHeader';
import { BadgeTone, StatusBadge } from '../components/StatusBadge';
import { RootStackParamList } from '../navigation/types';
import { useAppStore } from '../store/AppStoreContext';
import { colors, radii, spacing } from '../theme/theme';
import { OrderStatus } from '../types/models';
import { formatPKR, formatShortDate } from '../utils/format';

type OrderFilter = 'all' | 'pending' | 'active' | 'billed';

const orderStatusTone: Record<OrderStatus, BadgeTone> = {
  pending: 'warning',
  confirmed: 'info',
  dispatched: 'info',
  billed: 'success',
  cancelled: 'danger',
};

export function OrdersScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { orders, getShopById, refreshing, refreshAll } = useAppStore();
  const [filter, setFilter] = useState<OrderFilter>('all');

  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      if (filter === 'all') return true;
      if (filter === 'pending') return order.status === 'pending';
      if (filter === 'active') {
        return order.status === 'confirmed' || order.status === 'dispatched';
      }
      if (filter === 'billed') {
        return order.status === 'billed' || order.status === 'cancelled';
      }
      return true;
    });
  }, [orders, filter]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title="Order Book"
        subtitle={`${orders.length} order(s) recorded`}
        rightElement={
          <Button
            label="New Order"
            compact
            icon={<Plus size={15} color={colors.textInverse} />}
            onPress={() => navigation.navigate('OrderForm')}
          />
        }
      />

      <View style={styles.filterWrap}>
        {(
          [
            { key: 'all', label: 'All' },
            { key: 'pending', label: 'Pending' },
            { key: 'active', label: 'Confirmed / Dispatched' },
            { key: 'billed', label: 'Billed / Closed' },
          ] as { key: OrderFilter; label: string }[]
        ).map(tab => {
          const active = filter === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setFilter(tab.key)}
              style={[styles.pill, active && styles.pillActive]}
            >
              <Text style={[styles.pillText, active && styles.pillTextActive]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refreshAll} />
        }
        showsVerticalScrollIndicator={false}
      >
        {filteredOrders.length === 0 ? (
          <EmptyState
            title={orders.length === 0 ? 'No orders yet' : 'No orders in this filter'}
            description={
              orders.length === 0
                ? 'Take shop owner iron orders here and convert them into bills in one tap once dispatched.'
                : 'Switch tabs or add a new order.'
            }
            action={
              orders.length === 0 ? (
                <Button
                  label="Create First Order"
                  onPress={() => navigation.navigate('OrderForm')}
                />
              ) : undefined
            }
          />
        ) : (
          filteredOrders.map(order => {
            const shop = getShopById(order.shopId);
            return (
              <Pressable
                key={order.id}
                onPress={() =>
                  navigation.navigate('OrderDetail', { orderId: order.id })
                }
                style={({ pressed }) => pressed && styles.pressed}
              >
                <Card>
                  <View style={styles.rowBetween}>
                    <Text style={styles.orderNum}>{order.orderNumber}</Text>
                    <StatusBadge
                      label={order.status}
                      tone={orderStatusTone[order.status]}
                    />
                  </View>

                  <View style={styles.shopRow}>
                    <View style={styles.flexOne}>
                      <Text style={styles.shopName}>
                        {shop?.shopName ?? 'Unknown Shop'}
                      </Text>
                      <Text style={styles.meta}>
                        {order.items.length} item(s) • Ordered{' '}
                        {formatShortDate(order.orderDate)}
                      </Text>
                    </View>
                    <ChevronRight size={16} color={colors.textMuted} />
                  </View>

                  <View style={styles.footerRow}>
                    <Text style={styles.deliveryMeta}>
                      {order.expectedDeliveryDate
                        ? `Delivery: ${formatShortDate(order.expectedDeliveryDate)}`
                        : 'No delivery date'}
                    </Text>
                    <Text style={styles.amount}>
                      {formatPKR(order.totalAmount)}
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
  filterWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceMuted,
  },
  pillActive: {
    backgroundColor: colors.primary,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  pillTextActive: {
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
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderNum: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.accent,
  },
  shopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  flexOne: {
    flex: 1,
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
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.sm + 2,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  deliveryMeta: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  amount: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
});
