import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { colors, radius, spacing } from '@/theme';

interface KpiCardProps {
  label: string;
  value: string;
  glyph?: string;
  tone?: 'primary' | 'success' | 'warning' | 'danger' | 'info';
}

const TONE_BG: Record<NonNullable<KpiCardProps['tone']>, string> = {
  primary: colors.primaryLight,
  success: colors.successLight,
  warning: colors.warningLight,
  danger: colors.dangerLight,
  info: colors.infoLight,
};
const TONE_FG: Record<NonNullable<KpiCardProps['tone']>, string> = {
  primary: colors.primaryDark,
  success: colors.success,
  warning: colors.warning,
  danger: colors.danger,
  info: colors.info,
};

export function KpiCard({ label, value, glyph, tone = 'primary' }: KpiCardProps) {
  return (
    <View style={styles.card}>
      {glyph ? (
        <View style={[styles.glyph, { backgroundColor: TONE_BG[tone] }]}>
          <Text style={{ fontSize: 20, color: TONE_FG[tone] }}>{glyph}</Text>
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text variant="caption" color="textMuted" numberOfLines={1}>
          {label}
        </Text>
        <Text variant="h3" numberOfLines={1}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.base,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  glyph: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
