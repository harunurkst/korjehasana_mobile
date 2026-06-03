import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  PressableProps,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { Text } from './Text';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';
type Size = 'md' | 'lg' | 'xl';

export interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  title: string;
  subtitle?: string;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
}

export function Button({
  title,
  subtitle,
  variant = 'primary',
  size = 'lg',
  loading,
  fullWidth = true,
  disabled,
  style,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const palette = paletteFor(variant, isDisabled ?? false);

  return (
    <Pressable
      {...rest}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        sizeStyles[size],
        { backgroundColor: palette.bg, borderColor: palette.border },
        fullWidth && styles.fullWidth,
        pressed && !isDisabled && { opacity: 0.85 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.text} />
      ) : subtitle ? (
        <View style={styles.row}>
          <Text style={[typography[size === 'xl' ? 'h3' : 'bodyMedium'], { color: palette.text }]}>
            {title}
          </Text>
          <Text style={[typography.bodyMedium, { color: palette.text }]}>{subtitle}</Text>
        </View>
      ) : (
        <Text
          style={[
            typography[size === 'xl' ? 'h3' : 'bodyMedium'],
            { color: palette.text, textAlign: 'center' },
          ]}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
}

function paletteFor(variant: Variant, disabled: boolean) {
  if (disabled) {
    return { bg: colors.surfaceAlt, border: colors.border, text: colors.textSubtle };
  }
  switch (variant) {
    case 'primary':
      return { bg: colors.primary, border: colors.primary, text: colors.textOnPrimary };
    case 'secondary':
      return { bg: colors.bg, border: colors.primary, text: colors.primary };
    case 'danger':
      return { bg: colors.danger, border: colors.danger, text: colors.textOnPrimary };
    case 'ghost':
      return { bg: 'transparent', border: 'transparent', text: colors.primary };
  }
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: { alignSelf: 'stretch' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: spacing.md,
  },
});

const sizeStyles = StyleSheet.create({
  md: { paddingVertical: spacing.md, minHeight: 44 },
  lg: { paddingVertical: spacing.base, minHeight: 52 },
  xl: { paddingVertical: spacing.lg, minHeight: 60 },
});
