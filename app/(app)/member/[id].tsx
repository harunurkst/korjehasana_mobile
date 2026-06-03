import React from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, Stack, useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { membersApi } from '@/api';
import { colors, radius, spacing } from '@/theme';
import { fmt } from '@/utils/fmt';
import { extractApiError } from '@/utils/apiError';

export default function MemberDetailScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const { id } = useLocalSearchParams<{ id: string }>();
  const memberId = Number(id);

  const memberQuery = useQuery({
    queryKey: ['member', memberId],
    queryFn: () => membersApi.getMember(memberId),
    enabled: !Number.isNaN(memberId),
  });

  const deleteMutation = useMutation({
    mutationFn: () => membersApi.deleteMember(memberId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['members'] });
      qc.invalidateQueries({ queryKey: ['teams'] });
      router.back();
    },
    onError: (err) => Alert.alert('ত্রুটি', extractApiError(err, 'মুছে ফেলা যায়নি')),
  });

  const confirmDelete = () => {
    if (!memberQuery.data) return;
    Alert.alert(
      'সদস্য মুছবেন?',
      `${memberQuery.data.name}-কে মুছে ফেলবেন? এটি ফেরানো যাবে না।`,
      [
        { text: 'বাতিল', style: 'cancel' },
        { text: 'মুছুন', style: 'destructive', onPress: () => deleteMutation.mutate() },
      ],
    );
  };

  if (memberQuery.isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const m = memberQuery.data;
  if (!m) return null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <Stack.Screen options={{ title: m.name }} />

      <View style={styles.card}>
        <Text variant="h2">{m.name}</Text>
        {m.guardian_name ? (
          <Text variant="small" color="textMuted">পিতা: {m.guardian_name}</Text>
        ) : null}
        <Text variant="caption" color="textMuted">
          {m.team.name} • সিরিয়াল {fmt.int(m.serial_number)}
        </Text>
        {m.mobile ? (
          <Text variant="small" color="textMuted">মোবাইল: {fmt.digits(m.mobile)}</Text>
        ) : null}
      </View>

      <View style={styles.card}>
        <Text variant="h3">সঞ্চয়</Text>
        <Text variant="display" color="primary">{fmt.currency(m.savings_balance)}</Text>
      </View>

      {m.active_loan ? (
        <View style={styles.card}>
          <Text variant="h3">চলমান কর্জ</Text>
          <Text variant="small" color="textMuted">কর্জের পরিমাণ</Text>
          <Text variant="bodyMedium">{fmt.currency(m.active_loan.amount)}</Text>
          <Text variant="small" color="textMuted">বাকি</Text>
          <Text variant="bodyMedium" color="warning">
            {fmt.currency(m.active_loan.total_due)}
          </Text>
          <Text variant="small" color="textMuted" style={{ marginTop: spacing.sm }}>
            কিস্তি অগ্রগতি
          </Text>
          <Text variant="bodyMedium">
            {fmt.int(m.active_loan.installment_paid)} / {fmt.int(m.active_loan.total_installment)}
          </Text>
        </View>
      ) : null}

      <View style={styles.actions}>
        <Button title="সঞ্চয় জমা" onPress={() => router.push({ pathname: '/(app)/deposit', params: { memberId: String(m.id) } })} />
        {m.active_loan ? (
          <Button
            title="কর্জ ফেরত"
            variant="secondary"
            onPress={() => router.push({ pathname: '/(app)/installment', params: { memberId: String(m.id) } })}
          />
        ) : (
          <Button
            title="কর্জ প্রদান"
            variant="secondary"
            onPress={() => router.push({ pathname: '/(app)/loan-disbursement', params: { memberId: String(m.id) } })}
          />
        )}
        {!m.active_loan && (m.savings_balance ?? 0) <= 0 ? (
          <Button
            title="সদস্য মুছুন"
            variant="danger"
            loading={deleteMutation.isPending}
            onPress={confirmDelete}
          />
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.base, gap: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.xs,
  },
  actions: { gap: spacing.md, marginTop: spacing.md },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
