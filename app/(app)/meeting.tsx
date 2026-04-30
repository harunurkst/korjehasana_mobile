import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { MemberMeetingRow } from '@/components/MemberMeetingRow';
import { membersApi, transactionsApi } from '@/api';
import { listTeams } from '@/api/endpoints/members';
import { todayIso } from '@/utils/dateFormat';
import { fmt } from '@/utils/fmt';
import { colors, radius, spacing } from '@/theme';
import type { Member } from '@/types/api';

type Mode = 'deposit' | 'installment';

interface Entry {
  amount: string;       // raw input
  absent: boolean;
}

export default function MeetingScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const qc = useQueryClient();
  const params = useLocalSearchParams<{ teamId: string; mode?: Mode }>();
  const teamId = Number(params.teamId);

  const [mode, setMode] = useState<Mode>(params.mode === 'installment' ? 'installment' : 'deposit');
  const [entries, setEntries] = useState<Record<number, Entry>>({});
  const inputRefs = useRef<Record<number, TextInput | null>>({});

  const teamQuery = useQuery({
    queryKey: ['teams'],
    queryFn: listTeams,
    select: (teams) => teams.find((t) => t.id === teamId),
  });

  const membersQuery = useQuery({
    queryKey: ['members', teamId, mode === 'installment' ? 'with-loan' : 'all'],
    queryFn: () =>
      membersApi.listMembers({
        team: teamId,
        has_active_loan: mode === 'installment' ? true : undefined,
      }),
    enabled: !Number.isNaN(teamId),
  });

  // Reset entries when mode changes
  useEffect(() => {
    setEntries({});
  }, [mode]);

  const members = useMemo(
    () => (membersQuery.data ?? []).slice().sort((a, b) => a.serial_number - b.serial_number),
    [membersQuery.data],
  );

  const totals = useMemo(() => {
    let totalAmount = 0;
    let posted = 0;
    let absentCount = 0;
    for (const m of members) {
      const e = entries[m.id];
      if (!e) continue;
      if (e.absent) {
        absentCount++;
      } else if (e.amount) {
        const n = Number(e.amount);
        if (Number.isFinite(n) && n > 0) {
          totalAmount += n;
          posted++;
        }
      }
    }
    return { totalAmount, posted, absentCount };
  }, [members, entries]);

  const setEntry = (id: number, patch: Partial<Entry>) => {
    setEntries((prev) => ({ ...prev, [id]: { amount: '', absent: false, ...prev[id], ...patch } }));
  };

  const focusNextEmpty = (afterIdx: number) => {
    for (let i = afterIdx + 1; i < members.length; i++) {
      const m = members[i]!;
      const e = entries[m.id];
      if (!e?.amount && !e?.absent) {
        inputRefs.current[m.id]?.focus();
        return;
      }
    }
  };

  const mutation = useMutation({
    mutationFn: async () => {
      const date = todayIso();
      if (mode === 'deposit') {
        const items = members
          .filter((m) => {
            const e = entries[m.id];
            return e && !e.absent && Number(e.amount) > 0;
          })
          .map((m) => ({ member: m.id, amount: Number(entries[m.id]!.amount) }));
        return transactionsApi.postDepositBulk({ date, items });
      } else {
        const items = members
          .filter((m) => {
            const e = entries[m.id];
            return e && !e.absent && Number(e.amount) > 0 && m.active_loan;
          })
          .map((m) => ({ loan: m.active_loan!.id, amount: Number(entries[m.id]!.amount) }));
        return transactionsApi.postInstallmentBulk({ date, items });
      }
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['branch-summary'] });
      qc.invalidateQueries({ queryKey: ['members'] });
      const okCount = data.results.filter((r) => r.status === 'ok').length;
      const errCount = data.results.filter((r) => r.status === 'error').length;
      Alert.alert(
        'মিটিং সম্পন্ন',
        `${fmt.int(okCount)} টি লেনদেন জমা হয়েছে — মোট ${fmt.currency(totals.totalAmount)}${
          errCount > 0 ? `\n${fmt.int(errCount)} টি ব্যর্থ` : ''
        }`,
        [{ text: 'ঠিক আছে', onPress: () => router.dismissTo('/(app)/(tabs)') }],
      );
    },
    onError: (err: any) => {
      Alert.alert(t('common.error'), err?.response?.data?.detail ?? t('errors.generic'));
    },
  });

  const handleSubmit = () => {
    if (totals.posted === 0) {
      Alert.alert('কোনো এন্ট্রি নেই', 'অন্তত একজনের পরিমাণ দিন');
      return;
    }
    Alert.alert(
      'মিটিং সম্পন্ন করবেন?',
      `${fmt.int(totals.posted)} জনের জন্য মোট ${fmt.currency(totals.totalAmount)} জমা হবে।`,
      [
        { text: 'বাতিল', style: 'cancel' },
        { text: 'নিশ্চিত', onPress: () => mutation.mutate() },
      ],
    );
  };

  const title = teamQuery.data ? `${teamQuery.data.name} • মিটিং` : 'মিটিং';

  return (
    <SafeAreaView edges={['bottom']} style={styles.container}>
      <Stack.Screen options={{ title }} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.modeBar}>
          <ModeChip
            label="সঞ্চয় জমা"
            active={mode === 'deposit'}
            onPress={() => setMode('deposit')}
          />
          <ModeChip
            label="কর্জ ফেরত"
            active={mode === 'installment'}
            onPress={() => setMode('installment')}
          />
        </View>

        {membersQuery.isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : (
          <FlatList
            data={members}
            keyExtractor={(m) => String(m.id)}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item, index }) => {
              const e = entries[item.id] ?? { amount: '', absent: false };
              return (
                <MemberMeetingRow
                  member={item}
                  mode={mode}
                  value={e.amount}
                  absent={e.absent}
                  registerInput={(input) => {
                    inputRefs.current[item.id] = input;
                  }}
                  onChangeAmount={(raw) => setEntry(item.id, { amount: raw })}
                  onToggleAbsent={() => setEntry(item.id, { absent: !e.absent, amount: '' })}
                  onSubmitEditing={() => focusNextEmpty(index)}
                />
              );
            }}
            ListEmptyComponent={
              <View style={styles.center}>
                <Text color="textMuted">
                  {mode === 'installment'
                    ? 'এই দলে কোনো চলমান কর্জ নেই'
                    : 'এই দলে কোনো সদস্য নেই'}
                </Text>
              </View>
            }
            contentContainerStyle={members.length === 0 ? { flex: 1 } : { paddingBottom: spacing.base }}
          />
        )}

        <View style={styles.footer}>
          <View style={styles.footerStats}>
            <View style={styles.footerStat}>
              <Text variant="caption" color="textMuted">মোট</Text>
              <Text variant="h3" color="primary">{fmt.currency(totals.totalAmount)}</Text>
            </View>
            <View style={styles.footerStat}>
              <Text variant="caption" color="textMuted">এন্ট্রি</Text>
              <Text variant="h3">
                {fmt.int(totals.posted)} / {fmt.int(members.length)}
              </Text>
            </View>
            {totals.absentCount > 0 ? (
              <View style={styles.footerStat}>
                <Text variant="caption" color="textMuted">অনুপস্থিত</Text>
                <Text variant="h3" color="warning">{fmt.int(totals.absentCount)}</Text>
              </View>
            ) : null}
          </View>
          <Button
            title="মিটিং সম্পন্ন করুন"
            size="xl"
            disabled={totals.posted === 0}
            loading={mutation.isPending}
            onPress={handleSubmit}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function ModeChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.chip, active && styles.chipActive, pressed && styles.chipPressed]}
    >
      <Text variant="bodyMedium" color={active ? 'textOnPrimary' : 'text'}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  modeBar: {
    flexDirection: 'row',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    backgroundColor: colors.bg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  chip: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.base,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipPressed: { opacity: 0.7 },
  center: { padding: spacing.xxl, alignItems: 'center', justifyContent: 'center', flex: 1 },
  footer: {
    padding: spacing.base,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.bg,
    gap: spacing.md,
  },
  footerStats: { flexDirection: 'row', gap: spacing.lg },
  footerStat: { flex: 1 },
});
