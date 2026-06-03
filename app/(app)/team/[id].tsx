import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, StyleSheet, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { membersApi } from '@/api';
import { listTeams } from '@/api/endpoints/members';
import { MemberRow } from '@/components/MemberRow';
import { colors, radius, spacing } from '@/theme';
import { fmt } from '@/utils/fmt';
import { extractApiError } from '@/utils/apiError';

export default function TeamDetailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const qc = useQueryClient();
  const { id } = useLocalSearchParams<{ id: string }>();
  const teamId = Number(id);
  const [search, setSearch] = useState('');

  const deleteMutation = useMutation({
    mutationFn: () => membersApi.deleteTeam(teamId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['teams'] });
      qc.invalidateQueries({ queryKey: ['members'] });
      router.back();
    },
    onError: (err) => Alert.alert('ত্রুটি', extractApiError(err, 'মুছে ফেলা যায়নি')),
  });

  const confirmDelete = () => {
    Alert.alert(
      'দল মুছবেন?',
      `${teamQuery.data?.name ?? 'এই দল'} মুছে ফেলবেন? এটি ফেরানো যাবে না।`,
      [
        { text: 'বাতিল', style: 'cancel' },
        { text: 'মুছুন', style: 'destructive', onPress: () => deleteMutation.mutate() },
      ],
    );
  };

  const teamQuery = useQuery({
    queryKey: ['teams'],
    queryFn: listTeams,
    select: (teams) => teams.find((tt) => tt.id === teamId),
  });

  const membersQuery = useQuery({
    queryKey: ['members', teamId],
    queryFn: () => membersApi.listMembers({ team: teamId }),
    enabled: !Number.isNaN(teamId),
  });

  const filtered = useMemo(() => {
    const list = membersQuery.data ?? [];
    if (!search.trim()) return list;
    const q = search.trim().toLowerCase();
    return list.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        (m.guardian_name ?? '').toLowerCase().includes(q),
    );
  }, [membersQuery.data, search]);

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: teamQuery.data?.name ?? 'দল' }} />
      <View style={styles.headerInfo}>
        <Text variant="bodyMedium">{teamQuery.data?.name}</Text>
        <Text variant="caption" color="textMuted">
          {fmt.int(membersQuery.data?.length ?? 0)} জন সদস্য
        </Text>
      </View>
      <View style={styles.meetingActions}>
        <Button
          title="মিটিং সঞ্চয় জমা"
          variant="primary"
          size="md"
          fullWidth={false}
          style={{ flex: 1 }}
          onPress={() =>
            router.push({ pathname: '/(app)/meeting', params: { teamId: String(teamId), mode: 'deposit' } })
          }
        />
        <Button
          title="মিটিং কর্জ ফেরত"
          variant="secondary"
          size="md"
          fullWidth={false}
          style={{ flex: 1 }}
          onPress={() =>
            router.push({ pathname: '/(app)/meeting', params: { teamId: String(teamId), mode: 'installment' } })
          }
        />
      </View>
      <View style={styles.searchWrap}>
        <TextInput
          placeholder={t('members.searchByName')}
          value={search}
          onChangeText={setSearch}
          style={styles.search}
          placeholderTextColor={colors.textSubtle}
        />
      </View>
      {membersQuery.isLoading ? (
        <View style={styles.center}><ActivityIndicator color={colors.primary} /></View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(m) => String(m.id)}
          renderItem={({ item }) => (
            <MemberRow
              member={item}
              context="deposit"
              onPress={() => router.push(`/(app)/member/${item.id}`)}
            />
          )}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text color="textMuted">কোনো সদস্য নেই</Text>
            </View>
          }
        />
      )}

      {(membersQuery.data?.length ?? 0) === 0 ? (
        <View style={styles.deleteWrap}>
          <Button
            title="দল মুছুন"
            variant="danger"
            loading={deleteMutation.isPending}
            onPress={confirmDelete}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  headerInfo: {
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  meetingActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.base,
    paddingTop: spacing.base,
  },
  searchWrap: { padding: spacing.base },
  search: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    fontSize: 16,
    color: colors.text,
  },
  center: { padding: spacing.xxl, alignItems: 'center', justifyContent: 'center' },
  deleteWrap: {
    padding: spacing.base,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
