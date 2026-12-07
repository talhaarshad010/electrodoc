import React, { useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  ArrowDownLeft,
  ArrowUpRight,
  FilePlus2,
  Pencil,
  Phone,
  RotateCcw,
  Trash2,
  Wallet,
} from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomSheetModal } from '../components/BottomSheetModal';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ChipSelector } from '../components/ChipSelector';
import { EmptyState } from '../components/EmptyState';
import { FormField } from '../components/FormField';
import { ScreenHeader } from '../components/ScreenHeader';
import { RootStackParamList } from '../navigation/types';
import { useAppStore } from '../store/AppStoreContext';
import { colors, radii, spacing } from '../theme/theme';
import { LedgerRow, PaymentMethod } from '../types/models';
import {
  formatPaymentMethod,
  formatPKR,
  formatShortDate,
  todayISO,
} from '../utils/format';

const PAYMENT_METHODS: { label: string; value: PaymentMethod }[] = [
  { label: 'Cash', value: 'cash' },
  { label: 'Bank', value: 'bank_transfer' },
  { label: 'JazzCash', value: 'jazzcash' },
  { label: 'EasyPaisa', value: 'easypaisa' },
  { label: 'Cheque', value: 'cheque' },
];

export function ShopLedgerScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'ShopLedger'>>();
  const { shopId } = route.params;

  const {
    getShopById,
    getShopBalance,
    getShopLedgerRows,
    refreshing,
    refreshAll,
    recordLedgerEntry,
    deleteLedgerEntry,
  } = useAppStore();

  const shop = getShopById(shopId);
  const balance = getShopBalance(shopId);
  const ledgerRows = getShopLedgerRows(shopId).reverse(); // newest first for quick viewing

  const [modalMode, setModalMode] = useState<'payment' | 'return' | null>(null);
  const [amount, setAmount] = useState('');
  const [entryDate, setEntryDate] = useState(todayISO());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  if (!shop) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <ScreenHeader title="Shop Ledger" onBack={() => navigation.goBack()} />
        <EmptyState
          title="Shop not found"
          description="This shop account may have been deleted."
        />
      </SafeAreaView>
    );
  }

  const openEntryModal = (mode: 'payment' | 'return') => {
    setModalMode(mode);
    setAmount('');
    setEntryDate(todayISO());
    setPaymentMethod('cash');
    setNotes('');
  };

  const handleSaveEntry = async () => {
    const num = Number(amount);
    if (Number.isNaN(num) || num <= 0) {
      Alert.alert('Invalid Amount', 'Please enter an amount greater than 0.');
      return;
    }
    try {
      setSaving(true);
      await recordLedgerEntry({
        shopId: shop.id,
        entryType: modalMode === 'return' ? 'return' : 'payment',
        amount: num,
        entryDate: entryDate.trim() || todayISO(),
        paymentMethod: modalMode === 'payment' ? paymentMethod : undefined,
        notes: notes.trim(),
      });
      setModalMode(null);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to save entry');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRow = (row: LedgerRow) => {
    if (row.entryType === 'bill' && row.referenceId) {
      Alert.alert(
        'Linked to Bill',
        'Open the linked bill to void or delete it.',
      );
      return;
    }
    Alert.alert(
      'Delete Entry',
      `Remove "${row.referenceLabel || row.entryType}" from this ledger?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteLedgerEntry(row.id);
            } catch (err: any) {
              Alert.alert('Error', err?.message || 'Could not delete entry');
            }
          },
        },
      ],
    );
  };

  const handleCall = () => {
    if (!shop.phone) {
      Alert.alert('No Phone Number', 'Edit shop profile to add a phone number.');
      return;
    }
    Linking.openURL(`tel:${shop.phone}`).catch(() => {});
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScreenHeader
        title={shop.shopName}
        subtitle={`${shop.ownerName}${shop.cityArea ? ` • ${shop.cityArea}` : ''}`}
        onBack={() => navigation.goBack()}
        rightElement={
          <View style={styles.headerActions}>
            {shop.phone ? (
              <Pressable onPress={handleCall} style={styles.headerIconBtn}>
                <Phone size={16} color={colors.textPrimary} />
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => navigation.navigate('ShopForm', { shopId: shop.id })}
              style={styles.headerIconBtn}
            >
              <Pencil size={16} color={colors.textPrimary} />
            </Pressable>
          </View>
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refreshAll} />
        }
      >
        {/* Remaining Balance Summary */}
        <Card style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>REMAINING BALANCE (BAQAYA)</Text>
          <Text
            style={[
              styles.remainingBig,
              balance.remainingBalance > 0
                ? styles.dangerText
                : styles.successText,
            ]}
          >
            {formatPKR(balance.remainingBalance)}
          </Text>

          <View style={styles.splitRow}>
            <View style={styles.splitBox}>
              <Text style={styles.splitLabel}>Total Supplied</Text>
              <Text style={styles.splitValue}>
                {formatPKR(balance.totalSupplied)}
              </Text>
            </View>
            <View style={styles.verticalDivider} />
            <View style={styles.splitBox}>
              <Text style={styles.splitLabel}>Total Received</Text>
              <Text style={[styles.splitValue, styles.successText]}>
                {formatPKR(balance.totalReceived)}
              </Text>
            </View>
          </View>
        </Card>

        {/* Action Strip */}
        <View style={styles.actionBar}>
          <Button
            label="Payment"
            compact
            icon={<Wallet size={15} color={colors.textInverse} />}
            onPress={() => openEntryModal('payment')}
            style={styles.flexOne}
          />
          <Button
            label="New Bill"
            compact
            variant="outline"
            icon={<FilePlus2 size={15} color={colors.textPrimary} />}
            onPress={() => navigation.navigate('BillForm', { shopId: shop.id })}
            style={styles.flexOne}
          />
          <Button
            label="Return"
            compact
            variant="secondary"
            icon={<RotateCcw size={14} color={colors.textPrimary} />}
            onPress={() => openEntryModal('return')}
          />
        </View>

        {/* Ledger Statement */}
        <Text style={styles.sectionTitle}>
          Khata Statement ({ledgerRows.length})
        </Text>

        {ledgerRows.length === 0 ? (
          <EmptyState
            title="No ledger entries yet"
            description="Create a bill or record a payment to start tracking this shop's running balance."
          />
        ) : (
          <Card padded={false}>
            {ledgerRows.map((row, idx) => {
              const isCredit = row.creditAmount > 0;
              const isBill = row.entryType === 'bill' && Boolean(row.referenceId);
              return (
                <Pressable
                  key={row.id}
                  onPress={() => {
                    if (isBill && row.referenceId) {
                      navigation.navigate('BillDetail', {
                        billId: row.referenceId,
                      });
                    }
                  }}
                  style={[
                    styles.ledgerRow,
                    idx < ledgerRows.length - 1 && styles.rowDivider,
                  ]}
                >
                  <View
                    style={[
                      styles.iconWrap,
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

                  <View style={styles.flexOne}>
                    <Text style={styles.rowTitle}>
                      {row.referenceLabel || row.entryType}
                    </Text>
                    <Text style={styles.rowMeta}>
                      {formatShortDate(row.entryDate)}
                      {row.paymentMethod
                        ? ` • ${formatPaymentMethod(row.paymentMethod)}`
                        : ''}
                    </Text>
                    {row.notes ? (
                      <Text style={styles.rowNote} numberOfLines={1}>
                        {row.notes}
                      </Text>
                    ) : null}
                  </View>

                  <View style={styles.rowRight}>
                    <Text
                      style={[
                        styles.rowAmount,
                        { color: isCredit ? colors.success : colors.danger },
                      ]}
                    >
                      {isCredit
                        ? `-${formatPKR(row.creditAmount)}`
                        : `+${formatPKR(row.debitAmount)}`}
                    </Text>
                    <Text style={styles.runningText}>
                      Bal: {formatPKR(row.runningBalance)}
                    </Text>
                  </View>

                  {!isBill ? (
                    <Pressable
                      onPress={() => handleDeleteRow(row)}
                      hitSlop={8}
                      style={styles.rowDelete}
                    >
                      <Trash2 size={14} color={colors.textMuted} />
                    </Pressable>
                  ) : null}
                </Pressable>
              );
            })}
          </Card>
        )}
      </ScrollView>

      {/* Record Payment / Return Modal */}
      <BottomSheetModal
        visible={modalMode !== null}
        onClose={() => setModalMode(null)}
        title={
          modalMode === 'return'
            ? 'Record Iron Return / Credit'
            : 'Receive Payment'
        }
        subtitle={`${shop.shopName} • Current Remaining: ${formatPKR(balance.remainingBalance)}`}
        footer={
          <View style={styles.modalButtons}>
            <Button
              label="Cancel"
              variant="outline"
              onPress={() => setModalMode(null)}
              style={styles.flexOne}
            />
            <Button
              label={saving ? 'Saving...' : 'Save Entry'}
              disabled={saving}
              onPress={handleSaveEntry}
              style={styles.flexOne}
            />
          </View>
        }
      >
        <FormField
          label="Amount (PKR)"
          required
          value={amount}
          onChangeText={setAmount}
          keyboardType="numeric"
          placeholder="e.g. 25000"
        />

        <FormField
          label="Date (YYYY-MM-DD)"
          value={entryDate}
          onChangeText={setEntryDate}
          placeholder="2026-12-05"
        />

        {modalMode === 'payment' ? (
          <ChipSelector
            label="Payment Method"
            options={PAYMENT_METHODS}
            value={paymentMethod}
            onChange={setPaymentMethod}
          />
        ) : null}

        <FormField
          label="Note / Slip Reference"
          value={notes}
          onChangeText={setNotes}
          placeholder={
            modalMode === 'return'
              ? 'e.g. 2 pcs damaged iron returned'
              : 'e.g. Cash received by Usman'
          }
        />
      </BottomSheetModal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  headerIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: 36,
  },
  summaryCard: {
    marginBottom: spacing.md,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
    letterSpacing: 0.5,
  },
  remainingBig: {
    fontSize: 28,
    fontWeight: '700',
    marginTop: spacing.xs,
    fontVariant: ['tabular-nums'],
  },
  dangerText: {
    color: colors.danger,
  },
  successText: {
    color: colors.success,
  },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  splitBox: {
    flex: 1,
  },
  verticalDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.border,
    marginHorizontal: spacing.md,
  },
  splitLabel: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  splitValue: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  actionBar: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  flexOne: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  ledgerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md + 2,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  rowMeta: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  rowNote: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  rowRight: {
    alignItems: 'flex-end',
    marginLeft: spacing.sm,
  },
  rowAmount: {
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  runningText: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  rowDelete: {
    marginLeft: spacing.sm,
    padding: 4,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    padding: spacing.xl,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  modalSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
});
