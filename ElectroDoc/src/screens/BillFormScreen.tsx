import React, { useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ChipSelector } from '../components/ChipSelector';
import { FormField } from '../components/FormField';
import { FormScrollView } from '../components/FormScrollView';
import { DraftLineItem, LineItemsEditor } from '../components/LineItemsEditor';
import { ScreenHeader } from '../components/ScreenHeader';
import { ShopPickerField } from '../components/ShopPickerField';
import { RootStackParamList } from '../navigation/types';
import { useAppStore } from '../store/AppStoreContext';
import { colors, radii, spacing } from '../theme/theme';
import { PaymentMethod } from '../types/models';
import { formatPKR, todayISO } from '../utils/format';

const PAYMENT_METHODS: { label: string; value: PaymentMethod }[] = [
  { label: 'Cash', value: 'cash' },
  { label: 'Bank', value: 'bank_transfer' },
  { label: 'JazzCash', value: 'jazzcash' },
  { label: 'EasyPaisa', value: 'easypaisa' },
  { label: 'Cheque', value: 'cheque' },
];

export function BillFormScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'BillForm'>>();
  const preShopId = route.params?.shopId;
  const fromOrderId = route.params?.fromOrderId;

  const { getOrderById, getShopBalance, createBill } = useAppStore();
  const sourceOrder = fromOrderId ? getOrderById(fromOrderId) : undefined;

  const [shopId, setShopId] = useState(
    sourceOrder?.shopId || preShopId || '',
  );
  const [billDate, setBillDate] = useState(todayISO());
  const [items, setItems] = useState<DraftLineItem[]>(() =>
    sourceOrder
      ? sourceOrder.items.map((item, i) => ({
          key: `from-ord-${i}-${Date.now()}`,
          productId: item.productId,
          itemName: item.itemName,
          unit: item.unit,
          quantity: String(item.quantity),
          unitPrice: String(item.unitPrice),
        }))
      : [],
  );
  const [discount, setDiscount] = useState('0');
  const [paidNow, setPaidNow] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [notes, setNotes] = useState(sourceOrder?.notes || '');
  const [saving, setSaving] = useState(false);

  const previousBalance = shopId ? getShopBalance(shopId).remainingBalance : 0;

  const totals = useMemo(() => {
    const subtotal = items.reduce((sum, item) => {
      const q = Number(item.quantity || 0);
      const r = Number(item.unitPrice || 0);
      return sum + (Number.isNaN(q) || Number.isNaN(r) ? 0 : q * r);
    }, 0);
    const disc = Math.max(0, Number(discount || 0) || 0);
    const billTotal = Math.max(0, subtotal - disc);
    const paid = Math.max(0, Number(paidNow || 0) || 0);
    const newRemaining = previousBalance + billTotal - paid;
    return { subtotal, disc, billTotal, paid, newRemaining };
  }, [items, discount, paidNow, previousBalance]);

  const handleCreateBill = async () => {
    if (!shopId) {
      Alert.alert('Shop Required', 'Please select a shop owner first.');
      return;
    }
    if (items.length === 0) {
      Alert.alert('Items Required', 'Please add at least one iron item.');
      return;
    }

    const parsedItems = [];
    for (const item of items) {
      const qty = Number(item.quantity);
      const rate = Number(item.unitPrice);
      if (Number.isNaN(qty) || qty <= 0 || Number.isNaN(rate) || rate < 0) {
        Alert.alert(
          'Invalid Line Item',
          `Check quantity and rate for "${item.itemName}".`,
        );
        return;
      }
      parsedItems.push({
        productId: item.productId,
        itemName: item.itemName,
        unit: item.unit,
        quantity: qty,
        unitPrice: rate,
      });
    }

    try {
      setSaving(true);
      const created = await createBill({
        shopId,
        orderId: sourceOrder?.id,
        billDate: billDate.trim() || todayISO(),
        items: parsedItems,
        discount: totals.disc,
        paidAtBilling: totals.paid,
        paymentMethod,
        notes: notes.trim(),
      });
      navigation.replace('BillDetail', { billId: created.id });
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to create bill');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title={sourceOrder ? `Bill for ${sourceOrder.orderNumber}` : 'New Bill'}
        subtitle="Automatically posts to shop ledger"
        onBack={() => navigation.goBack()}
      />

      <FormScrollView>
        <Card>
          <ShopPickerField
            selectedShopId={shopId}
            onSelect={setShopId}
            disabled={Boolean(sourceOrder)}
          />

          <FormField
            label="Bill Date (YYYY-MM-DD)"
            value={billDate}
            onChangeText={setBillDate}
            placeholder="2026-12-05"
          />

          <LineItemsEditor items={items} onChange={setItems} />

          <View style={styles.twoCol}>
            <View style={styles.flexOne}>
              <FormField
                label="Discount (PKR)"
                value={discount}
                onChangeText={setDiscount}
                keyboardType="numeric"
                placeholder="0"
              />
            </View>
            <View style={styles.flexOne}>
              <FormField
                label="Paid Now (PKR)"
                value={paidNow}
                onChangeText={setPaidNow}
                keyboardType="numeric"
                placeholder="0"
              />
            </View>
          </View>

          {totals.paid > 0 ? (
            <ChipSelector
              label="Payment Method"
              options={PAYMENT_METHODS}
              value={paymentMethod}
              onChange={setPaymentMethod}
            />
          ) : null}

          <FormField
            label="Notes"
            value={notes}
            onChangeText={setNotes}
            placeholder="Transport / Bilty / Delivery details"
          />

          {/* Live Ledger Impact Summary */}
          <View style={styles.summaryBox}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Items Subtotal</Text>
              <Text style={styles.summaryVal}>{formatPKR(totals.subtotal)}</Text>
            </View>
            {totals.disc > 0 ? (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Discount</Text>
                <Text style={styles.summaryVal}>
                  -{formatPKR(totals.disc)}
                </Text>
              </View>
            ) : null}
            <View style={styles.summaryRow}>
              <Text style={styles.summaryStrong}>Current Bill Total</Text>
              <Text style={styles.summaryStrong}>
                {formatPKR(totals.billTotal)}
              </Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Previous Shop Balance</Text>
              <Text style={styles.summaryVal}>
                {formatPKR(previousBalance)}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Paid at Billing</Text>
              <Text style={[styles.summaryVal, styles.successText]}>
                -{formatPKR(totals.paid)}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.newBalLabel}>New Remaining Balance</Text>
              <Text
                style={[
                  styles.newBalVal,
                  totals.newRemaining > 0
                    ? styles.dangerText
                    : styles.successText,
                ]}
              >
                {formatPKR(totals.newRemaining)}
              </Text>
            </View>
          </View>

          <Button
            label={saving ? 'Saving Bill...' : 'Save Bill & Update Ledger'}
            disabled={saving}
            onPress={handleCreateBill}
          />
        </Card>
      </FormScrollView>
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
    paddingBottom: 36,
  },
  twoCol: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  flexOne: {
    flex: 1,
  },
  summaryBox: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    padding: spacing.md + 2,
    marginBottom: spacing.lg,
    gap: spacing.xs + 2,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  summaryVal: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  summaryStrong: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderStrong,
    marginVertical: spacing.xs,
  },
  newBalLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  newBalVal: {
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
});
