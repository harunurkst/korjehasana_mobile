import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { Text } from './Text';

interface KeypadProps {
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onDoubleZero?: () => void;
  showDoubleZero?: boolean;
}

const KEYS: ReadonlyArray<ReadonlyArray<string>> = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
];

export function BengaliKeypad({ onDigit, onBackspace, onDoubleZero, showDoubleZero = true }: KeypadProps) {
  return (
    <View style={styles.container}>
      {KEYS.map((row, ri) => (
        <View key={ri} style={styles.row}>
          {row.map((k) => (
            <Key key={k} label={k} onPress={() => onDigit(k)} />
          ))}
        </View>
      ))}
      <View style={styles.row}>
        {showDoubleZero ? (
          <Key label="00" onPress={() => onDoubleZero?.()} />
        ) : (
          <View style={styles.spacer} />
        )}
        <Key label="0" onPress={() => onDigit('0')} />
        <Key label="⌫" onPress={onBackspace} variant="action" />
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
        variant === 'action' && styles.actionKey,
        pressed && styles.keyPressed,
      ]}
    >
      <Text
        style={[
          typography.h1,
          { color: variant === 'action' ? colors.danger : colors.text },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  key: {
    flex: 1,
    minHeight: 48,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionKey: {
    backgroundColor: colors.dangerLight,
    borderColor: colors.danger,
  },
  keyPressed: {
    backgroundColor: colors.surfaceAlt,
    transform: [{ scale: 0.97 }],
  },
  spacer: { flex: 1 },
});
