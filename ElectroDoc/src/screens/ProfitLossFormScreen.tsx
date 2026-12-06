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
import { ScreenHeader } from '../components/ScreenHeader';
import { RootStackParamList } from '../navigation/types';
import { useAppStore } from '../store/AppStoreContext';
import { colors, radii, spacing } from '../theme/theme';
import { getRoundMetrics, InvestmentRoundStatus } from '../types/models';
import { formatPKR, todayISO } from '../utils/format';

export function ProfitLossFormScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'ProfitLossForm'>>();
  const roundId = route.params?.roundId;

  const { getRoundById, createInvestmentRound, updateInvestmentRound } =
    useAppStore();
  const existing = roundId ? getRoundById(roundId) : undefined;

  const [title, setTitle] = useState(existing?.title || '');
  const [roundDate, setRoundDate] = useState(existing?.roundDate || todayISO());
  const [investedAmount, setInvestedAmount] = useState(
    existing ? String(existing.investedAmount) : '',
  );
  const [otherExpenses, setOtherExpenses] = useState(
    existing ? String(existing.otherExpenses) : '0',
  );
  const [soldAmount, setSoldAmount] = useState(
    existing ? String(existing.soldAmount) : '',
  );
  const [status, setStatus] = useState<InvestmentRoundStatus>(
    existing?.status || 'closed',
  );
  const [notes, setNotes] = useState(existing?.notes || '');
  const [saving, setSaving] = useState(false);

  const preview = useMemo(() => {
    const inv = Number(investedAmount || 0);
    const exp = Number(otherExpenses || 0);
    const sold = Number(soldAmount || 0);
    return getRoundMetrics({
      investedAmount: Number.isNaN(inv) ? 0 : inv,
      otherExpenses: Number.isNaN(exp) ? 0 : exp,
      soldAmount: Number.isNaN(sold) ? 0 : sold,
    });
  }, [investedAmount, otherExpenses, soldAmount]);

  const handleSave = async () => {
    const inv = Number(investedAmount);
    const exp = Number(otherExpenses || 0);
    const sold = Number(soldAmount || 0);

    if (investedAmount.trim() === '' || Number.isNaN(inv) || inv < 0) {
      Alert.alert(
        'Required',
        'Please enter the purchase / invested amount in PKR (e.g. 80000).',
      );
      return;
    }
    if (Number.isNaN(exp) || exp < 0) {
      Alert.alert('Invalid Expenses', 'Extra expenses must be 0 or greater.');
      return;
    }
    if (Number.isNaN(sold) || sold < 0) {
      Alert.alert('Invalid Sale Amount', 'Sold amount must be 0 or greater.');
      return;
    }

    try {
      setSaving(true);
      if (existing) {
        await updateInvestmentRound(existing.id, {
          title: title.trim() || existing.title,
          roundDate: roundDate.trim() || todayISO(),
          investedAmount: inv,
          otherExpenses: exp,
          soldAmount: sold,
          status,
          notes: notes.trim(),
        });
        navigation.goBack();
      } else {
        const created = await createInvestmentRound({
          title: title.trim() || undefined,
          roundDate: roundDate.trim() || todayISO(),
          investedAmount: inv,
          otherExpenses: exp,
          soldAmount: sold,
          status: sold > 0 ? status : 'open',
          notes: notes.trim(),
        });
        navigation.replace('ProfitLossDetail', { roundId: created.id });
      }
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to save investment round');
    } finally {
      setSaving(false);
    }
  };

  const isProfit = preview.profitLoss > 0;
  const isLoss = preview.profitLoss < 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title={existing ? `Edit ${existing.roundNumber}` : 'New Investment Round'}
        subtitle="Track purchase cost vs total sales"
        onBack={() => navigation.goBack()}
      />

      <FormScrollView>
        <Card>
          <FormField
            label="Round Title (Optional)"
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Dec Batch #1 / Iron Lot"
            helper="Leave blank to auto-name (Investment Round #1, #2...)"
          />

          <FormField
            label="Date (YYYY-MM-DD)"
            value={roundDate}
            onChangeText={setRoundDate}
            placeholder="2026-12-05"
          />

          <FormField
            label="Bought / Invested Amount (PKR)"
            required
            value={investedAmount}
            onChangeText={setInvestedAmount}
            keyboardType="numeric"
            placeholder="e.g. 80000"
          />

          <FormField
            label="Extra Expenses (PKR)"
            value={otherExpenses}
            onChangeText={setOtherExpenses}
            keyboardType="numeric"
            placeholder="0"
            helper="Optional: transport, packing, labor cost for this round"
          />

          <FormField
            label="Sold Amount (PKR)"
            value={soldAmount}
            onChangeText={setSoldAmount}
            keyboardType="numeric"
            placeholder="e.g. 94000 (or 0 if still selling)"
            helper="You can enter total sale now or add sales incrementally later"
          />

          <ChipSelector
            label="Round Status"
            options={[
              { label: 'Completed (Closed)', value: 'closed' },
              { label: 'Still Selling (Open)', value: 'open' },
            ]}
            value={status}
            onChange={setStatus}
          />

          <FormField
            label="Notes"
            value={notes}
            onChangeText={setNotes}
            multiline
            placeholder="Items bought, supplier, market remarks..."
          />

          {/* Live Calculation Preview */}
          <View
            style={[
              styles.previewBox,
              isProfit
                ? styles.profitBg
                : isLoss
                ? styles.lossBg
                : styles.neutralBg,
            ]}
          >
            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>Total Cost</Text>
              <Text style={styles.previewVal}>
                {formatPKR(preview.totalCost)}
              </Text>
            </View>
            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>Total Sold</Text>
              <Text style={styles.previewVal}>
                {formatPKR(preview.soldAmount)}
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.previewRow}>
              <Text style={styles.resultLabel}>
                {isProfit ? 'Net Profit' : isLoss ? 'Net Loss' : 'Break-Even'}
              </Text>
              <View style={styles.resultRight}>
                <Text
                  style={[
                    styles.resultAmount,
                    isProfit
                      ? styles.successText
                      : isLoss
                      ? styles.dangerText
                      : styles.neutralText,
                  ]}
                >
                  {formatPKR(preview.profitLoss, true)}
                </Text>
                {preview.roiPercent !== null ? (
                  <Text style={styles.roiText}>
                    ({preview.roiPercent >= 0 ? '+' : ''}
                    {preview.roiPercent}%)
                  </Text>
                ) : null}
              </View>
            </View>
          </View>

          <Button
            label={
              saving
                ? 'Saving...'
                : existing
                ? 'Update Investment Round'
                : 'Save Investment Round'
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
  previewBox: {
    borderRadius: radii.sm,
    padding: spacing.md + 2,
    marginBottom: spacing.lg,
    gap: spacing.xs + 2,
    borderWidth: 1,
  },
  profitBg: {
    backgroundColor: colors.successSoft,
    borderColor: '#BBF7D0',
  },
  lossBg: {
    backgroundColor: colors.dangerSoft,
    borderColor: '#FECACA',
  },
  neutralBg: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
  },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  previewLabel: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  previewVal: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.1)',
    marginVertical: spacing.xs,
  },
  resultLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  resultRight: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  resultAmount: {
    fontSize: 18,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  roiText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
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
});
