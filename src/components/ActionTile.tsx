import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '@/theme';
import { Text } from './Text';

interface ActionTileProps {
  glyph: string;
  label: string;
  onPress: () => void;
  tone?: 'primary' | 'success' | 'warning' | 'info' | 'danger';
}

const TONE_BG: Record<NonNullable<ActionTileProps['tone']>, string> = {
  primary: colors.primaryLight,
  success: colors.successLight,
  warning: colors.warningLight,
  info: colors.infoLight,
  danger: colors.dangerLight,
};

const TONE_FG: Record<NonNullable<ActionTileProps['tone']>, string> = {
  primary: colors.primaryDark,
  success: colors.success,
  warning: colors.warning,
  info: colors.info,
  danger: colors.danger,
};

export function ActionTile({ glyph, label, onPress, tone = 'primary' }: ActionTileProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
    >
      <View style={[styles.glyphBox, { backgroundColor: TONE_BG[tone] }]}>
        <Text style={[styles.glyph, { color: TONE_FG[tone] }]}>{glyph}</Text>
      </View>
      <Text variant="bodyMedium" center style={styles.label}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minWidth: 100,
    backgroundColor: colors.bg,
    borderRadius: radius.lg,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: { opacity: 0.7 },
  glyphBox: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  glyph: { fontSize: 28 },
  label: { textAlign: 'center' },
});
