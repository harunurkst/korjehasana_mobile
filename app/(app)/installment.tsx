import React, { useCallback, useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useOfflineMutation } from '@/sync/useOfflineMutation';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { AmountInput } from '@/components/AmountInput';
import { DateField } from '@/components/DateField';
import { MemberCard } from '@/components/MemberCard';
import { MemberPicker } from '@/components/MemberPicker';
import { TransactionSuccess } from '@/components/TransactionSuccess';
import { TxnModeToggle } from '@/components/TxnModeToggle';
import { useInterceptBack } from '@/hooks/useInterceptBack';
import { membersApi } from '@/api';
import { todayIso } from '@/utils/dateFormat';
import { fmt } from '@/utils/fmt';
import { colors, radius, spacing } from '@/theme';
import { extractApiError } from '@/utils/apiError';
import type { Member } from '@/types/api';

interface SuccessState {
  amount: number;
  member: Member;
  remainingDue: number;
  fullySettled: boolean;
  offline: boolean;
}

export default function InstallmentScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const qc = useQueryClient();
  const params = useLocalSearchParams<{ memberId?: string }>();

  const [member, setMember] = useState<Member | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [amount, setAmount] = useState(0);
  const [date, setDate] = useState(todayIso());
  const [success, setSuccess] = useState<SuccessState | null>(null);

  useEffect(() => {
    if (!params.memberId || member) return;
    const id = Number(params.memberId);
    if (Number.isNaN(id)) return;
    membersApi.getMember(id).then(setMember).catch(() => {});
  }, [params.memberId, member]);

  useEffect(() => {
    if (!member && !params.memberId && !success) setPickerOpen(true);
  }, [member, params.memberId, success]);

  const { submit, isPending } = useOfflineMutation();

  const resetToForm = useCallback(() => {
    setSuccess(null);
    setAmount(0);
    setDate(todayIso());
  }, []);
  useInterceptBack(!!success, resetToForm);

  const handleSubmit = async () => {
    if (!member?.active_loan) return;
    try {
      const result = await submit({
        kind: 'installment',
        memberId: member.id,
        memberName: member.name,
        payload: { loan: member.active_loan.id, amount, date },
      });
      qc.invalidateQueries({ queryKey: ['branch-summary'] });
      qc.invalidateQueries({ queryKey: ['member', member.id] });
      qc.invalidateQueries({ queryKey: ['members'] });
      qc.invalidateQueries({ queryKey: ['loans'] });
      const remaining = Math.max(0, member.active_loan.total_due - amount);
      setSuccess({
        amount,
        member,
        remainingDue: remaining,
        fullySettled: remaining === 0,
        offline: result.offline,
      });
    } catch (err) {
      Alert.alert(t('common.error'), extractApiError(err, t('errors.generic')));
    }
  };

  // === Success state ===
  if (success) {
    return (
      <TransactionSuccess
        type="installment"
        member={success.member}
        amount={success.amount}
        offline={success.offline}
        context={{
          remainingLoan: success.remainingDue,
          loanFullySettled: success.fullySettled,
        }}
        nextAction={{
          label: 'এখন সঞ্চয় জমা করুন',
          hint: `সঞ্চয় স্থিতি ${fmt.currency(success.member.savings_balance)}`,
          onPress: () =>
            router.replace({
              pathname: '/(app)/deposit',
              params: { memberId: String(success.member.id) },
            }),
        }}
        anotherLabel="অন্য সদস্যের কর্জ ফেরত"
        onAnother={() => {
          setSuccess(null);
          setMember(null);
          setAmount(0);
          setDate(todayIso());
          setPickerOpen(true);
        }}
        onDone={() => router.dismissTo('/(app)/(tabs)')}
      />
    );
  }

  const max = member?.active_loan?.total_due ?? undefined;
  const overLimit = !!max && amount > max;
  const canSubmit = !!member?.active_loan && amount > 0 && !overLimit;

  return (
    <SafeAreaView edges={['bottom']} style={styles.container}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.body}>
          <TxnModeToggle
            mode="installment"
            onSwitch={(next) => {
              if (next === 'deposit') {
                router.replace({
                  pathname: '/(app)/deposit',
                  params: member ? { memberId: String(member.id) } : {},
                });
              } else if (next === 'withdraw') {
                router.replace({
                  pathname: '/(app)/withdraw',
                  params: member ? { memberId: String(member.id) } : {},
                });
              }
            }}
          />

          {member ? (
            <MemberCard member={member} context="installment" onEdit={() => setPickerOpen(true)} />
          ) : (
            <Pressable style={styles.placeholder} onPress={() => setPickerOpen(true)}>
              <Text variant="bodyMedium" color="primary">
                👤  {t('members.selectMember')}  →
              </Text>
            </Pressable>
          )}

          <View style={styles.amountWrap}>
            <AmountInput value={amount} onChange={setAmount} label={t('installment.amountLabel')} max={max} />
          </View>

          {overLimit ? (
            <Text variant="caption" color="danger" style={{ paddingHorizontal: spacing.base }}>
              {t('installment.amountTooLarge')} — সর্বাধিক {fmt.currency(max ?? 0)}
            </Text>
          ) : null}

          <View style={styles.dateWrap}>
            <DateField value={date} onChange={setDate} />
          </View>
        </View>

        <View style={styles.footer}>
          <Button
            title={t('installment.cta')}
            subtitle={fmt.currency(amount)}
            size="xl"
            disabled={!canSubmit}
            loading={isPending}
            onPress={handleSubmit}
          />
        </View>
      </KeyboardAvoidingView>

      <MemberPicker
        visible={pickerOpen}
        context="installment"
        onClose={() => setPickerOpen(false)}
        onSelect={(m) => {
          setMember(m);
          setAmount(0);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1, padding: spacing.base, gap: spacing.md },
  placeholder: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.base,
  },
  amountWrap: { flex: 1 },
  dateWrap: {},
  footer: { padding: spacing.base, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
});
