import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '@/theme';
import { Text } from './Text';
import { fmt } from '@/utils/fmt';

interface TeamChipProps {
  name: string;
  selected?: boolean;
  count?: number;
  onPress?: () => void;
}

export function TeamChip({ name, selected, count, onPress }: TeamChipProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.selected,
        pressed && styles.pressed,
      ]}
    >
      <Text
        variant="bodyMedium"
        color={selected ? 'textOnPrimary' : 'text'}
      >
        {name}
        {count !== undefined ? `  (${fmt.int(count)})` : ''}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.base,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    marginRight: spacing.sm,
  },
  selected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  pressed: {
    opacity: 0.7,
  },
});
