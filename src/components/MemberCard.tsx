import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '@/theme';
import { Text } from './Text';
import { fmt } from '@/utils/fmt';
import type { Member } from '@/types/api';
import type { TxnContext } from './MemberRow';

interface MemberCardProps {
  member: Member;
  context: TxnContext;
  onEdit?: () => void;
}

export function MemberCard({ member, context, onEdit }: MemberCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text variant="bodyMedium" style={styles.name}>
          ✓ {member.name} • {member.team.name} • {fmt.int(member.serial_number)}
        </Text>
        {onEdit ? (
          <Pressable onPress={onEdit} hitSlop={12}>
            <Text color="primary" variant="bodyMedium">✎</Text>
          </Pressable>
        ) : null}
      </View>
      {member.guardian_name ? (
        <Text variant="small" color="textMuted">
          পিতা: {member.guardian_name}
        </Text>
      ) : null}
      <View style={styles.detailRow}>
        {context === 'deposit' && (
          <Text variant="small" color="textMuted">
            সঞ্চয় স্থিতি  <Text variant="bodyMedium">{fmt.currency(member.savings_balance)}</Text>
          </Text>
        )}
        {context === 'installment' && member.active_loan && (
          <View style={{ gap: 2 }}>
            <Text variant="small" color="textMuted">
              কর্জ {fmt.currency(member.active_loan.amount)} • বাকি{' '}
              <Text variant="bodyMedium">{fmt.currency(member.active_loan.total_due)}</Text>
            </Text>
            <Text variant="small" color="textMuted">
              {fmt.int(member.active_loan.installment_paid)} /{' '}
              {fmt.int(member.active_loan.total_installment)} কিস্তি • মাসিক{' '}
              {fmt.currency(member.active_loan.monthly_installment)}
            </Text>
          </View>
        )}
        {context === 'loan-disbursement' && (
          <Text variant="small" color="textMuted">
            সঞ্চয় স্থিতি  <Text variant="bodyMedium">{fmt.currency(member.savings_balance)}</Text>
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { flex: 1 },
  detailRow: { marginTop: spacing.xs },
});
