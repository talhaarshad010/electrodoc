import React, { useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ban, FileDown, Store, Trash2 } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api, API_BASE_URL } from '../api/client';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { ScreenHeader } from '../components/ScreenHeader';
import { StatusBadge } from '../components/StatusBadge';
import { RootStackParamList } from '../navigation/types';
import { useAppStore } from '../store/AppStoreContext';
import { colors, spacing } from '../theme/theme';
import {
  formatPaymentMethod,
  formatPKR,
  formatShortDate,
} from '../utils/format';

export function BillDetailScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'BillDetail'>>();
  const { billId } = route.params;

  const {
    businessProfile,
    getBillById,
    getShopById,
    getShopBalance,
    voidBill,
    deleteBill,
  } = useAppStore();

  const [busy, setBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState<'A4' | 'thermal_80mm' | null>(null);
  const bill = getBillById(billId);

  if (!bill) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <ScreenHeader title="Bill Detail" onBack={() => navigation.goBack()} />
        <EmptyState
          title="Bill not found"
          description="This bill may have been deleted."
        />
      </SafeAreaView>
    );
  }

  const shop = getShopById(bill.shopId);
  const shopBalance = getShopBalance(bill.shopId);
  const remainingOnBill = Math.max(0, bill.totalAmount - bill.paidAtBilling);

  const handleDownloadPdf = async (format: 'A4' | 'thermal_80mm') => {
    try {
      setPdfBusy(format);
      const res = await api.getBillPdfLink(bill.id, format);
      const url = `${API_BASE_URL}${res.path}`;
      await Linking.openURL(url);
    } catch (err: any) {
      Alert.alert(
        'PDF Error',
        err?.message || 'Could not generate bill PDF. Check server connection.',
      );
    } finally {
      setPdfBusy(null);
    }
  };

  const handleVoid = () => {
    Alert.alert(
      'Void Bill',
      `Mark ${bill.billNumber} as Void? This keeps the audit record and posts a reversal entry to ${shop?.shopName || 'the shop'} ledger.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Void Bill',
          style: 'destructive',
          onPress: async () => {
            try {
              setBusy(true);
              await voidBill(bill.id);
            } catch (err: any) {
              Alert.alert('Error', err?.message || 'Failed to void bill');
            } finally {
              setBusy(false);
            }
          },
        },
      ],
    );
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Bill Permanently',
      `Delete ${bill.billNumber} and remove its ledger entries completely?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setBusy(true);
              await deleteBill(bill.id);
              navigation.goBack();
            } catch (err: any) {
              Alert.alert('Error', err?.message || 'Failed to delete bill');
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
        title={bill.billNumber}
        subtitle={formatShortDate(bill.billDate)}
        onBack={() => navigation.goBack()}
        rightElement={
          <StatusBadge
            label={
              bill.status === 'void'
                ? 'Void'
                : remainingOnBill === 0
                ? 'Paid'
                : 'Balance Due'
            }
            tone={
              bill.status === 'void'
                ? 'danger'
                : remainingOnBill === 0
                ? 'success'
                : 'warning'
            }
          />
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
      >
        {/* Business & Shop Header */}
        <Card>
          <Text style={styles.bizName}>{businessProfile.businessName}</Text>
          {businessProfile.phone ? (
            <Text style={styles.meta}>{businessProfile.phone}</Text>
          ) : null}

          <View style={styles.divider} />

          <Text style={styles.smallHeading}>BILLED TO</Text>
          <Text style={styles.shopName}>{shop?.shopName || 'Shop'}</Text>
          <Text style={styles.meta}>
            {shop?.ownerName}
            {shop?.cityArea ? ` • ${shop.cityArea}` : ''}
          </Text>
          <Text style={styles.currentBalText}>
            Current Shop Remaining: {formatPKR(shopBalance.remainingBalance)}
          </Text>
        </Card>

        {/* Line Items */}
        <Card padded={false}>
          <View style={styles.tableHeader}>
            <Text style={[styles.th, styles.flexTwo]}>Item</Text>
            <Text style={[styles.th, styles.colQty]}>Qty</Text>
            <Text style={[styles.th, styles.colAmt]}>Amount</Text>
          </View>

          {bill.items.map((item, idx) => (
            <View
              key={item.id || `${item.itemName}-${idx}`}
              style={[
                styles.itemRow,
                idx < bill.items.length - 1 && styles.rowBorder,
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
        </Card>

        {/* Totals */}
        <Card>
          <View style={styles.sumRow}>
            <Text style={styles.sumLabel}>Subtotal</Text>
            <Text style={styles.sumVal}>{formatPKR(bill.subtotal)}</Text>
          </View>
          {bill.discount > 0 ? (
            <View style={styles.sumRow}>
              <Text style={styles.sumLabel}>Discount</Text>
              <Text style={styles.sumVal}>-{formatPKR(bill.discount)}</Text>
            </View>
          ) : null}
          <View style={styles.sumRow}>
            <Text style={styles.sumTotalLabel}>Net Bill Total</Text>
            <Text style={styles.sumTotalVal}>{formatPKR(bill.totalAmount)}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.sumRow}>
            <Text style={styles.sumLabel}>
              Paid at Billing
              {bill.paidAtBilling > 0 && bill.paymentMethod
                ? ` (${formatPaymentMethod(bill.paymentMethod)})`
                : ''}
            </Text>
            <Text style={[styles.sumVal, styles.successText]}>
              {formatPKR(bill.paidAtBilling)}
            </Text>
          </View>
          <View style={styles.sumRow}>
            <Text style={styles.sumLabel}>Unpaid on This Bill</Text>
            <Text
              style={[
                styles.sumVal,
                remainingOnBill > 0 ? styles.dangerText : styles.successText,
              ]}
            >
              {formatPKR(remainingOnBill)}
            </Text>
          </View>

          {bill.notes ? (
            <>
              <View style={styles.divider} />
              <Text style={styles.smallHeading}>NOTES</Text>
              <Text style={styles.meta}>{bill.notes}</Text>
            </>
          ) : null}
        </Card>

        {/* PDF Generation Action */}
        <Button
          label={pdfBusy ? 'Generating PDF...' : 'Download Bill PDF'}
          disabled={pdfBusy !== null}
          icon={<FileDown size={16} color={colors.textInverse} />}
          onPress={() => handleDownloadPdf('A4')}
        />

        {/* Actions */}
        {shop ? (
          <Button
            label={`Open ${shop.shopName} Ledger`}
            variant="outline"
            icon={<Store size={16} color={colors.textPrimary} />}
            onPress={() =>
              navigation.navigate('ShopLedger', { shopId: shop.id })
            }
          />
        ) : null}

        <View style={styles.dangerActions}>
          {bill.status === 'active' ? (
            <Button
              label="Void Bill"
              variant="secondary"
              disabled={busy}
              icon={<Ban size={15} color={colors.textPrimary} />}
              onPress={handleVoid}
              style={styles.flexOne}
            />
          ) : null}
          <Button
            label="Delete Bill"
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
  bizName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  smallHeading: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 0.5,
    marginBottom: 4,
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
  currentBalText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.danger,
    marginTop: spacing.sm,
    fontVariant: ['tabular-nums'],
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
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
  sumRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs + 2,
  },
  sumLabel: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  sumVal: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  sumTotalLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sumTotalVal: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  successText: {
    color: colors.success,
  },
  dangerText: {
    color: colors.danger,
  },
  pdfActions: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
  },
  dangerActions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  flexOne: {
    flex: 1,
  },
});
