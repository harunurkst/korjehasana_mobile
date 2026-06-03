import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { colors, radius, spacing } from '@/theme';

export type TxnMode = 'deposit' | 'withdraw' | 'installment';

interface Props {
  mode: TxnMode;
  onSwitch: (next: TxnMode) => void;
}

const LABELS: Record<TxnMode, string> = {
  deposit: '💰 জমা',
  withdraw: '💵 উত্তোলন',
  installment: '↩️ কিস্তি',
};

const ORDER: TxnMode[] = ['deposit', 'installment', 'withdraw'];

export function TxnModeToggle({ mode, onSwitch }: Props) {
  return (
    <View style={styles.container}>
      {ORDER.map((m) => (
        <Segment
          key={m}
          label={LABELS[m]}
          active={mode === m}
          onPress={() => mode !== m && onSwitch(m)}
        />
      ))}
    </View>
  );
}

function Segment({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.segment, active && styles.segmentActive]}
      hitSlop={4}
    >
      <Text
        variant="bodyMedium"
        numberOfLines={1}
        style={{ color: active ? colors.textOnPrimary : colors.text }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  segment: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
    borderRadius: radius.pill,
  },
  segmentActive: {
    backgroundColor: colors.primary,
  },
});
