import React, { useState } from 'react';
import { Alert, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ChipSelector } from '../components/ChipSelector';
import { FormField } from '../components/FormField';
import { FormScrollView } from '../components/FormScrollView';
import { ScreenHeader } from '../components/ScreenHeader';
import { useAppStore } from '../store/AppStoreContext';
import { colors, spacing } from '../theme/theme';

export function BusinessProfileScreen() {
  const navigation = useNavigation();
  const { businessProfile, updateBusinessProfile } = useAppStore();

  const [businessName, setBusinessName] = useState(businessProfile.businessName);
  const [ownerName, setOwnerName] = useState(businessProfile.ownerName);
  const [phone, setPhone] = useState(businessProfile.phone);
  const [address, setAddress] = useState(businessProfile.address);
  const [billPrefix, setBillPrefix] = useState(businessProfile.billPrefix);
  const [defaultPrintFormat, setDefaultPrintFormat] = useState<
    'A4' | 'thermal_80mm'
  >(businessProfile.defaultPrintFormat);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!businessName.trim()) {
      Alert.alert('Required', 'Business name is required.');
      return;
    }
    try {
      setSaving(true);
      await updateBusinessProfile({
        businessName: businessName.trim(),
        ownerName: ownerName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        billPrefix: billPrefix.trim().toUpperCase() || 'ED',
        defaultPrintFormat,
      });
      Alert.alert('Saved', 'Business profile updated in MongoDB.');
      navigation.goBack();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title="Business Profile"
        subtitle="Appears on bills & ledger statements"
        onBack={() => navigation.goBack()}
      />
      <FormScrollView>
        <Card>
          <FormField
            label="Business / Factory Name"
            required
            value={businessName}
            onChangeText={setBusinessName}
            placeholder="e.g. Rana Iron Industries"
          />
          <FormField
            label="Owner Name"
            value={ownerName}
            onChangeText={setOwnerName}
            placeholder="Your full name"
          />
          <FormField
            label="Phone Number"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="0300-1234567"
          />
          <FormField
            label="Factory / Office Address"
            value={address}
            onChangeText={setAddress}
            multiline
            placeholder="Industrial Area, City"
          />
          <FormField
            label="Bill Number Prefix"
            value={billPrefix}
            onChangeText={setBillPrefix}
            autoCapitalize="characters"
            maxLength={6}
            helper="Example: ED produces bills like ED-0001, ED-0002"
          />
          <ChipSelector
            label="Default Print Format"
            options={[
              { label: 'A4 Paper PDF', value: 'A4' },
              { label: '80mm Thermal Receipt', value: 'thermal_80mm' },
            ]}
            value={defaultPrintFormat}
            onChange={setDefaultPrintFormat}
          />
          <Button
            label={saving ? 'Saving...' : 'Save Business Profile'}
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
    paddingBottom: 32,
  },
});
