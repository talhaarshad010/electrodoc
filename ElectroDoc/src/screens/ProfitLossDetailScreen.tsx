import React, { useState } from 'react';
import {
  Alert,
  Pressable,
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
  CheckCircle2,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomSheetModal } from '../components/BottomSheetModal';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { FormField } from '../components/FormField';
import { ScreenHeader } from '../components/ScreenHeader';
import { StatusBadge } from '../components/StatusBadge';
import { RootStackParamList } from '../navigation/types';
import { useAppStore } from '../store/AppStoreContext';
import { colors, radii, spacing } from '../theme/theme';
import { getRoundMetrics, RoundTransaction } from '../types/models';
import { formatPKR, formatShortDate, todayISO } from '../utils/format';

export function ProfitLossDetailScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'ProfitLossDetail'>>();
  const { roundId } = route.params;

  const {
    getRoundById,
    updateInvestmentRound,
    addRoundTransaction,
    deleteRoundTransaction,
    deleteInvestmentRound,
  } = useAppStore();

  const round = getRoundById(roundId);
  const [txModalType, setTxModalType] = useState<'sale' | 'cost' | null>(null);
  const [txAmount, setTxAmount] = useState('');
  const [txDate, setTxDate] = useState(todayISO());
  const [txNote, setTxNote] = useState('');
  const [busy, setBusy] = useState(false);

  if (!round) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <ScreenHeader
          title="Investment Round"
          onBack={() => navigation.goBack()}
        />
        <EmptyState
          title="Round not found"
          description="This investment round may have been deleted."
        />
      </SafeAreaView>
    );
  }

  const metrics = getRoundMetrics(round);
  const isProfit = metrics.profitLoss > 0;
  const isLoss = metrics.profitLoss < 0;

  const openTxModal = (type: 'sale' | 'cost') => {
    setTxModalType(type);
    setTxAmount('');
    setTxDate(todayISO());
    setTxNote('');
  };

  const handleAddTx = async () => {
    const num = Number(txAmount);
    if (Number.isNaN(num) || num <= 0) {
      Alert.alert('Invalid Amount', 'Enter an amount greater than 0.');
      return;
    }
    try {
      setBusy(true);
      await addRoundTransaction(round.id, {
        type: txModalType === 'cost' ? 'cost' : 'sale',
        amount: num,
        date: txDate.trim() || todayISO(),
        note: txNote.trim(),
      });
      setTxModalType(null);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to add entry');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTx = (tx: RoundTransaction) => {
    Alert.alert(
      'Delete Entry',
      `Remove this ${tx.type} entry (${formatPKR(tx.amount)}) and recalculate round totals?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setBusy(true);
              await deleteRoundTransaction(round.id, tx.id);
            } catch (err: any) {
              Alert.alert('Error', err?.message || 'Failed to remove entry');
            } finally {
              setBusy(false);
            }
          },
        },
      ],
    );
  };

  const handleToggleStatus = async () => {
    try {
      setBusy(true);
      await updateInvestmentRound(round.id, {
        status: round.status === 'closed' ? 'open' : 'closed',
      });
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to update status');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteRound = () => {
    Alert.alert(
      'Delete Investment Round',
      `Delete "${round.title}" (${round.roundNumber}) permanently?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setBusy(true);
              await deleteInvestmentRound(round.id);
              navigation.goBack();
            } catch (err: any) {
              Alert.alert('Error', err?.message || 'Could not delete round');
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
        title={round.roundNumber}
        subtitle={round.title}
        onBack={() => navigation.goBack()}
        rightElement={
          <View style={styles.headerRight}>
            <StatusBadge
              label={round.status === 'closed' ? 'Completed' : 'Open'}
              tone={round.status === 'closed' ? 'success' : 'warning'}
            />
            <Pressable
              onPress={() =>
                navigation.navigate('ProfitLossForm', { roundId: round.id })
              }
              style={styles.headerIconBtn}
            >
              <Pencil size={15} color={colors.textPrimary} />
            </Pressable>
          </View>
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
      >
        {/* Net Profit / Loss Summary Card */}
        <Card>
          <View style={styles.topMetaRow}>
            <Text style={styles.smallHeading}>
              {isProfit
                ? 'ROUND NET PROFIT'
                : isLoss
                ? 'ROUND NET LOSS'
                : 'ROUND RESULT'}
            </Text>
            <Text style={styles.dateText}>
              {formatShortDate(round.roundDate)}
            </Text>
          </View>

          <View style={styles.bigRow}>
            <Text
              style={[
                styles.bigAmount,
                isProfit
                  ? styles.successText
                  : isLoss
                  ? styles.dangerText
                  : styles.neutralText,
              ]}
            >
              {formatPKR(metrics.profitLoss, true)}
            </Text>
            {metrics.roiPercent !== null ? (
              <StatusBadge
                label={`${metrics.roiPercent >= 0 ? '+' : ''}${metrics.roiPercent}% ROI`}
                tone={isProfit ? 'success' : isLoss ? 'danger' : 'neutral'}
              />
            ) : null}
          </View>

          <View style={styles.divider} />

          <View style={styles.breakdownRow}>
            <Text style={styles.bkLabel}>Purchase / Invested</Text>
            <Text style={styles.bkVal}>{formatPKR(round.investedAmount)}</Text>
          </View>
          {round.otherExpenses > 0 ? (
            <View style={styles.breakdownRow}>
              <Text style={styles.bkLabel}>Extra Expenses</Text>
              <Text style={styles.bkVal}>
                {formatPKR(round.otherExpenses)}
              </Text>
            </View>
          ) : null}
          <View style={styles.breakdownRow}>
            <Text style={styles.bkStrong}>Total Cost</Text>
            <Text style={styles.bkStrong}>{formatPKR(metrics.totalCost)}</Text>
          </View>
          <View style={styles.breakdownRow}>
            <Text style={styles.bkStrong}>Total Sold (Revenue)</Text>
            <Text style={[styles.bkStrong, styles.successText]}>
              {formatPKR(metrics.soldAmount)}
            </Text>
          </View>

          {round.notes ? (
            <>
              <View style={styles.divider} />
              <Text style={styles.smallHeading}>NOTES</Text>
              <Text style={styles.noteText}>{round.notes}</Text>
            </>
          ) : null}
        </Card>

        {/* Quick Incremental Entry Actions */}
        <View style={styles.actionRow}>
          <Button
            label="Add Sale"
            compact
            icon={<Plus size={15} color={colors.textInverse} />}
            onPress={() => openTxModal('sale')}
            style={styles.flexOne}
          />
          <Button
            label="Add Cost"
            compact
            variant="outline"
            icon={<Plus size={15} color={colors.textPrimary} />}
            onPress={() => openTxModal('cost')}
            style={styles.flexOne}
          />
        </View>

        {/* Entries Log */}
        <Text style={styles.sectionTitle}>
          Round Entries ({round.transactions.length})
        </Text>

        <Card padded={false}>
          {round.transactions.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>
                No itemized entries yet. Tap "Add Sale" or "Add Cost" to log
                amounts into this round.
              </Text>
            </View>
          ) : (
            [...round.transactions].reverse().map((tx, idx, arr) => {
              const isSale = tx.type === 'sale';
              return (
                <View
                  key={tx.id || `${tx.type}-${idx}`}
                  style={[
                    styles.txRow,
                    idx < arr.length - 1 && styles.rowBorder,
                  ]}
                >
                  <View
                    style={[
                      styles.txIcon,
                      {
                        backgroundColor: isSale
                          ? colors.successSoft
                          : colors.dangerSoft,
                      },
                    ]}
                  >
                    {isSale ? (
                      <ArrowDownLeft size={16} color={colors.success} />
                    ) : (
                      <ArrowUpRight size={16} color={colors.danger} />
                    )}
                  </View>

                  <View style={styles.flexOne}>
                    <Text style={styles.txTitle}>
                      {tx.note || (isSale ? 'Sale' : 'Cost / Expense')}
                    </Text>
                    <Text style={styles.txMeta}>
                      {isSale ? 'Sale Revenue' : 'Cost'} •{' '}
                      {formatShortDate(tx.date)}
                    </Text>
                  </View>

                  <Text
                    style={[
                      styles.txAmount,
                      isSale ? styles.successText : styles.dangerText,
                    ]}
                  >
                    {isSale
                      ? `+${formatPKR(tx.amount)}`
                      : `-${formatPKR(tx.amount)}`}
                  </Text>

                  <Pressable
                    onPress={() => handleDeleteTx(tx)}
                    hitSlop={8}
                    style={styles.txDelete}
                  >
                    <Trash2 size={14} color={colors.textMuted} />
                  </Pressable>
                </View>
              );
            })
          )}
        </Card>

        {/* Status & Delete Controls */}
        <View style={styles.bottomActions}>
          <Button
            label={
              round.status === 'closed' ? 'Reopen Round' : 'Mark Completed'
            }
            variant="secondary"
            disabled={busy}
            icon={
              round.status === 'closed' ? (
                <RotateCcw size={15} color={colors.textPrimary} />
              ) : (
                <CheckCircle2 size={15} color={colors.textPrimary} />
              )
            }
            onPress={handleToggleStatus}
            style={styles.flexOne}
          />
          <Button
            label="Delete"
            variant="danger"
            disabled={busy}
            icon={<Trash2 size={15} color={colors.textInverse} />}
            onPress={handleDeleteRound}
          />
        </View>
      </ScrollView>

      {/* Add Sale / Cost Modal */}
      <BottomSheetModal
        visible={txModalType !== null}
        onClose={() => setTxModalType(null)}
        title={
          txModalType === 'sale'
            ? 'Add Sale to Round'
            : 'Add Cost / Expense to Round'
        }
        footer={
          <View style={styles.modalButtons}>
            <Button
              label="Cancel"
              variant="outline"
              onPress={() => setTxModalType(null)}
              style={styles.flexOne}
            />
            <Button
              label={busy ? 'Saving...' : 'Save Entry'}
              disabled={busy}
              onPress={handleAddTx}
              style={styles.flexOne}
            />
          </View>
        }
      >
        <FormField
          label="Amount (PKR)"
          required
          value={txAmount}
          onChangeText={setTxAmount}
          keyboardType="numeric"
          placeholder={txModalType === 'sale' ? 'e.g. 30000' : 'e.g. 2500'}
        />
        <FormField
          label="Date (YYYY-MM-DD)"
          value={txDate}
          onChangeText={setTxDate}
        />
        <FormField
          label="Note"
          value={txNote}
          onChangeText={setTxNote}
          placeholder={
            txModalType === 'sale'
              ? 'e.g. Sold 10 irons to Hall Road shop'
              : 'e.g. Rickshaw / delivery / packing'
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
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  headerIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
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
    gap: spacing.md,
    paddingBottom: 36,
  },
  topMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  smallHeading: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 0.5,
  },
  dateText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  bigRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  bigAmount: {
    fontSize: 28,
    fontWeight: '700',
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
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs + 2,
  },
  bkLabel: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  bkVal: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  bkStrong: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  noteText: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  flexOne: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  emptyBox: {
    padding: spacing.lg,
  },
  emptyText: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md + 2,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  txIcon: {
    width: 32,
    height: 32,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  txTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  txMeta: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  txAmount: {
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  txDelete: {
    marginLeft: spacing.sm,
    padding: 4,
  },
  bottomActions: {
    flexDirection: 'row',
    gap: spacing.md,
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
    marginBottom: spacing.lg,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
});
