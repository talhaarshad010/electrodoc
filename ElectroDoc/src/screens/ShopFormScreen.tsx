import React, { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Trash2 } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { FormField } from '../components/FormField';
import { FormScrollView } from '../components/FormScrollView';
import { ScreenHeader } from '../components/ScreenHeader';
import { RootStackParamList } from '../navigation/types';
import { useAppStore } from '../store/AppStoreContext';
import { colors, spacing } from '../theme/theme';

export function ShopFormScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'ShopForm'>>();
  const shopId = route.params?.shopId;

  const { getShopById, createShop, updateShop, deleteShop } = useAppStore();
  const existing = shopId ? getShopById(shopId) : undefined;

  const [shopName, setShopName] = useState(existing?.shopName || '');
  const [ownerName, setOwnerName] = useState(existing?.ownerName || '');
  const [phone, setPhone] = useState(existing?.phone || '');
  const [cityArea, setCityArea] = useState(existing?.cityArea || '');
  const [address, setAddress] = useState(existing?.address || '');
  const [openingBalance, setOpeningBalance] = useState(
    existing ? String(existing.openingBalance) : '0',
  );
  const [notes, setNotes] = useState(existing?.notes || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!shopName.trim()) {
      Alert.alert('Required', 'Please enter the shop name.');
      return;
    }
    if (!ownerName.trim()) {
      Alert.alert('Required', 'Please enter the shop owner name.');
      return;
    }
    const opening = Number(openingBalance || 0);
    if (Number.isNaN(opening) || opening < 0) {
      Alert.alert('Invalid Amount', 'Opening balance must be 0 or greater.');
      return;
    }

    try {
      setSaving(true);
      if (existing) {
        await updateShop(existing.id, {
          shopName: shopName.trim(),
          ownerName: ownerName.trim(),
          phone: phone.trim(),
          cityArea: cityArea.trim(),
          address: address.trim(),
          openingBalance: opening,
          notes: notes.trim(),
        });
        navigation.goBack();
      } else {
        const created = await createShop({
          shopName: shopName.trim(),
          ownerName: ownerName.trim(),
          phone: phone.trim(),
          cityArea: cityArea.trim(),
          address: address.trim(),
          openingBalance: opening,
          notes: notes.trim(),
        });
        navigation.replace('ShopLedger', { shopId: created.id });
      }
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to save shop');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (!existing) return;
    Alert.alert(
      'Delete Shop',
      `Delete "${existing.shopName}"? Shops with bills or orders cannot be deleted until those records are cleared.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteShop(existing.id);
              navigation.popToTop();
            } catch (err: any) {
              Alert.alert('Cannot Delete', err?.message || 'Failed to delete shop');
            }
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title={existing ? 'Edit Shop Owner' : 'Add Shop Owner'}
        subtitle={
          existing
            ? 'Update shop profile or opening balance'
            : 'Create a new digital khata account'
        }
        onBack={() => navigation.goBack()}
      />

      <FormScrollView>
        <Card>
          <FormField
            label="Shop Name"
            required
            value={shopName}
            onChangeText={setShopName}
            placeholder="e.g. Al-Madina Electronics"
          />
          <FormField
            label="Shop Owner Name"
            required
            value={ownerName}
            onChangeText={setOwnerName}
            placeholder="e.g. Haji Tariq"
          />
          <FormField
            label="Phone Number"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="0300-1234567"
          />
          <FormField
            label="Market / City"
            value={cityArea}
            onChangeText={setCityArea}
            placeholder="e.g. Hall Road, Lahore"
          />
          <FormField
            label="Full Address"
            value={address}
            onChangeText={setAddress}
            placeholder="Shop #, Plaza, Street"
          />
          <FormField
            label="Opening Remaining Balance (PKR)"
            value={openingBalance}
            onChangeText={setOpeningBalance}
            keyboardType="numeric"
            placeholder="0"
            helper="Enter any existing remaining amount (Baqaya) from your old paper register."
          />
          <FormField
            label="Notes"
            value={notes}
            onChangeText={setNotes}
            multiline
            placeholder="Optional credit terms or delivery notes"
          />

          <Button
            label={
              saving
                ? 'Saving...'
                : existing
                ? 'Update Shop'
                : 'Create Shop & Ledger'
            }
            disabled={saving}
            onPress={handleSave}
          />

          {existing ? (
            <View style={styles.deleteWrap}>
              <Button
                label="Delete Shop"
                variant="danger"
                icon={<Trash2 size={16} color={colors.textInverse} />}
                onPress={handleDelete}
              />
            </View>
          ) : null}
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
  deleteWrap: {
    marginTop: spacing.md,
  },
});
