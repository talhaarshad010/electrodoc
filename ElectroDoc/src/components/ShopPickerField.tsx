import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ChevronDown, Search, Store } from 'lucide-react-native';
import { useAppStore } from '../store/AppStoreContext';
import { colors, radii, spacing } from '../theme/theme';
import { formatPKR } from '../utils/format';
import { BottomSheetModal } from './BottomSheetModal';

interface ShopPickerFieldProps {
  label?: string;
  selectedShopId: string;
  onSelect: (shopId: string) => void;
  disabled?: boolean;
}

export function ShopPickerField({
  label = 'Shop Owner',
  selectedShopId,
  onSelect,
  disabled = false,
}: ShopPickerFieldProps) {
  const { shops, getShopById, getShopBalance } = useAppStore();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selectedShop = selectedShopId ? getShopById(selectedShopId) : undefined;
  const selectedBalance = selectedShop
    ? getShopBalance(selectedShop.id).remainingBalance
    : 0;

  const filtered = shops.filter(s => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      s.shopName.toLowerCase().includes(q) ||
      s.ownerName.toLowerCase().includes(q) ||
      s.cityArea.toLowerCase().includes(q)
    );
  });

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>
        {label} <Text style={styles.req}>*</Text>
      </Text>
      <Pressable
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={[styles.trigger, disabled && styles.disabled]}
      >
        <View style={styles.flexOne}>
          {selectedShop ? (
            <>
              <Text style={styles.shopTitle}>{selectedShop.shopName}</Text>
              <Text style={styles.shopSub}>
                {selectedShop.ownerName} • Current Bal:{' '}
                {formatPKR(selectedBalance)}
              </Text>
            </>
          ) : (
            <Text style={styles.placeholder}>Tap to select shop owner...</Text>
          )}
        </View>
        <ChevronDown size={18} color={colors.textSecondary} />
      </Pressable>

      <BottomSheetModal
        visible={open}
        onClose={() => setOpen(false)}
        title="Select Shop Owner"
      >
        <View style={styles.searchBox}>
          <Search size={16} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search shop name or city..."
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
          />
        </View>

        {filtered.length === 0 ? (
          <Text style={styles.emptyText}>
            No shops found. Add a shop owner in the Shops tab first.
          </Text>
        ) : (
          filtered.map(shop => {
            const bal = getShopBalance(shop.id).remainingBalance;
            const active = shop.id === selectedShopId;
            return (
              <Pressable
                key={shop.id}
                onPress={() => {
                  onSelect(shop.id);
                  setOpen(false);
                  setQuery('');
                }}
                style={[styles.row, active && styles.rowActive]}
              >
                <Store
                  size={16}
                  color={active ? colors.accent : colors.textSecondary}
                />
                <View style={styles.flexOne}>
                  <Text style={styles.rowTitle}>{shop.shopName}</Text>
                  <Text style={styles.rowSub}>
                    {shop.ownerName}
                    {shop.cityArea ? ` • ${shop.cityArea}` : ''}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.rowBal,
                    bal > 0 ? styles.danger : styles.success,
                  ]}
                >
                  {formatPKR(bal)}
                </Text>
              </Pressable>
            );
          })
        )}
      </BottomSheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: spacing.md + 2,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.xs + 2,
  },
  req: {
    color: colors.danger,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  disabled: {
    backgroundColor: colors.surfaceMuted,
  },
  flexOne: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  shopTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  shopSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  placeholder: {
    fontSize: 14,
    color: colors.textMuted,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    padding: spacing.xl,
    maxHeight: '80%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    height: 40,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.textPrimary,
    padding: 0,
  },
  list: {
    maxHeight: 360,
  },
  emptyText: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: spacing.xl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowActive: {
    backgroundColor: colors.accentSoft,
    borderRadius: radii.sm,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  rowSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  rowBal: {
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  danger: {
    color: colors.danger,
  },
  success: {
    color: colors.success,
  },
});
