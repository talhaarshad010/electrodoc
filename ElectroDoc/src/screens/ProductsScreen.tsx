import React, { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomSheetModal } from '../components/BottomSheetModal';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ChipSelector } from '../components/ChipSelector';
import { EmptyState } from '../components/EmptyState';
import { FormField } from '../components/FormField';
import { ScreenHeader } from '../components/ScreenHeader';
import { StatusBadge } from '../components/StatusBadge';
import { useAppStore } from '../store/AppStoreContext';
import { colors, radii, spacing } from '../theme/theme';
import { Product, ProductCategory, ProductUnit } from '../types/models';
import { formatPKR } from '../utils/format';

const CATEGORIES: { label: string; value: ProductCategory }[] = [
  { label: 'Dry Iron', value: 'Dry Iron' },
  { label: 'Steam Iron', value: 'Steam Iron' },
  { label: 'Heavy Weight', value: 'Heavy Weight' },
  { label: 'Spare Parts', value: 'Spare Parts' },
];

const UNITS: { label: string; value: ProductUnit }[] = [
  { label: 'Piece', value: 'Piece' },
  { label: 'Carton', value: 'Carton' },
  { label: 'Dozen', value: 'Dozen' },
];

export function ProductsScreen() {
  const navigation = useNavigation();
  const {
    products,
    refreshing,
    refreshAll,
    createProduct,
    updateProduct,
    deleteProduct,
  } = useAppStore();

  const [query, setQuery] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [modelCode, setModelCode] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Dry Iron');
  const [unit, setUnit] = useState<ProductUnit>('Piece');
  const [defaultPrice, setDefaultPrice] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      p =>
        p.name.toLowerCase().includes(q) ||
        p.modelCode.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q),
    );
  }, [products, query]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setModelCode('');
    setCategory('Dry Iron');
    setUnit('Piece');
    setDefaultPrice('');
    setModalVisible(true);
  };

  const openEdit = (item: Product) => {
    setEditing(item);
    setName(item.name);
    setModelCode(item.modelCode);
    setCategory(item.category);
    setUnit(item.unit);
    setDefaultPrice(String(item.defaultPrice));
    setModalVisible(true);
  };

  const handleSave = async () => {
    const trimmedName = name.trim();
    const priceNum = Number(defaultPrice);
    if (!trimmedName) {
      Alert.alert('Required', 'Please enter the iron / product name.');
      return;
    }
    if (Number.isNaN(priceNum) || priceNum < 0) {
      Alert.alert('Invalid Price', 'Please enter a valid price in PKR.');
      return;
    }

    try {
      setSaving(true);
      if (editing) {
        await updateProduct(editing.id, {
          name: trimmedName,
          modelCode: modelCode.trim(),
          category,
          unit,
          defaultPrice: priceNum,
        });
      } else {
        await createProduct({
          name: trimmedName,
          modelCode: modelCode.trim(),
          category,
          unit,
          defaultPrice: priceNum,
        });
      }
      setModalVisible(false);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (item: Product) => {
    Alert.alert(
      'Delete Product',
      `Remove "${item.name}" from your iron catalog? Existing bills will keep their saved item history.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteProduct(item.id);
            } catch (err: any) {
              Alert.alert('Error', err?.message || 'Could not delete product');
            }
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScreenHeader
        title="Iron Products"
        subtitle={`${products.length} item(s) in catalog`}
        onBack={() => navigation.goBack()}
        rightElement={
          <Button
            label="Add"
            compact
            icon={<Plus size={15} color={colors.textInverse} />}
            onPress={openAdd}
          />
        }
      />

      <View style={styles.searchBarWrap}>
        <View style={styles.searchBox}>
          <Search size={16} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search iron model or code..."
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
      >
        {filtered.length === 0 ? (
          <EmptyState
            title="No iron items yet"
            description="Add the electric iron models or spare parts you manufacture so you can pick them quickly when creating orders and bills."
            action={<Button label="Add First Iron Item" onPress={openAdd} />}
          />
        ) : (
          filtered.map(item => (
            <Card key={item.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <Text style={styles.meta}>
                    {item.modelCode ? `${item.modelCode} • ` : ''}
                    {item.unit}
                  </Text>
                </View>
                <Text style={styles.price}>{formatPKR(item.defaultPrice)}</Text>
              </View>

              <View style={styles.footerRow}>
                <StatusBadge label={item.category} tone="neutral" />
                <View style={styles.actions}>
                  <Pressable
                    onPress={() => openEdit(item)}
                    style={styles.iconBtn}
                  >
                    <Pencil size={15} color={colors.textSecondary} />
                  </Pressable>
                  <Pressable
                    onPress={() => handleDelete(item)}
                    style={styles.iconBtn}
                  >
                    <Trash2 size={15} color={colors.danger} />
                  </Pressable>
                </View>
              </View>
            </Card>
          ))
        )}
      </ScrollView>

      <BottomSheetModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title={editing ? 'Edit Iron Item' : 'Add Iron Item'}
        footer={
          <View style={styles.modalButtons}>
            <Button
              label="Cancel"
              variant="outline"
              onPress={() => setModalVisible(false)}
              style={styles.flexOne}
            />
            <Button
              label={saving ? 'Saving...' : 'Save Item'}
              disabled={saving}
              onPress={handleSave}
              style={styles.flexOne}
            />
          </View>
        }
      >
        <FormField
          label="Item Name"
          required
          value={name}
          onChangeText={setName}
          placeholder="e.g. Heavy Deluxe Iron 1200W"
        />
        <FormField
          label="Model Code"
          value={modelCode}
          onChangeText={setModelCode}
          placeholder="e.g. RI-220"
        />
        <ChipSelector
          label="Category"
          options={CATEGORIES}
          value={category}
          onChange={setCategory}
        />
        <ChipSelector
          label="Unit"
          options={UNITS}
          value={unit}
          onChange={setUnit}
        />
        <FormField
          label="Default Rate (PKR)"
          required
          value={defaultPrice}
          onChangeText={setDefaultPrice}
          keyboardType="numeric"
          placeholder="e.g. 3200"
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
  searchBarWrap: {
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
  card: {
    padding: spacing.lg,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  flexOne: {
    flex: 1,
  },
  itemName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  meta: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  price: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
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
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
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
    maxHeight: '88%',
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
