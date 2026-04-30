import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { colors, radius, spacing } from '@/theme';
import { Text } from './Text';
import { TeamChip } from './TeamChip';
import { MemberRow, TxnContext } from './MemberRow';
import { membersApi } from '@/api';
import { listTeams } from '@/api/endpoints/members';
import { useRecentMembers } from '@/hooks/useRecentMembers';
import { useLastTeam } from '@/hooks/useLastTeam';
import type { Member, Team } from '@/types/api';
import { fmt } from '@/utils/fmt';

interface MemberPickerProps {
  visible: boolean;
  context: TxnContext;
  onClose: () => void;
  onSelect: (member: Member) => void;
}

export function MemberPicker({ visible, context, onClose, onSelect }: MemberPickerProps) {
  const { t } = useTranslation();
  const { recent, push: pushRecent } = useRecentMembers();
  const { teamId: lastTeamId, remember: rememberTeam } = useLastTeam();
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null);
  const [search, setSearch] = useState('');

  const teamsQuery = useQuery({
    queryKey: ['teams'],
    queryFn: listTeams,
    enabled: visible,
  });

  const membersQuery = useQuery({
    queryKey: ['members', selectedTeamId, context],
    queryFn: () =>
      membersApi.listMembers({
        team: selectedTeamId ?? undefined,
        has_active_loan: context === 'installment' ? true : undefined,
      }),
    enabled: visible && selectedTeamId !== null,
  });

  // Pick last-used team or first team on open
  useEffect(() => {
    if (!visible) return;
    if (selectedTeamId !== null) return;
    if (!teamsQuery.data?.length) return;
    const fallback = teamsQuery.data[0]!.id;
    const candidate =
      lastTeamId && teamsQuery.data.some((t) => t.id === lastTeamId) ? lastTeamId : fallback;
    setSelectedTeamId(candidate);
  }, [visible, teamsQuery.data, lastTeamId, selectedTeamId]);

  const handlePickTeam = (team: Team) => {
    setSelectedTeamId(team.id);
    void rememberTeam(team.id);
    setSearch('');
  };

  const filtered = useMemo(() => {
    const list = membersQuery.data ?? [];
    if (!search.trim()) return list;
    const q = search.trim().toLowerCase();
    return list.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        (m.guardian_name ?? '').toLowerCase().includes(q) ||
        (m.mobile ?? '').includes(q),
    );
  }, [membersQuery.data, search]);

  const handlePick = (m: Member) => {
    void pushRecent(m);
    onSelect(m);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="formSheet">
      <View style={styles.container}>
        <View style={styles.header}>
          <Text variant="h2">{t('members.selectMember')}</Text>
          <Pressable onPress={onClose} hitSlop={12}>
            <Text color="primary" variant="bodyMedium">✕</Text>
          </Pressable>
        </View>

        {recent.length > 0 && (
          <View style={styles.section}>
            <Text variant="caption" color="textMuted" style={styles.sectionLabel}>
              {t('members.recent')}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.recentRow}>
              {recent.map((m) => (
                <Pressable key={m.id} onPress={() => handlePick(m)} style={styles.recentChip}>
                  <Text variant="small" color="text">
                    {m.name} • {m.team.name} • {fmt.int(m.serial_number)}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}

        <View style={styles.section}>
          <Text variant="caption" color="textMuted" style={styles.sectionLabel}>
            {t('members.selectTeam')}
          </Text>
          {teamsQuery.isLoading ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.teamRow}>
              {teamsQuery.data?.map((team) => (
                <TeamChip
                  key={team.id}
                  name={team.name}
                  count={team.member_count}
                  selected={team.id === selectedTeamId}
                  onPress={() => handlePickTeam(team)}
                />
              ))}
            </ScrollView>
          )}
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
          <View style={styles.loading}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(m) => String(m.id)}
            renderItem={({ item }) => (
              <MemberRow member={item} context={context} onPress={() => handlePick(item)} />
            )}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Text color="textMuted">কোনো সদস্য নেই</Text>
              </View>
            }
            contentContainerStyle={{ paddingBottom: spacing.xxl }}
          />
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.base,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  section: { paddingTop: spacing.md, paddingHorizontal: spacing.base },
  sectionLabel: { marginBottom: spacing.xs },
  recentRow: { gap: spacing.sm, paddingRight: spacing.base },
  recentChip: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  teamRow: { gap: 0, paddingRight: spacing.base },
  searchWrap: { paddingHorizontal: spacing.base, paddingVertical: spacing.sm },
  search: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    fontSize: 16,
    color: colors.text,
  },
  loading: { paddingVertical: spacing.xl, alignItems: 'center' },
  empty: { paddingVertical: spacing.xxl, alignItems: 'center' },
});
