import React, { useMemo, useState } from 'react';
import {
  Alert,
  Linking,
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
import { ChevronRight, FileDown, Plus, Search } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api, API_BASE_URL } from '../api/client';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { ScreenHeader } from '../components/ScreenHeader';
import { StatusBadge } from '../components/StatusBadge';
import { RootStackParamList } from '../navigation/types';
import { useAppStore } from '../store/AppStoreContext';
import { colors, radii, spacing } from '../theme/theme';
import { formatPKR, formatShortDate } from '../utils/format';

export function BillsScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { bills, getShopById, refreshing, refreshAll } = useAppStore();
  const [query, setQuery] = useState('');
  const [loadingPdfId, setLoadingPdfId] = useState<string | null>(null);

  const handleQuickPdf = async (billId: string) => {
    try {
      setLoadingPdfId(billId);
      const res = await api.getBillPdfLink(billId, 'A4');
      await Linking.openURL(`${API_BASE_URL}${res.path}`);
    } catch (err: any) {
      Alert.alert('PDF Error', err?.message || 'Could not generate bill PDF');
    } finally {
      setLoadingPdfId(null);
    }
  };

  const filteredBills = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return bills;
    return bills.filter(bill => {
      const shop = getShopById(bill.shopId);
      return (
        bill.billNumber.toLowerCase().includes(q) ||
        (shop?.shopName.toLowerCase().includes(q) ?? false) ||
        (shop?.ownerName.toLowerCase().includes(q) ?? false)
      );
    });
  }, [bills, getShopById, query]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title="Bill Book"
        subtitle={`${bills.length} bill(s) recorded`}
        rightElement={
          <Button
            label="New Bill"
            compact
            icon={<Plus size={15} color={colors.textInverse} />}
            onPress={() => navigation.navigate('BillForm')}
          />
        }
      />

      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <Search size={16} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search by bill # or shop name..."
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
          />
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
        {filteredBills.length === 0 ? (
          <EmptyState
            title={bills.length === 0 ? 'No bills created yet' : 'No matching bills'}
            description={
              bills.length === 0
                ? 'Issue your first iron supply bill to automatically post it to the shop owner ledger.'
                : 'Try searching with a different bill number or shop name.'
            }
            action={
              bills.length === 0 ? (
                <Button
                  label="Create First Bill"
                  onPress={() => navigation.navigate('BillForm')}
                />
              ) : undefined
            }
          />
        ) : (
          filteredBills.map(bill => {
            const shop = getShopById(bill.shopId);
            const remainingOnBill = Math.max(
              0,
              bill.totalAmount - bill.paidAtBilling,
            );
            return (
              <Pressable
                key={bill.id}
                onPress={() =>
                  navigation.navigate('BillDetail', { billId: bill.id })
                }
                style={({ pressed }) => pressed && styles.pressed}
              >
                <Card>
                  <View style={styles.rowBetween}>
                    <Text style={styles.billNum}>{bill.billNumber}</Text>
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
                  </View>

                  <View style={styles.shopRow}>
                    <View style={styles.flexOne}>
                      <Text style={styles.shopName}>
                        {shop?.shopName ?? 'Unknown Shop'}
                      </Text>
                      <Text style={styles.meta}>
                        {bill.items.length} item(s) •{' '}
                        {formatShortDate(bill.billDate)}
                      </Text>
                    </View>
                    <ChevronRight size={16} color={colors.textMuted} />
                  </View>

                  <View style={styles.footerRow}>
                    <Text style={styles.paidText}>
                      Paid: {formatPKR(bill.paidAtBilling)}
                    </Text>
                    <View style={styles.footerRight}>
                      <Text style={styles.totalText}>
                        Total: {formatPKR(bill.totalAmount)}
                      </Text>
                      <Pressable
                        onPress={() => handleQuickPdf(bill.id)}
                        disabled={loadingPdfId === bill.id}
                        hitSlop={8}
                        style={styles.pdfBtn}
                      >
                        <FileDown size={13} color={colors.accent} />
                        <Text style={styles.pdfBtnText}>
                          {loadingPdfId === bill.id ? '...' : 'PDF'}
                        </Text>
                      </Pressable>
                    </View>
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
  searchWrap: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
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
  billNum: {
    fontSize: 13,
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
  paidText: {
    fontSize: 12,
    color: colors.success,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  totalText: {
    fontSize: 14,
    color: colors.textPrimary,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  footerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  pdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.accentSoft,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  pdfBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.accent,
  },
});
