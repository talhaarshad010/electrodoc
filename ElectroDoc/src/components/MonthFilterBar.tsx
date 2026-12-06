import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { colors, radii, spacing } from '../theme/theme';
import {
  currentMonthKey,
  formatMonthLabel,
  shiftMonthKey,
} from '../utils/format';

interface MonthFilterBarProps {
  /** Selected month in 'YYYY-MM' format, or null for All Time */
  selectedMonth: string | null;
  onChange: (month: string | null) => void;
}

export function MonthFilterBar({
  selectedMonth,
  onChange,
}: MonthFilterBarProps) {
  const activeMonth = selectedMonth || currentMonthKey();
  const isAllTime = selectedMonth === null;

  return (
    <View style={styles.container}>
      {/* Month Stepper */}
      <View style={[styles.stepper, !isAllTime && styles.stepperActive]}>
        <Pressable
          onPress={() => onChange(shiftMonthKey(activeMonth, -1))}
          hitSlop={8}
          style={({ pressed }) => [styles.arrowBtn, pressed && styles.pressed]}
        >
          <ChevronLeft
            size={16}
            color={!isAllTime ? colors.textInverse : colors.textSecondary}
          />
        </Pressable>

        <Pressable
          onPress={() => {
            if (isAllTime) {
              onChange(currentMonthKey());
            }
          }}
          style={styles.monthLabelWrap}
        >
          <Calendar
            size={13}
            color={!isAllTime ? colors.textInverse : colors.textSecondary}
          />
          <Text
            style={[
              styles.monthLabel,
              !isAllTime && styles.monthLabelActive,
            ]}
          >
            {formatMonthLabel(activeMonth)}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => onChange(shiftMonthKey(activeMonth, 1))}
          hitSlop={8}
          style={({ pressed }) => [styles.arrowBtn, pressed && styles.pressed]}
        >
          <ChevronRight
            size={16}
            color={!isAllTime ? colors.textInverse : colors.textSecondary}
          />
        </Pressable>
      </View>

      {/* Quick All Time Toggle */}
      <Pressable
        onPress={() => onChange(isAllTime ? currentMonthKey() : null)}
        style={({ pressed }) => [
          styles.allTimeBtn,
          isAllTime && styles.allTimeBtnActive,
          pressed && styles.pressed,
        ]}
      >
        <Text
          style={[
            styles.allTimeText,
            isAllTime && styles.allTimeTextActive,
          ]}
        >
          All Time
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  stepper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    height: 38,
    paddingHorizontal: spacing.xs,
  },
  stepperActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  arrowBtn: {
    width: 30,
    height: 30,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  monthLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  monthLabelActive: {
    color: colors.textInverse,
  },
  allTimeBtn: {
    height: 38,
    paddingHorizontal: spacing.md + 2,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  allTimeBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  allTimeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  allTimeTextActive: {
    color: colors.textInverse,
  },
  pressed: {
    opacity: 0.75,
  },
});
