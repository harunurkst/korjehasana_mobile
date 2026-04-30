import React from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { listTeams } from '@/api/endpoints/members';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { colors, radius, spacing } from '@/theme';
import { fmt } from '@/utils/fmt';
import type { Team } from '@/types/api';

export default function TeamsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const teamsQuery = useQuery({ queryKey: ['teams'], queryFn: listTeams });

  return (
    <View style={styles.container}>
      <View style={styles.actionsRow}>
        <Button
          title={t('teams.addTeam')}
          variant="secondary"
          size="md"
          onPress={() => router.push('/(app)/add-team')}
        />
      </View>
      {teamsQuery.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : (
        <FlatList<Team>
          data={teamsQuery.data ?? []}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: spacing.base, gap: spacing.md }}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push(`/(app)/team/${item.id}`)}
              style={({ pressed }) => [styles.card, pressed && { opacity: 0.7 }]}
            >
              <View style={{ flex: 1 }}>
                <Text variant="bodyMedium">{item.name}</Text>
                {item.address ? (
                  <Text variant="caption" color="textMuted">
                    {item.address}
                  </Text>
                ) : null}
              </View>
              <Text variant="bodyMedium" color="primary">
                {item.member_count !== undefined ? `${fmt.int(item.member_count)} জন` : '→'}
              </Text>
            </Pressable>
          )}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text color="textMuted">{t('teams.noTeams')}</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  actionsRow: {
    paddingHorizontal: spacing.base,
    paddingTop: spacing.base,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  center: { padding: spacing.xxl, alignItems: 'center', justifyContent: 'center' },
});
