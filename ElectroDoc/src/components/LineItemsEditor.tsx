import React, { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  Check,
  Minus,
  Package,
  Plus,
  Search,
  Trash2,
} from 'lucide-react-native';
import { useAppStore } from '../store/AppStoreContext';
import { colors, radii, spacing } from '../theme/theme';
import { Product, ProductUnit } from '../types/models';
import { formatPKR } from '../utils/format';
import { BottomSheetModal } from './BottomSheetModal';
import { Button } from './Button';

export interface DraftLineItem {
  key: string;
  productId: string;
  itemName: string;
  unit: ProductUnit;
  quantity: string;
  unitPrice: string;
}

interface LineItemsEditorProps {
  items: DraftLineItem[];
  onChange: (items: DraftLineItem[]) => void;
}

const UNITS: ProductUnit[] = ['Piece', 'Carton', 'Dozen'];

export function LineItemsEditor({ items, onChange }: LineItemsEditorProps) {
  const { products, createProduct, deleteProduct } = useAppStore();

  const [pickerOpen, setPickerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Inline "Add new saved item to catalog" form inside the picker
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newUnit, setNewUnit] = useState<ProductUnit>('Piece');
  const [savingNew, setSavingNew] = useState(false);

  const openPicker = () => {
    // Pre-check items already present in this order/bill
    const existingIds = items
      .map(i => i.productId)
      .filter((id): id is string => Boolean(id));
    setSelectedIds(Array.from(new Set(existingIds)));
    setSearchQuery('');
    setShowAddForm(products.length === 0);
    setPickerOpen(true);
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      p =>
        p.name.toLowerCase().includes(q) ||
        p.modelCode.toLowerCase().includes(q) ||
        p.unit.toLowerCase().includes(q),
    );
  }, [products, searchQuery]);

  const toggleProductSelection = (productId: string) => {
    setSelectedIds(prev =>
      prev.includes(productId)
        ? prev.filter(id => id !== productId)
        : [...prev, productId],
    );
  };

  const handleApplySelection = () => {
    // Preserve quantities & custom rates for items already in the order/bill
    const existingByProductId = new Map<string, DraftLineItem>();
    const customItems: DraftLineItem[] = [];

    for (const item of items) {
      if (item.productId) {
        existingByProductId.set(item.productId, item);
      } else {
        customItems.push(item);
      }
    }

    const nextItems: DraftLineItem[] = [...customItems];

    for (const prodId of selectedIds) {
      const existing = existingByProductId.get(prodId);
      if (existing) {
        nextItems.push(existing);
      } else {
        const product = products.find(p => p.id === prodId);
        if (product) {
          nextItems.push({
            key: `${product.id}-${Date.now()}-${Math.random()}`,
            productId: product.id,
            itemName: product.name,
            unit: product.unit,
            quantity: '1',
            unitPrice: String(product.defaultPrice),
          });
        }
      }
    }

    onChange(nextItems);
    setPickerOpen(false);
  };

  const handleSaveNewCatalogItem = async () => {
    const trimmed = newName.trim();
    const rate = Number(newPrice);
    if (!trimmed) {
      Alert.alert('Required', 'Please enter the item name.');
      return;
    }
    if (newPrice.trim() === '' || Number.isNaN(rate) || rate < 0) {
      Alert.alert('Invalid Rate', 'Please enter a valid rate in PKR.');
      return;
    }

    try {
      setSavingNew(true);
      const created = await createProduct({
        name: trimmed,
        modelCode: '',
        category: 'Dry Iron',
        unit: newUnit,
        defaultPrice: rate,
      });
      // Automatically check the newly added item so it's ready for this order/bill
      setSelectedIds(prev => [...prev, created.id]);
      setNewName('');
      setNewPrice('');
      setNewUnit('Piece');
      setShowAddForm(false);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to save item to list');
    } finally {
      setSavingNew(false);
    }
  };

  const handleRemoveFromCatalog = (product: Product) => {
    Alert.alert(
      'Remove Item from Saved List',
      `Delete "${product.name}" from your saved items list?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteProduct(product.id);
              setSelectedIds(prev => prev.filter(id => id !== product.id));
              onChange(items.filter(i => i.productId !== product.id));
            } catch (err: any) {
              Alert.alert('Error', err?.message || 'Could not remove item');
            }
          },
        },
      ],
    );
  };

  const updateItem = (
    key: string,
    field: 'quantity' | 'unitPrice',
    value: string,
  ) => {
    onChange(
      items.map(item =>
        item.key === key ? { ...item, [field]: value } : item,
      ),
    );
  };

  const stepQty = (key: string, delta: number) => {
    onChange(
      items.map(item => {
        if (item.key !== key) return item;
        const current = Number(item.quantity || 0);
        const next = Math.max(1, (Number.isNaN(current) ? 0 : current) + delta);
        return { ...item, quantity: String(next) };
      }),
    );
  };

  const removeItem = (key: string) => {
    onChange(items.filter(item => item.key !== key));
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>
          Iron Items <Text style={styles.req}>*</Text>
        </Text>
        <Button
          label={items.length > 0 ? 'Select / Add Items' : 'Add Item'}
          compact
          variant="outline"
          icon={<Plus size={14} color={colors.textPrimary} />}
          onPress={openPicker}
        />
      </View>

      {items.length === 0 ? (
        <Pressable onPress={openPicker} style={styles.emptyBox}>
          <Package size={18} color={colors.textMuted} />
          <Text style={styles.emptyText}>
            Tap "Add Item" to select from your saved items list
          </Text>
        </Pressable>
      ) : (
        <View style={styles.list}>
          {items.map(item => {
            const qty = Number(item.quantity || 0);
            const rate = Number(item.unitPrice || 0);
            const total =
              !Number.isNaN(qty) && !Number.isNaN(rate) ? qty * rate : 0;

            return (
              <View key={item.key} style={styles.itemCard}>
                <View style={styles.itemTop}>
                  <View style={styles.flexOne}>
                    <Text style={styles.itemName}>{item.itemName}</Text>
                    <Text style={styles.itemUnit}>Unit: {item.unit}</Text>
                  </View>
                  <Pressable
                    onPress={() => removeItem(item.key)}
                    hitSlop={8}
                    style={styles.removeBtn}
                  >
                    <Trash2 size={15} color={colors.danger} />
                  </Pressable>
                </View>

                <View style={styles.inputsRow}>
                  <View style={styles.qtyCol}>
                    <Text style={styles.smallLabel}>Qty</Text>
                    <View style={styles.qtyStepper}>
                      <Pressable
                        onPress={() => stepQty(item.key, -1)}
                        style={styles.stepBtn}
                      >
                        <Minus size={13} color={colors.textPrimary} />
                      </Pressable>
                      <TextInput
                        value={item.quantity}
                        onChangeText={val =>
                          updateItem(item.key, 'quantity', val)
                        }
                        keyboardType="numeric"
                        style={styles.qtyInput}
                      />
                      <Pressable
                        onPress={() => stepQty(item.key, 1)}
                        style={styles.stepBtn}
                      >
                        <Plus size={13} color={colors.textPrimary} />
                      </Pressable>
                    </View>
                  </View>

                  <View style={styles.rateCol}>
                    <Text style={styles.smallLabel}>Rate (PKR)</Text>
                    <TextInput
                      value={item.unitPrice}
                      onChangeText={val =>
                        updateItem(item.key, 'unitPrice', val)
                      }
                      keyboardType="numeric"
                      style={styles.smallInput}
                    />
                  </View>

                  <View style={styles.totalCol}>
                    <Text style={styles.smallLabel}>Total</Text>
                    <Text style={styles.lineTotal}>{formatPKR(total)}</Text>
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      )}

      {/* Saved Items Picker Modal (Select + Add/Remove Saved Items) */}
      <BottomSheetModal
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Select Items"
        subtitle="Tap items to select • Manage your saved list here"
        footer={
          <Button
            label={
              selectedIds.length > 0
                ? `Done (${selectedIds.length} Selected)`
                : 'Done'
            }
            onPress={handleApplySelection}
          />
        }
      >
        {/* Search + Add New Button */}
        <View style={styles.toolbarRow}>
          <View style={styles.searchBox}>
            <Search size={15} color={colors.textMuted} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search saved items..."
              placeholderTextColor={colors.textMuted}
              style={styles.searchInput}
            />
          </View>
          <Pressable
            onPress={() => setShowAddForm(prev => !prev)}
            style={[
              styles.addNewPill,
              showAddForm && styles.addNewPillActive,
            ]}
          >
            <Plus
              size={14}
              color={showAddForm ? colors.textInverse : colors.primary}
            />
            <Text
              style={[
                styles.addNewPillText,
                showAddForm && styles.addNewPillTextActive,
              ]}
            >
              New
            </Text>
          </Pressable>
        </View>

        {/* Inline Add New Item to Saved List */}
        {showAddForm ? (
          <View style={styles.addFormCard}>
            <Text style={styles.addFormTitle}>ADD NEW ITEM TO SAVED LIST</Text>
            <TextInput
              value={newName}
              onChangeText={setNewName}
              placeholder="Item Name (e.g. Heavy Deluxe Iron 1200W)"
              placeholderTextColor={colors.textMuted}
              style={styles.addInput}
            />
            <View style={styles.addFormRow}>
              <TextInput
                value={newPrice}
                onChangeText={setNewPrice}
                keyboardType="numeric"
                placeholder="Rate (PKR)"
                placeholderTextColor={colors.textMuted}
                style={[styles.addInput, styles.flexOne]}
              />
              <View style={styles.unitPills}>
                {UNITS.map(u => {
                  const active = u === newUnit;
                  return (
                    <Pressable
                      key={u}
                      onPress={() => setNewUnit(u)}
                      style={[
                        styles.unitPill,
                        active && styles.unitPillActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.unitPillText,
                          active && styles.unitPillTextActive,
                        ]}
                      >
                        {u}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            <View style={styles.addFormActions}>
              <Button
                label="Cancel"
                compact
                variant="outline"
                onPress={() => setShowAddForm(false)}
                style={styles.flexOne}
              />
              <Button
                label={savingNew ? 'Saving...' : 'Save to List'}
                compact
                disabled={savingNew}
                onPress={handleSaveNewCatalogItem}
                style={styles.flexOne}
              />
            </View>
          </View>
        ) : null}

        {/* Saved Items Checklist */}
        {filteredProducts.length === 0 ? (
          <View style={styles.emptyCatalogWrap}>
            <Text style={styles.emptyCatalogText}>
              {products.length === 0
                ? 'Your saved item list is empty. Add your iron items above — they will stay saved for all future orders & bills.'
                : 'No saved items match your search.'}
            </Text>
          </View>
        ) : (
          filteredProducts.map(product => {
            const isSelected = selectedIds.includes(product.id);
            return (
              <Pressable
                key={product.id}
                onPress={() => toggleProductSelection(product.id)}
                style={[
                  styles.prodRow,
                  isSelected && styles.prodRowSelected,
                ]}
              >
                <View
                  style={[
                    styles.checkbox,
                    isSelected && styles.checkboxSelected,
                  ]}
                >
                  {isSelected ? (
                    <Check size={13} color={colors.textInverse} />
                  ) : null}
                </View>

                <View style={styles.flexOne}>
                  <Text style={styles.prodName}>{product.name}</Text>
                  <Text style={styles.prodMeta}>
                    {product.unit} • {formatPKR(product.defaultPrice)}
                  </Text>
                </View>

                <Pressable
                  onPress={() => handleRemoveFromCatalog(product)}
                  hitSlop={10}
                  style={styles.catalogTrashBtn}
                >
                  <Trash2 size={15} color={colors.textMuted} />
                </Pressable>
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
    marginBottom: spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  req: {
    color: colors.danger,
  },
  emptyBox: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    borderRadius: radii.sm,
    paddingVertical: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surfaceMuted,
  },
  emptyText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  list: {
    gap: spacing.sm + 2,
  },
  itemCard: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  flexOne: {
    flex: 1,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  itemUnit: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  removeBtn: {
    padding: 4,
  },
  inputsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  qtyCol: {
    flex: 1.25,
  },
  rateCol: {
    flex: 1,
  },
  totalCol: {
    flex: 1,
    alignItems: 'flex-end',
    paddingBottom: 6,
  },
  smallLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  qtyStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.sm,
    height: 36,
  },
  stepBtn: {
    width: 28,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyInput: {
    flex: 1,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    padding: 0,
  },
  smallInput: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    height: 36,
    fontSize: 13,
    color: colors.textPrimary,
  },
  lineTotal: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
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
    padding: spacing.lg,
    maxHeight: '88%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sheetSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    height: 38,
    gap: spacing.xs + 2,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: colors.textPrimary,
    padding: 0,
  },
  addNewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 38,
    paddingHorizontal: spacing.md,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  addNewPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  addNewPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  addNewPillTextActive: {
    color: colors.textInverse,
  },
  addFormCard: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  addFormTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
    letterSpacing: 0.4,
  },
  addInput: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    height: 38,
    fontSize: 13,
    color: colors.textPrimary,
  },
  addFormRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  unitPills: {
    flexDirection: 'row',
    gap: 4,
  },
  unitPill: {
    paddingHorizontal: 8,
    height: 38,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unitPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  unitPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  unitPillTextActive: {
    color: colors.textInverse,
  },
  addFormActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  sheetScroll: {
    maxHeight: 340,
  },
  emptyCatalogWrap: {
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.md,
  },
  emptyCatalogText: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  prodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm + 2,
    borderRadius: radii.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  prodRowSelected: {
    backgroundColor: colors.accentSoft,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  prodName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  prodMeta: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  catalogTrashBtn: {
    padding: 6,
  },
  sheetFooter: {
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: spacing.sm,
  },
});
