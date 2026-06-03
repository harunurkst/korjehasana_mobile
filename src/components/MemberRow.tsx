import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '@/theme';
import { Text } from './Text';
import { fmt } from '@/utils/fmt';
import type { Member } from '@/types/api';

export type TxnContext = 'deposit' | 'withdraw' | 'installment' | 'loan-disbursement';

interface MemberRowProps {
  member: Member;
  context: TxnContext;
  onPress?: () => void;
}

export function MemberRow({ member, context, onPress }: MemberRowProps) {
  const status = rowStatus(member, context);

  return (
    <Pressable
      onPress={status.disabled ? undefined : onPress}
      style={({ pressed }) => [
        styles.row,
        pressed && !status.disabled && styles.pressed,
        status.disabled && styles.disabled,
      ]}
    >
      <View style={styles.serial}>
        <Text variant="bodyMedium" color={status.disabled ? 'textSubtle' : 'primary'}>
          {fmt.int(member.serial_number)}
        </Text>
      </View>
      <View style={styles.body}>
        <Text variant="bodyMedium" color={status.disabled ? 'textMuted' : 'text'}>
          {member.name}
        </Text>
        {member.guardian_name ? (
          <Text variant="caption" color="textMuted">
            পিতা: {member.guardian_name}
          </Text>
        ) : null}
      </View>
      <View style={styles.right}>
        {status.badge ? (
          <View style={[styles.badge, { backgroundColor: status.badgeBg }]}>
            <Text variant="caption" style={{ color: status.badgeFg }}>
              {status.badge}
            </Text>
          </View>
        ) : null}
        {status.line1 ? (
          <Text variant="bodyMedium" color={status.disabled ? 'textMuted' : 'text'}>
            {status.line1}
          </Text>
        ) : null}
        {status.line2 ? (
          <Text variant="caption" color="textMuted">
            {status.line2}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

interface RowStatus {
  disabled: boolean;
  badge?: string;
  badgeBg?: string;
  badgeFg?: string;
  line1?: string;
  line2?: string;
}

function rowStatus(member: Member, context: TxnContext): RowStatus {
  if (context === 'deposit') {
    return { disabled: false, line1: fmt.currency(member.savings_balance) };
  }
  if (context === 'withdraw') {
    if (member.savings_balance <= 0) {
      return {
        disabled: true,
        badge: 'স্থিতি নেই',
        badgeBg: colors.surfaceAlt,
        badgeFg: colors.textMuted,
      };
    }
    return { disabled: false, line1: fmt.currency(member.savings_balance), line2: 'সঞ্চয় স্থিতি' };
  }
  if (context === 'installment') {
    if (!member.active_loan) {
      return {
        disabled: true,
        badge: 'কর্জ নেই',
        badgeBg: colors.surfaceAlt,
        badgeFg: colors.textMuted,
      };
    }
    return {
      disabled: false,
      line1: `বাকি ${fmt.currency(member.active_loan.total_due)}`,
      line2: `${fmt.int(member.active_loan.installment_paid)} / ${fmt.int(member.active_loan.total_installment)} কিস্তি`,
    };
  }
  // loan-disbursement
  if (member.active_loan) {
    return {
      disabled: true,
      badge: 'চলমান কর্জ',
      badgeBg: colors.dangerLight,
      badgeFg: colors.danger,
    };
  }
  return { disabled: false, line1: fmt.currency(member.savings_balance), line2: 'সঞ্চয়' };
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: spacing.md,
  },
  pressed: { backgroundColor: colors.surface },
  disabled: { opacity: 0.5 },
  serial: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1 },
  right: { alignItems: 'flex-end' },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
    marginBottom: 2,
  },
});
