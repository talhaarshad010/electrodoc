import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Building2,
  ChevronRight,
  Database,
  KeyRound,
  LogOut,
  Package,
  Printer,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react-native';
import { BottomSheetModal } from '../components/BottomSheetModal';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { FormField } from '../components/FormField';
import { ScreenHeader } from '../components/ScreenHeader';
import { StatusBadge } from '../components/StatusBadge';
import { RootStackParamList } from '../navigation/types';
import { useAppStore } from '../store/AppStoreContext';
import { useAuth } from '../store/AuthContext';
import { colors, radii, spacing } from '../theme/theme';

export function MoreScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    businessProfile,
    products,
    shops,
    investmentRounds,
    profitSummary,
    connected,
    error,
    refreshing,
    refreshAll,
  } = useAppStore();
  const { owner, changePassword, logout } = useAuth();

  const [pwModalVisible, setPwModalVisible] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  const openChangePassword = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPwModalVisible(true);
  };

  const handleChangePassword = async () => {
    if (!currentPassword) {
      Alert.alert('Required', 'Enter your current password / PIN.');
      return;
    }
    if (newPassword.length < 4) {
      Alert.alert('Too Short', 'New password / PIN must be at least 4 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Mismatch', 'New passwords do not match.');
      return;
    }

    try {
      setSavingPw(true);
      await changePassword(currentPassword, newPassword);
      setPwModalVisible(false);
      Alert.alert('Updated', 'Your owner password has been updated.');
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Could not change password');
    } finally {
      setSavingPw(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Lock ElectroDoc', 'Sign out and lock the app?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: logout,
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title="More"
        subtitle="Catalog, business profile & owner security"
      />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refreshAll} />
        }
        showsVerticalScrollIndicator={false}
      >
        <Pressable onPress={() => navigation.navigate('BusinessProfile')}>
          <Card style={styles.profileCard}>
            <View style={styles.profileRow}>
              <View style={styles.iconCircle}>
                <Building2 size={20} color={colors.primary} />
              </View>
              <View style={styles.flexOne}>
                <Text style={styles.businessName}>
                  {businessProfile.businessName}
                </Text>
                <Text style={styles.meta}>
                  {businessProfile.phone || 'Tap to add phone'} •{' '}
                  {businessProfile.address || 'Tap to edit profile'}
                </Text>
              </View>
              <ChevronRight size={18} color={colors.textMuted} />
            </View>
          </Card>
        </Pressable>

        <Card padded={false}>
          <Pressable
            onPress={() => navigation.navigate('ProfitLoss')}
            style={({ pressed }) => [
              styles.menuRow,
              styles.divider,
              pressed && styles.pressedRow,
            ]}
          >
            <TrendingUp
              size={18}
              color={
                profitSummary.netProfitLoss >= 0
                  ? colors.success
                  : colors.danger
              }
            />
            <View style={styles.menuTextWrap}>
              <Text style={styles.menuTitle}>Profit & Loss (Investment Rounds)</Text>
              <Text style={styles.meta}>
                {investmentRounds.length} round(s) • Track buy vs sell profit
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('Products')}
            style={({ pressed }) => [
              styles.menuRow,
              styles.divider,
              pressed && styles.pressedRow,
            ]}
          >
            <Package size={18} color={colors.primary} />
            <View style={styles.menuTextWrap}>
              <Text style={styles.menuTitle}>Iron Products Catalog</Text>
              <Text style={styles.meta}>
                {products.length} iron item(s) • Add, edit, or remove models
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('BusinessProfile')}
            style={({ pressed }) => [
              styles.menuRow,
              styles.divider,
              pressed && styles.pressedRow,
            ]}
          >
            <Printer size={18} color={colors.textSecondary} />
            <View style={styles.menuTextWrap}>
              <Text style={styles.menuTitle}>Bill Prefix & Print Settings</Text>
              <Text style={styles.meta}>
                Prefix: {businessProfile.billPrefix} • Format:{' '}
                {businessProfile.defaultPrintFormat}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </Pressable>

          <Pressable
            onPress={refreshAll}
            style={({ pressed }) => [
              styles.menuRow,
              pressed && styles.pressedRow,
            ]}
          >
            <Database
              size={18}
              color={connected ? colors.success : colors.danger}
            />
            <View style={styles.menuTextWrap}>
              <Text style={styles.menuTitle}>Node.js + MongoDB Sync</Text>
              <Text style={styles.meta}>
                {connected
                  ? `Connected • ${shops.length} shop(s) synced`
                  : error || 'Disconnected — tap to retry'}
              </Text>
            </View>
            <StatusBadge
              label={connected ? 'Online' : 'Offline'}
              tone={connected ? 'success' : 'danger'}
            />
          </Pressable>
        </Card>

        {/* Owner Security Card */}
        <Card padded={false}>
          <View style={[styles.menuRow, styles.divider]}>
            <ShieldCheck size={18} color={colors.success} />
            <View style={styles.menuTextWrap}>
              <Text style={styles.menuTitle}>
                {owner?.ownerName || 'Owner Account'}
              </Text>
              <Text style={styles.meta}>
                Signed in as @{owner?.username || 'owner'} • Single-owner mode
              </Text>
            </View>
          </View>

          <Pressable
            onPress={openChangePassword}
            style={({ pressed }) => [
              styles.menuRow,
              styles.divider,
              pressed && styles.pressedRow,
            ]}
          >
            <KeyRound size={18} color={colors.textSecondary} />
            <View style={styles.menuTextWrap}>
              <Text style={styles.menuTitle}>Change Password / PIN</Text>
              <Text style={styles.meta}>Update your private owner login</Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </Pressable>

          <Pressable
            onPress={handleLogout}
            style={({ pressed }) => [
              styles.menuRow,
              pressed && styles.pressedRow,
            ]}
          >
            <LogOut size={18} color={colors.danger} />
            <View style={styles.menuTextWrap}>
              <Text style={[styles.menuTitle, styles.dangerText]}>
                Lock App / Sign Out
              </Text>
              <Text style={styles.meta}>Require owner password to reopen</Text>
            </View>
          </Pressable>
        </Card>

        <Pressable
          onPress={refreshAll}
          style={({ pressed }) => [
            styles.syncBtn,
            pressed && styles.pressedRow,
          ]}
        >
          <RefreshCw size={15} color={colors.textSecondary} />
          <Text style={styles.syncBtnText}>Sync Latest Data from MongoDB</Text>
        </Pressable>
      </ScrollView>

      {/* Change Password Modal */}
      <BottomSheetModal
        visible={pwModalVisible}
        onClose={() => setPwModalVisible(false)}
        title="Change Password / PIN"
        footer={
          <View style={styles.modalButtons}>
            <Button
              label="Cancel"
              variant="outline"
              onPress={() => setPwModalVisible(false)}
              style={styles.flexOne}
            />
            <Button
              label={savingPw ? 'Updating...' : 'Update Password'}
              disabled={savingPw}
              onPress={handleChangePassword}
              style={styles.flexOne}
            />
          </View>
        }
      >
        <FormField
          label="Current Password / PIN"
          required
          value={currentPassword}
          onChangeText={setCurrentPassword}
          secureTextEntry
          autoCapitalize="none"
        />
        <FormField
          label="New Password / PIN"
          required
          value={newPassword}
          onChangeText={setNewPassword}
          secureTextEntry
          autoCapitalize="none"
          placeholder="At least 4 characters"
        />
        <FormField
          label="Confirm New Password"
          required
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          autoCapitalize="none"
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
  scroll: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: 32,
  },
  profileCard: {
    padding: spacing.lg,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  flexOne: {
    flex: 1,
  },
  businessName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  meta: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md + 2,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  pressedRow: {
    backgroundColor: colors.surfaceMuted,
  },
  menuTextWrap: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  dangerText: {
    color: colors.danger,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  syncBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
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
