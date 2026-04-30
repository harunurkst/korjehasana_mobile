export const colors = {
  primary: '#0F766E',
  primaryDark: '#115E59',
  primaryLight: '#5EEAD4',

  success: '#16A34A',
  successLight: '#DCFCE7',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
  danger: '#DC2626',
  dangerLight: '#FEE2E2',
  info: '#2563EB',
  infoLight: '#DBEAFE',

  bg: '#FFFFFF',
  surface: '#F9FAFB',
  surfaceAlt: '#F3F4F6',
  border: '#E5E7EB',
  borderStrong: '#D1D5DB',

  text: '#111827',
  textMuted: '#6B7280',
  textSubtle: '#9CA3AF',
  textOnPrimary: '#FFFFFF',

  overlay: 'rgba(0,0,0,0.5)',
} as const;

export type ColorToken = keyof typeof colors;
