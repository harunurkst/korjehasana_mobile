import React, { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useOfflineMutation } from '@/sync/useOfflineMutation';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { TransactionSuccess } from '@/components/TransactionSuccess';
import { membersApi, loanRequestsApi } from '@/api';
import { fmt } from '@/utils/fmt';
import { formatBengaliDate } from '@/utils/dateFormat';
import { colors, radius, spacing } from '@/theme';
import { extractApiError } from '@/utils/apiError';

export default function LoanConfirmScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const qc = useQueryClient();
  const params = useLocalSearchParams<{
    memberId: string;
    amount: string;
    totalInstallment: string;
    date: string;
    requestId?: string;
  }>();

  const memberId = Number(params.memberId);
  const amount = Number(params.amount);
  const totalInstallment = Number(params.totalInstallment);

  const [success, setSuccess] = useState<{ offline: boolean } | null>(null);

  const memberQuery = useQuery({
    queryKey: ['member', memberId],
    queryFn: () => membersApi.getMember(memberId),
    enabled: !Number.isNaN(memberId),
  });

  const { submit, isPending } = useOfflineMutation();

  const handleSubmit = async () => {
    if (!memberQuery.data) return;
    try {
      const result = await submit({
        kind: 'loan-disbursement',
        memberId,
        memberName: memberQuery.data.name,
        payload: {
          member: memberId,
          amount,
          total_installment: totalInstallment,
          date: params.date,
        },
      });
      qc.invalidateQueries({ queryKey: ['branch-summary'] });
      qc.invalidateQueries({ queryKey: ['member', memberId] });
      qc.invalidateQueries({ queryKey: ['members'] });
      qc.invalidateQueries({ queryKey: ['loans'] });
      if (params.requestId && !result.offline) {
        const reqId = Number(params.requestId);
        if (!Number.isNaN(reqId)) {
          try {
            await loanRequestsApi.markLoanRequestDisbursed(reqId);
          } catch {
            // best-effort: queue cleanup is non-critical to disbursement
          }
          qc.invalidateQueries({ queryKey: ['loan-requests'] });
        }
      }
      setSuccess({ offline: result.offline });
    } catch (err) {
      Alert.alert(t('common.error'), extractApiError(err, t('errors.generic')));
    }
  };

  const member = memberQuery.data;
  const monthly = Math.round(amount / Math.max(1, totalInstallment));

  // === Success state ===
  if (success && member) {
    return (
      <TransactionSuccess
        type="loan-disbursement"
        member={member}
        amount={amount}
        offline={success.offline}
        context={{
          newLoanInstallments: totalInstallment,
          newLoanMonthly: monthly,
        }}
        anotherLabel="অন্য সদস্যকে কর্জ প্রদান"
        onAnother={() => router.replace('/(app)/loan-disbursement')}
        onDone={() => router.dismissTo('/(app)/(tabs)')}
      />
    );
  }

  return (
    <SafeAreaView edges={['bottom']} style={styles.container}>
      <View style={styles.body}>
        <Text variant="h1" center>{t('loanDisbursement.confirmTitle')}</Text>

        <View style={styles.card}>
          <Row label="সদস্য" value={member?.name ?? '—'} />
          {member?.guardian_name ? <Row label="পিতা" value={member.guardian_name} /> : null}
          <Row label={t('members.team')} value={member?.team.name ?? '—'} />
          <Row label={t('members.serial')} value={fmt.int(member?.serial_number ?? 0)} />
          <Row label="তারিখ" value={formatBengaliDate(params.date)} />
        </View>

        <View style={styles.amountCard}>
          <Text variant="caption" color="textMuted">{t('loanDisbursement.amountLabel')}</Text>
          <Text variant="amount" color="primary">{fmt.currency(amount)}</Text>
          <Text variant="small" color="textMuted">
            {fmt.int(totalInstallment)} মাসিক কিস্তিতে
          </Text>
          <Text variant="small" color="textMuted">
            মাসিক কিস্তি ≈ {fmt.currency(monthly)}
          </Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Button
          title={t('common.cancel')}
          variant="secondary"
          size="lg"
          onPress={() => router.back()}
          fullWidth={false}
          style={{ flex: 1 }}
        />
        <View style={{ width: spacing.md }} />
        <Button
          title={t('loanDisbursement.confirmCta')}
          variant="primary"
          size="lg"
          loading={isPending}
          onPress={handleSubmit}
          fullWidth={false}
          style={{ flex: 1 }}
        />
      </View>
    </SafeAreaView>
  );
}

function Row({ label, value }: { label: string; value: string | number }) {
  return (
    <View style={styles.row}>
      <Text variant="body" color="textMuted">{label}</Text>
      <Text variant="bodyMedium">{String(value)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1, padding: spacing.lg, gap: spacing.lg, justifyContent: 'center' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.base,
  },
  amountCard: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    padding: spacing.lg,
    alignItems: 'center',
    gap: 4,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  footer: {
    flexDirection: 'row',
    padding: spacing.base,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
