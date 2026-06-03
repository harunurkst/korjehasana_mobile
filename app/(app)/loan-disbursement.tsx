import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { AmountInput } from '@/components/AmountInput';
import { DateField } from '@/components/DateField';
import { MemberCard } from '@/components/MemberCard';
import { MemberPicker } from '@/components/MemberPicker';
import { membersApi } from '@/api';
import { todayIso } from '@/utils/dateFormat';
import { fmt } from '@/utils/fmt';
import { colors, radius, spacing } from '@/theme';
import type { Member } from '@/types/api';

export default function LoanDisbursementScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{
    memberId?: string;
    amount?: string;
    totalInstallment?: string;
    requestId?: string;
  }>();

  const [member, setMember] = useState<Member | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [amount, setAmount] = useState(() => Number(params.amount) || 0);
  const [installments, setInstallments] = useState(() => Number(params.totalInstallment) || 24);
  const [date, setDate] = useState(todayIso());

  useEffect(() => {
    if (!params.memberId || member) return;
    const id = Number(params.memberId);
    if (Number.isNaN(id)) return;
    membersApi
      .getMember(id)
      .then(setMember)
      .catch(() => {});
  }, [params.memberId, member]);

  useEffect(() => {
    if (!member && !params.memberId) setPickerOpen(true);
  }, [member, params.memberId]);

  const monthly = installments > 0 ? Math.round(amount / installments) : 0;
  const canReview = !!member && !member.active_loan && amount > 0 && installments > 0;

  const goReview = () => {
    if (!canReview) return;
    router.push({
      pathname: '/(app)/loan-confirm',
      params: {
        memberId: String(member!.id),
        amount: String(amount),
        totalInstallment: String(installments),
        date,
        ...(params.requestId ? { requestId: String(params.requestId) } : {}),
      },
    });
  };

  return (
    <SafeAreaView edges={['bottom']} style={styles.container}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {member ? (
            <MemberCard member={member} context="loan-disbursement" onEdit={() => setPickerOpen(true)} />
          ) : (
            <Pressable style={styles.placeholder} onPress={() => setPickerOpen(true)}>
              <Text variant="bodyMedium" color="primary">
                👤  {t('members.selectMember')}  →
              </Text>
            </Pressable>
          )}

          <View style={styles.amountSection}>
            <AmountInput value={amount} onChange={setAmount} label={t('loanDisbursement.amountLabel')} />
          </View>

          <View style={styles.field}>
            <Text variant="caption" color="textMuted">{t('loanDisbursement.totalKisti')}</Text>
            <View style={styles.stepper}>
              <Pressable
                style={styles.stepperBtn}
                onPress={() => setInstallments((n) => Math.max(1, n - 1))}
              >
                <Text variant="h2">−</Text>
              </Pressable>
              <Text variant="h2" style={styles.stepperValue}>{fmt.int(installments)}</Text>
              <Pressable
                style={styles.stepperBtn}
                onPress={() => setInstallments((n) => Math.min(120, n + 1))}
              >
                <Text variant="h2">+</Text>
              </Pressable>
            </View>
          </View>

          <DateField value={date} onChange={setDate} />

          <View style={styles.summary}>
            <Text variant="caption" color="textMuted">{t('loanDisbursement.monthlyComputed')}</Text>
            <Text variant="h2" color="primary">{fmt.currency(monthly)}</Text>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Button
            title={t('loanDisbursement.reviewCta')}
            subtitle={fmt.currency(amount)}
            size="xl"
            disabled={!canReview}
            onPress={goReview}
          />
        </View>
      </KeyboardAvoidingView>

      <MemberPicker
        visible={pickerOpen}
        context="loan-disbursement"
        onClose={() => setPickerOpen(false)}
        onSelect={(m) => setMember(m)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.base, gap: spacing.md },
  placeholder: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.base,
  },
  amountSection: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingBottom: spacing.sm },
  field: { gap: spacing.sm },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  stepperBtn: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  stepperValue: { flex: 1, textAlign: 'center' },
  summary: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: spacing.base,
    alignItems: 'center',
    gap: 4,
  },
  footer: { padding: spacing.base, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
});
