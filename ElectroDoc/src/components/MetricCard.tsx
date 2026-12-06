import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing } from '../theme/theme';

type MetricTone = 'default' | 'danger' | 'success' | 'warning';

interface MetricCardProps {
  label: string;
  value: string;
  helper?: string;
  tone?: MetricTone;
}

const toneColorMap: Record<MetricTone, string> = {
  default: colors.textPrimary,
  danger: colors.danger,
  success: colors.success,
  warning: colors.warning,
};

export function MetricCard({
  label,
  value,
  helper,
  tone = 'default',
}: MetricCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
      <Text
        style={[styles.value, { color: toneColorMap[tone] }]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
      {helper ? (
        <Text style={styles.helper} numberOfLines={1}>
          {helper}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md + 2,
  },
  label: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  value: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: spacing.xs + 2,
    fontVariant: ['tabular-nums'],
  },
  helper: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
});
