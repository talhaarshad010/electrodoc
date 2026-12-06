import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Eye, EyeOff, Lock, RefreshCw, ShieldCheck } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { FormField } from '../components/FormField';
import { FormScrollView } from '../components/FormScrollView';
import { useAuth } from '../store/AuthContext';
import { colors, radii, spacing } from '../theme/theme';

export function AuthScreen() {
  const {
    initialized,
    businessNameHint,
    checking,
    statusError,
    retryStatus,
    setupOwner,
    login,
  } = useAuth();

  const [businessName, setBusinessName] = useState(businessNameHint);
  const [ownerName, setOwnerName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isSetupMode = initialized === false;

  const handleSubmit = async () => {
    setErrorMsg(null);

    if (isSetupMode) {
      if (!ownerName.trim()) {
        setErrorMsg('Please enter your name.');
        return;
      }
      if (username.trim().length < 3) {
        setErrorMsg('Username must be at least 3 characters.');
        return;
      }
      if (password.length < 4) {
        setErrorMsg('Password / PIN must be at least 4 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }

      try {
        setSubmitting(true);
        await setupOwner({
          businessName: businessName.trim() || businessNameHint,
          ownerName: ownerName.trim(),
          username: username.trim(),
          password,
        });
      } catch (err: any) {
        setErrorMsg(err?.message || 'Setup failed');
      } finally {
        setSubmitting(false);
      }
    } else {
      if (!username.trim() || !password) {
        setErrorMsg('Enter both username and password.');
        return;
      }
      try {
        setSubmitting(true);
        await login(username.trim(), password);
      } catch (err: any) {
        setErrorMsg(err?.message || 'Sign in failed');
      } finally {
        setSubmitting(false);
      }
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <FormScrollView contentContainerStyle={styles.scrollContent}>
          {/* Minimal Brand Header */}
          <View style={styles.brandHeader}>
            <View style={styles.logoCircle}>
              {isSetupMode ? (
                <ShieldCheck size={28} color={colors.textInverse} />
              ) : (
                <Lock size={26} color={colors.textInverse} />
              )}
            </View>
            <Text style={styles.appName}>ElectroDoc</Text>
            <Text style={styles.subtitle}>{businessNameHint}</Text>
          </View>

          {checking ? (
            <Card style={styles.centerBox}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.centerText}>Connecting to server...</Text>
            </Card>
          ) : statusError && initialized === null ? (
            <Card style={styles.centerBox}>
              <Text style={styles.errorTitle}>Server Unavailable</Text>
              <Text style={styles.errorBody}>{statusError}</Text>
              <Button
                label="Retry Connection"
                compact
                icon={<RefreshCw size={15} color={colors.textInverse} />}
                onPress={retryStatus}
              />
            </Card>
          ) : (
            <Card style={styles.formCard}>
              <Text style={styles.cardTitle}>
                {isSetupMode ? 'Create Owner Account' : 'Owner Sign In'}
              </Text>
              <Text style={styles.cardSub}>
                {isSetupMode
                  ? 'One-time private setup. Once created, only your account can access ElectroDoc.'
                  : 'Enter your private owner credentials to unlock your ledgers.'}
              </Text>

              {errorMsg ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorMsg}>{errorMsg}</Text>
                </View>
              ) : null}

              {isSetupMode ? (
                <>
                  <FormField
                    label="Business Name"
                    value={businessName}
                    onChangeText={setBusinessName}
                    placeholder="e.g. Rana Iron Industries"
                  />
                  <FormField
                    label="Your Name (Owner)"
                    required
                    value={ownerName}
                    onChangeText={setOwnerName}
                    placeholder="e.g. Rana Talha"
                  />
                </>
              ) : null}

              <FormField
                label="Username"
                required
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="e.g. owner"
              />

              {/* Password Field with Show/Hide toggle */}
              <View style={styles.fieldWrap}>
                <Text style={styles.fieldLabel}>
                  Password / PIN <Text style={styles.req}>*</Text>
                </Text>
                <View style={styles.passwordBox}>
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    placeholder="At least 4 characters"
                    placeholderTextColor={colors.textMuted}
                    style={styles.passwordInput}
                  />
                  <Pressable
                    onPress={() => setShowPassword(prev => !prev)}
                    hitSlop={10}
                  >
                    {showPassword ? (
                      <EyeOff size={18} color={colors.textSecondary} />
                    ) : (
                      <Eye size={18} color={colors.textSecondary} />
                    )}
                  </Pressable>
                </View>
              </View>

              {isSetupMode ? (
                <FormField
                  label="Confirm Password / PIN"
                  required
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  placeholder="Re-enter password"
                />
              ) : null}

              <Button
                label={
                  submitting
                    ? isSetupMode
                      ? 'Creating Account...'
                      : 'Signing In...'
                    : isSetupMode
                    ? 'Create Owner Account'
                    : 'Sign In'
                }
                disabled={submitting}
                onPress={handleSubmit}
              />
            </Card>
          )}

          <Text style={styles.footerNote}>
            Private Single-Owner Ledger • Secured with MongoDB
          </Text>
      </FormScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flexOne: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: spacing.xxl,
  },
  logoCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  appName: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
  centerBox: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xxl,
  },
  centerText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  errorTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.danger,
  },
  errorBody: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  formCard: {
    padding: spacing.xl,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  cardSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: spacing.lg,
    lineHeight: 18,
  },
  errorBox: {
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: radii.sm,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorMsg: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.danger,
  },
  fieldWrap: {
    marginBottom: spacing.md + 2,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.xs + 2,
  },
  req: {
    color: colors.danger,
  },
  passwordBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    height: 44,
  },
  passwordInput: {
    flex: 1,
    fontSize: 14,
    color: colors.textPrimary,
    padding: 0,
    marginRight: spacing.sm,
  },
  footerNote: {
    fontSize: 11,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.xl,
  },
});
