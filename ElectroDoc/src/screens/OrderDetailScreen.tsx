import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { FilePlus2, Pencil, ReceiptText, Trash2 } from 'lucide-react-native';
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

const statusTone: Record<OrderStatus, BadgeTone> = {
  pending: 'warning',
  confirmed: 'info',
  dispatched: 'info',
  billed: 'success',
  cancelled: 'danger',
};

const EDITABLE_STATUSES: { label: string; value: OrderStatus }[] = [
  { label: 'Pending', value: 'pending' },
  { label: 'Confirmed', value: 'confirmed' },
  { label: 'Dispatched', value: 'dispatched' },
  { label: 'Cancelled', value: 'cancelled' },
];

export function OrderDetailScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'OrderDetail'>>();
  const { orderId } = route.params;

  const { getOrderById, getShopById, updateOrderStatus, deleteOrder } =
    useAppStore();

  const [busy, setBusy] = useState(false);
  const order = getOrderById(orderId);

  if (!order) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <ScreenHeader title="Order Detail" onBack={() => navigation.goBack()} />
        <EmptyState
          title="Order not found"
          description="This order may have been deleted."
        />
      </SafeAreaView>
    );
  }

  const shop = getShopById(order.shopId);

  const handleStatusChange = async (next: OrderStatus) => {
    if (next === order.status) return;
    try {
      setBusy(true);
      await updateOrderStatus(order.id, next);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to update status');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Order',
      `Delete ${order.orderNumber} permanently?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setBusy(true);
              await deleteOrder(order.id);
              navigation.goBack();
            } catch (err: any) {
              Alert.alert('Error', err?.message || 'Failed to delete order');
              setBusy(false);
            }
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScreenHeader
        title={order.orderNumber}
        subtitle={`Ordered ${formatShortDate(order.orderDate)}`}
        onBack={() => navigation.goBack()}
        rightElement={
          <StatusBadge label={order.status} tone={statusTone[order.status]} />
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
      >
        <Card>
          <Text style={styles.smallHeading}>SHOP OWNER</Text>
          <Text style={styles.shopName}>{shop?.shopName || 'Shop'}</Text>
          <Text style={styles.meta}>
            {shop?.ownerName}
            {shop?.cityArea ? ` • ${shop.cityArea}` : ''}
          </Text>
          {order.expectedDeliveryDate ? (
            <Text style={styles.deliveryText}>
              Expected Delivery: {formatShortDate(order.expectedDeliveryDate)}
            </Text>
          ) : null}
          {order.notes ? (
            <Text style={styles.noteText}>Note: {order.notes}</Text>
          ) : null}
        </Card>

        {/* Status Update Controls */}
        {order.status !== 'billed' ? (
          <Card>
            <Text style={styles.smallHeading}>UPDATE ORDER STATUS</Text>
            <View style={styles.statusRow}>
              {EDITABLE_STATUSES.map(st => {
                const active = st.value === order.status;
                return (
                  <Pressable
                    key={st.value}
                    disabled={busy}
                    onPress={() => handleStatusChange(st.value)}
                    style={[styles.statusChip, active && styles.statusChipActive]}
                  >
                    <Text
                      style={[
                        styles.statusChipText,
                        active && styles.statusChipTextActive,
                      ]}
                    >
                      {st.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Card>
        ) : null}

        {/* Items */}
        <Card padded={false}>
          <View style={styles.tableHeader}>
            <Text style={[styles.th, styles.flexTwo]}>Iron Item</Text>
            <Text style={[styles.th, styles.colQty]}>Qty</Text>
            <Text style={[styles.th, styles.colAmt]}>Amount</Text>
          </View>
          {order.items.map((item, idx) => (
            <View
              key={item.id || `${item.itemName}-${idx}`}
              style={[
                styles.itemRow,
                idx < order.items.length - 1 && styles.rowBorder,
              ]}
            >
              <View style={styles.flexTwo}>
                <Text style={styles.itemName}>{item.itemName}</Text>
                <Text style={styles.itemRate}>
                  @ {formatPKR(item.unitPrice)} / {item.unit}
                </Text>
              </View>
              <Text style={[styles.cellText, styles.colQty]}>
                {item.quantity}
              </Text>
              <Text style={[styles.cellAmount, styles.colAmt]}>
                {formatPKR(item.lineTotal)}
              </Text>
            </View>
          ))}
          <View style={styles.totalFooter}>
            <Text style={styles.totalLabel}>Order Total</Text>
            <Text style={styles.totalVal}>{formatPKR(order.totalAmount)}</Text>
          </View>
        </Card>

        {/* 1-Tap Convert to Bill or Open Generated Bill */}
        {order.status === 'billed' && order.convertedBillId ? (
          <Button
            label="Open Generated Bill"
            icon={<ReceiptText size={16} color={colors.textInverse} />}
            onPress={() =>
              navigation.navigate('BillDetail', {
                billId: order.convertedBillId!,
              })
            }
          />
        ) : order.status !== 'cancelled' ? (
          <Button
            label="Convert to Bill (1-Tap)"
            icon={<FilePlus2 size={16} color={colors.textInverse} />}
            onPress={() =>
              navigation.navigate('BillForm', { fromOrderId: order.id })
            }
          />
        ) : null}

        <View style={styles.secondaryActions}>
          {order.status !== 'billed' ? (
            <Button
              label="Edit Order"
              variant="outline"
              disabled={busy}
              icon={<Pencil size={15} color={colors.textPrimary} />}
              onPress={() =>
                navigation.navigate('OrderForm', { orderId: order.id })
              }
              style={styles.flexOne}
            />
          ) : null}
          <Button
            label="Delete Order"
            variant="danger"
            disabled={busy}
            icon={<Trash2 size={15} color={colors.textInverse} />}
            onPress={handleDelete}
            style={styles.flexOne}
          />
        </View>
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
  smallHeading: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 0.5,
    marginBottom: spacing.xs + 2,
  },
  shopName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  meta: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  deliveryText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.accent,
    marginTop: spacing.sm,
  },
  noteText: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  statusChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statusChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  statusChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  statusChipTextActive: {
    color: colors.textInverse,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  th: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
  },
  flexTwo: {
    flex: 2,
  },
  colQty: {
    width: 44,
    textAlign: 'center',
  },
  colAmt: {
    width: 96,
    textAlign: 'right',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  itemRate: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  cellText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  cellAmount: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  totalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surfaceMuted,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  totalVal: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  secondaryActions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  flexOne: {
    flex: 1,
  },
});
