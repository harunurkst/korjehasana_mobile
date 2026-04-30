import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { Text } from './Text';
import { fmt } from '@/utils/fmt';

interface PinPadProps {
  value: string;
  length?: number;
  onChange: (next: string) => void;
}

export function PinPad({ value, length = 4, onChange }: PinPadProps) {
  const handleDigit = (d: string) => {
    if (value.length >= length) return;
    onChange(value + d);
  };
  const handleBackspace = () => {
    if (value.length === 0) return;
    onChange(value.slice(0, -1));
  };

  return (
    <View>
      <View style={styles.dots}>
        {Array.from({ length }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              i < value.length && styles.dotFilled,
            ]}
          />
        ))}
      </View>

      <View style={styles.grid}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <Key key={n} label={fmt.digits(n)} onPress={() => handleDigit(String(n))} />
        ))}
        <View style={styles.spacer} />
        <Key label={fmt.digits(0)} onPress={() => handleDigit('0')} />
        <Key label="⌫" onPress={handleBackspace} variant="action" />
      </View>
    </View>
  );
}

interface KeyProps {
  label: string;
  onPress: () => void;
  variant?: 'normal' | 'action';
}

function Key({ label, onPress, variant = 'normal' }: KeyProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.key,
        pressed && styles.keyPressed,
      ]}
    >
      <Text style={[typography.h1, { color: variant === 'action' ? colors.danger : colors.text }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.base,
    marginVertical: spacing.xl,
  },
  dot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.bg,
    borderWidth: 2,
    borderColor: colors.border,
  },
  dotFilled: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.base,
  },
  key: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyPressed: { backgroundColor: colors.surfaceAlt, transform: [{ scale: 0.97 }] },
  spacer: { width: 80, height: 80 },
});
