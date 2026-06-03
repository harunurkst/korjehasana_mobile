import React, { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, spacing, typography } from '@/theme';
import { fmt } from '@/utils/fmt';
import { Text } from './Text';
import { BengaliKeypad } from './BengaliKeypad';
import { toEnglishNumerals } from '@/utils/bengaliNumerals';

interface AmountInputProps {
  value: number;
  onChange: (next: number) => void;
  label?: string;
  max?: number;
}

export function AmountInput({ value, onChange, label, max }: AmountInputProps) {
  const handleDigit = useCallback(
    (digit: string) => {
      const next = Number(`${value}${toEnglishNumerals(digit)}`);
      if (Number.isNaN(next)) return;
      if (max !== undefined && next > max) return;
      if (next > 99_999_999) return;
      onChange(next);
    },
    [value, onChange, max],
  );

  const handleDoubleZero = useCallback(() => {
    const next = value * 100;
    if (max !== undefined && next > max) return;
    if (next > 99_999_999) return;
    onChange(next);
  }, [value, onChange, max]);

  const handleBackspace = useCallback(() => {
    if (value === 0) return;
    onChange(Math.floor(value / 10));
  }, [value, onChange]);

  return (
    <View style={styles.container}>
      <View style={styles.display}>
        <Text style={[typography.amount, styles.amount]}>{fmt.currency(value)}</Text>
        {label ? (
          <Text variant="small" color="textMuted" style={styles.label}>
            {label}
          </Text>
        ) : null}
      </View>
      <BengaliKeypad
        onDigit={handleDigit}
        onBackspace={handleBackspace}
        onDoubleZero={handleDoubleZero}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  display: {
    flexShrink: 1,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amount: {
    color: colors.text,
    textAlign: 'center',
  },
  label: {
    marginTop: spacing.sm,
  },
});
