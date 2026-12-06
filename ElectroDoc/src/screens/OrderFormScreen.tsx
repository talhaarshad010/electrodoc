import React, { useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { FormField } from '../components/FormField';
import { FormScrollView } from '../components/FormScrollView';
import { DraftLineItem, LineItemsEditor } from '../components/LineItemsEditor';
import { ScreenHeader } from '../components/ScreenHeader';
import { ShopPickerField } from '../components/ShopPickerField';
import { RootStackParamList } from '../navigation/types';
import { useAppStore } from '../store/AppStoreContext';
import { colors, radii, spacing } from '../theme/theme';
import { formatPKR, todayISO } from '../utils/format';

export function OrderFormScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'OrderForm'>>();
  const orderId = route.params?.orderId;
  const preShopId = route.params?.shopId;

  const { getOrderById, createOrder, updateOrder } = useAppStore();
  const existing = orderId ? getOrderById(orderId) : undefined;

  const [shopId, setShopId] = useState(existing?.shopId || preShopId || '');
  const [orderDate, setOrderDate] = useState(existing?.orderDate || todayISO());
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState(
    existing?.expectedDeliveryDate || '',
  );
  const [items, setItems] = useState<DraftLineItem[]>(() =>
    existing
      ? existing.items.map((item, idx) => ({
          key: `edit-ord-${idx}-${Date.now()}`,
          productId: item.productId,
          itemName: item.itemName,
          unit: item.unit,
          quantity: String(item.quantity),
          unitPrice: String(item.unitPrice),
        }))
      : [],
  );
  const [notes, setNotes] = useState(existing?.notes || '');
  const [saving, setSaving] = useState(false);

  const estimatedTotal = useMemo(() => {
    return items.reduce((sum, item) => {
      const q = Number(item.quantity || 0);
      const r = Number(item.unitPrice || 0);
      return sum + (Number.isNaN(q) || Number.isNaN(r) ? 0 : q * r);
    }, 0);
  }, [items]);

  const handleSave = async () => {
    if (!shopId) {
      Alert.alert('Shop Required', 'Please select a shop owner.');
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
      if (existing) {
        await updateOrder(existing.id, {
          shopId,
          orderDate: orderDate.trim() || todayISO(),
          expectedDeliveryDate: expectedDeliveryDate.trim(),
          items: parsedItems,
          notes: notes.trim(),
        });
        navigation.goBack();
      } else {
        const created = await createOrder({
          shopId,
          orderDate: orderDate.trim() || todayISO(),
          expectedDeliveryDate: expectedDeliveryDate.trim(),
          items: parsedItems,
          notes: notes.trim(),
        });
        navigation.replace('OrderDetail', { orderId: created.id });
      }
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to save order');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title={existing ? `Edit ${existing.orderNumber}` : 'New Order'}
        subtitle="Track order before dispatch & billing"
        onBack={() => navigation.goBack()}
      />

      <FormScrollView>
        <Card>
          <ShopPickerField selectedShopId={shopId} onSelect={setShopId} />

          <View style={styles.twoCol}>
            <View style={styles.flexOne}>
              <FormField
                label="Order Date"
                value={orderDate}
                onChangeText={setOrderDate}
                placeholder="YYYY-MM-DD"
              />
            </View>
            <View style={styles.flexOne}>
              <FormField
                label="Delivery Date"
                value={expectedDeliveryDate}
                onChangeText={setExpectedDeliveryDate}
                placeholder="YYYY-MM-DD"
              />
            </View>
          </View>

          <LineItemsEditor items={items} onChange={setItems} />

          <FormField
            label="Order Notes"
            value={notes}
            onChangeText={setNotes}
            multiline
            placeholder="Packing instructions, urgent delivery, etc."
          />

          <View style={styles.totalBar}>
            <Text style={styles.totalLabel}>Estimated Order Total</Text>
            <Text style={styles.totalVal}>{formatPKR(estimatedTotal)}</Text>
          </View>

          <Button
            label={
              saving
                ? 'Saving Order...'
                : existing
                ? 'Update Order'
                : 'Save Order'
            }
            disabled={saving}
            onPress={handleSave}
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
  totalBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    padding: spacing.md + 2,
    borderRadius: radii.sm,
    marginBottom: spacing.lg,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  totalVal: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
});
