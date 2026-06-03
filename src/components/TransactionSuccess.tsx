import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Text } from './Text';
import { Button } from './Button';
import { fmt } from '@/utils/fmt';
import { colors, radius, spacing } from '@/theme';
import type { Member } from '@/types/api';

export type TxnSuccessType = 'deposit' | 'withdraw' | 'installment' | 'loan-disbursement';

export interface TransactionSuccessProps {
  type: TxnSuccessType;
  member: Member;
  amount: number;
  context: {
    newSavingsBalance?: number;
    remainingLoan?: number;
    loanFullySettled?: boolean;
    newLoanInstallments?: number;
    newLoanMonthly?: number;
    withdrawnFromBalance?: number;
  };
  nextAction?: { label: string; hint?: string; onPress: () => void };
  onAnother: () => void;
  anotherLabel: string;
  onDone: () => void;
  /** When true, the transaction was queued offline and will sync later. */
  offline?: boolean;
}

const TITLES: Record<TxnSuccessType, string> = {
  deposit: 'জমা সফল হয়েছে',
  withdraw: 'উত্তোলন সফল হয়েছে',
  installment: 'কিস্তি জমা সফল',
  'loan-disbursement': 'কর্জ প্রদান সফল',
};

export function TransactionSuccess({
  type,
  member,
  amount,
  context,
  nextAction,
  onAnother,
  anotherLabel,
  onDone,
  offline,
}: TransactionSuccessProps) {
  const { t } = useTranslation();
  return (
    <SafeAreaView edges={['bottom']} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.checkCircle}>
          <Text style={styles.check}>✓</Text>
        </View>

        <Text variant="h1" center>{TITLES[type]}</Text>

        {offline ? (
          <View style={styles.offlineBanner}>
            <Text variant="caption" color="warning" center>
              📵 অফলাইনে সংরক্ষিত — ইন্টারনেট এলে সিঙ্ক হবে
            </Text>
          </View>
        ) : null}

        <Text variant="amount" color="primary" center style={styles.amount}>
          {fmt.currency(amount)}
        </Text>

        <View style={styles.memberCard}>
          <Text variant="bodyMedium" center>{member.name}</Text>
          <Text variant="caption" color="textMuted" center>
            {member.team.name} • সিরিয়াল {fmt.int(member.serial_number)}
          </Text>

          {type === 'deposit' && context.newSavingsBalance != null ? (
            <View style={styles.divider}>
              <Text variant="caption" color="textMuted">নতুন স্থিতি</Text>
              <Text variant="bodyMedium" color="success">
                {fmt.currency(context.newSavingsBalance)}
              </Text>
            </View>
          ) : null}

          {type === 'withdraw' && context.newSavingsBalance != null ? (
            <View style={styles.divider}>
              <Text variant="caption" color="textMuted">অবশিষ্ট স্থিতি</Text>
              <Text variant="bodyMedium" color="warning">
                {fmt.currency(context.newSavingsBalance)}
              </Text>
            </View>
          ) : null}

          {type === 'installment' && context.loanFullySettled ? (
            <View style={styles.divider}>
              <Text variant="bodyMedium" color="success" center>
                🎉 কর্জ সম্পূর্ণ পরিশোধ
              </Text>
            </View>
          ) : null}

          {type === 'installment' && !context.loanFullySettled && context.remainingLoan != null ? (
            <View style={styles.divider}>
              <Text variant="caption" color="textMuted">কর্জের বাকি</Text>
              <Text variant="bodyMedium" color="warning">
                {fmt.currency(context.remainingLoan)}
              </Text>
            </View>
          ) : null}

          {type === 'loan-disbursement' && context.newLoanInstallments != null ? (
            <View style={styles.divider}>
              <Text variant="caption" color="textMuted">
                {fmt.int(context.newLoanInstallments)} কিস্তি • মাসিক{' '}
                {context.newLoanMonthly != null ? fmt.currency(context.newLoanMonthly) : ''}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.actions}>
          {nextAction ? (
            <Button
              title={nextAction.label}
              subtitle={nextAction.hint}
              size="xl"
              onPress={nextAction.onPress}
            />
          ) : null}

          <Button
            title={anotherLabel}
            variant="secondary"
            size="lg"
            onPress={onAnother}
          />

          <Button
            title="ড্যাশবোর্ডে ফিরে যান"
            variant="ghost"
            size="md"
            onPress={onDone}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, alignItems: 'stretch', gap: spacing.base },
  checkCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.successLight,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  check: { fontSize: 56, color: colors.success, lineHeight: 64 },
  amount: { marginVertical: spacing.sm },
  memberCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.base,
    paddingHorizontal: spacing.base,
    gap: spacing.xs,
  },
  divider: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actions: { gap: spacing.md, marginTop: spacing.lg },
  offlineBanner: {
    backgroundColor: colors.warningLight,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.base,
  },
});
