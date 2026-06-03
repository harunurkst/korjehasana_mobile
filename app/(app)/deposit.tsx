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
  offline: boolean;
}

export default function DepositScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const qc = useQueryClient();
  const params = useLocalSearchParams<{ memberId?: string }>();

  const [member, setMember] = useState<Member | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [amount, setAmount] = useState(0);
  const [date, setDate] = useState(todayIso());
  const [success, setSuccess] = useState<SuccessState | null>(null);

  // Pre-load member if passed via route param
  useEffect(() => {
    if (!params.memberId || member) return;
    const id = Number(params.memberId);
    if (Number.isNaN(id)) return;
    membersApi.getMember(id).then(setMember).catch(() => {});
  }, [params.memberId, member]);

  // Auto-open picker when nothing's selected (and not in success state)
  useEffect(() => {
    if (!member && !params.memberId && !success) {
      setPickerOpen(true);
    }
  }, [member, params.memberId, success]);

  const { submit, isPending } = useOfflineMutation();

  // Back from the success view returns to the form with the same member still
  // selected — fresh amount/date so the user can do another transaction.
  const resetToForm = useCallback(() => {
    setSuccess(null);
    setAmount(0);
    setDate(todayIso());
  }, []);
  useInterceptBack(!!success, resetToForm);

  const handleSubmit = async () => {
    if (!member) return;
    try {
      const result = await submit({
        kind: 'deposit',
        memberId: member.id,
        memberName: member.name,
        payload: { member: member.id, amount, date },
      });
      qc.invalidateQueries({ queryKey: ['branch-summary'] });
      qc.invalidateQueries({ queryKey: ['member', member.id] });
      qc.invalidateQueries({ queryKey: ['members'] });
      setSuccess({ amount, member, offline: result.offline });
    } catch (err) {
      Alert.alert(t('common.error'), extractApiError(err, t('errors.generic')));
    }
  };

  // === Success state ===
  if (success) {
    const newBalance = success.member.savings_balance + success.amount;
    const hasActiveLoan = !!success.member.active_loan;
    return (
      <TransactionSuccess
        type="deposit"
        member={success.member}
        amount={success.amount}
        offline={success.offline}
        context={{ newSavingsBalance: newBalance }}
        nextAction={
          hasActiveLoan
            ? {
                label: 'এখন কর্জ ফেরত নিন',
                hint: `বাকি ${fmt.currency(success.member.active_loan!.total_due)}`,
                onPress: () =>
                  router.replace({
                    pathname: '/(app)/installment',
                    params: { memberId: String(success.member.id) },
                  }),
              }
            : {
                label: 'এই সদস্যের উত্তোলন',
                hint: `স্থিতি ${fmt.currency(newBalance)}`,
                onPress: () =>
                  router.replace({
                    pathname: '/(app)/withdraw',
                    params: { memberId: String(success.member.id) },
                  }),
              }
        }
        anotherLabel="অন্য সদস্যের জন্য জমা"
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

  const canSubmit = !!member && amount > 0;

  return (
    <SafeAreaView edges={['bottom']} style={styles.container}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.body}>
          <TxnModeToggle
            mode="deposit"
            onSwitch={(next) => {
              if (next === 'withdraw') {
                router.replace({
                  pathname: '/(app)/withdraw',
                  params: member ? { memberId: String(member.id) } : {},
                });
              } else if (next === 'installment') {
                // Only carry over the member if they actually have an active
                // loan; otherwise let the installment picker auto-open and
                // show only loan-holders.
                const carry = member?.active_loan ? { memberId: String(member.id) } : {};
                router.replace({ pathname: '/(app)/installment', params: carry });
              }
            }}
          />

          {member ? (
            <MemberCard member={member} context="deposit" onEdit={() => setPickerOpen(true)} />
          ) : (
            <Pressable style={styles.placeholder} onPress={() => setPickerOpen(true)}>
              <Text variant="bodyMedium" color="primary">
                👤  {t('members.selectMember')}  →
              </Text>
            </Pressable>
          )}

          <View style={styles.amountWrap}>
            <AmountInput value={amount} onChange={setAmount} label={t('deposit.amountLabel')} />
          </View>

          <View style={styles.dateWrap}>
            <DateField value={date} onChange={setDate} />
          </View>
        </View>

        <View style={styles.footer}>
          <Button
            title={t('deposit.cta')}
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
        context="deposit"
        onClose={() => setPickerOpen(false)}
        onSelect={(m) => setMember(m)}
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
  amountWrap: { flex: 1, justifyContent: 'flex-start' },
  dateWrap: {},
  footer: { padding: spacing.base, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
});
