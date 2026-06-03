import React from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text } from '@/components/Text';
import { ActionTile } from '@/components/ActionTile';
import { reportsApi } from '@/api';
import { todayIso } from '@/utils/dateFormat';
import { fmt } from '@/utils/fmt';
import { colors, radius, spacing } from '@/theme';
import { useAuthStore } from '@/store/auth';
import { failedCount, pendingCount, useOutboxStore } from '@/sync/outbox';
import { syncOutbox } from '@/sync/syncOutbox';

export default function HomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const outboxActions = useOutboxStore((s) => s.actions);
  const pending = pendingCount(outboxActions);
  const failed = failedCount(outboxActions);

  const summaryQuery = useQuery({
    queryKey: ['branch-summary', todayIso()],
    queryFn: () => reportsApi.getBranchSummary(todayIso()),
  });

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={summaryQuery.isFetching}
            onRefresh={() => summaryQuery.refetch()}
            tintColor={colors.textOnPrimary}
          />
        }
      >
        <View style={styles.heroBg}>
          <View style={styles.heroInner}>
            <Text variant="h2" style={{ color: colors.textOnPrimary }}>
              {user?.organization_name ?? ''}
            </Text>
            <Text variant="caption" style={{ color: colors.textOnPrimary, opacity: 0.85 }}>
              {user?.branch_name ?? ''}
            </Text>
            <Text variant="caption" style={{ color: colors.textOnPrimary, opacity: 0.85, marginTop: spacing.base }}>
              {t('home.cashInHand')}
            </Text>
            <Text variant="display" style={{ color: colors.textOnPrimary }}>
              {summaryQuery.data ? fmt.currency(summaryQuery.data.cash_in_hand) : '—'}
            </Text>

            <Text variant="caption" style={styles.todaysReportLabel}>
              {t('home.todaysReport')}
            </Text>
            <View style={styles.statsRow}>
              <Stat
                label={t('home.todaysDeposit')}
                value={summaryQuery.data ? fmt.currency(summaryQuery.data.today.deposit_total) : '—'}
              />
              <Stat
                label={t('home.todaysInstallment')}
                value={summaryQuery.data ? fmt.currency(summaryQuery.data.today.installment_total) : '—'}
              />
              <Stat
                label={t('home.todaysDisbursement')}
                value={summaryQuery.data ? fmt.currency(summaryQuery.data.today.disbursement_total) : '—'}
              />
              <Stat
                label={t('home.todaysBalance')}
                value={
                  summaryQuery.data
                    ? fmt.currency(
                        (summaryQuery.data.today.deposit_total ?? 0) +
                          (summaryQuery.data.today.installment_total ?? 0) -
                          (summaryQuery.data.today.disbursement_total ?? 0),
                      )
                    : '—'
                }
              />
            </View>
          </View>
        </View>

        {pending > 0 || failed > 0 ? (
          <Pressable
            onPress={() => {
              if (pending > 0) void syncOutbox();
            }}
            style={[styles.syncBanner, failed > 0 && styles.syncBannerFailed]}
          >
            <Text variant="caption" color={failed > 0 ? 'danger' : 'warning'}>
              {pending > 0
                ? `📤 ${fmt.int(pending)}টি লেনদেন সিঙ্কের অপেক্ষায়`
                : ''}
              {pending > 0 && failed > 0 ? '  •  ' : ''}
              {failed > 0 ? `⚠ ${fmt.int(failed)}টি ব্যর্থ` : ''}
            </Text>
          </Pressable>
        ) : null}

        <View style={styles.section}>
          <View style={styles.tileGrid}>
            <ActionTile glyph="💰" label={t('actions.deposit')} tone="success" onPress={() => router.push('/(app)/deposit')} />
            <ActionTile glyph="↩️" label={t('actions.installment')} tone="warning" onPress={() => router.push('/(app)/installment')} />
            <ActionTile glyph="💸" label={t('actions.loanDisbursement')} tone="info" onPress={() => router.push('/(app)/loan-disbursement')} />
          </View>
          <View style={styles.tileGrid}>
            <ActionTile glyph="💵" label={t('actions.withdraw')} tone="warning" onPress={() => router.push('/(app)/withdraw')} />
            <ActionTile glyph="👥" label="দলীয় মিটিং" tone="primary" onPress={() => router.push('/(app)/(tabs)/teams')} />
            <ActionTile glyph="💼" label="আয়-ব্যয়" tone="primary" onPress={() => router.push('/(app)/finance')} />
          </View>
          <View style={styles.tileGrid}>
            <ActionTile glyph="➕" label={t('actions.addMember')} tone="primary" onPress={() => router.push('/(app)/add-member')} />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text variant="caption" style={{ color: colors.textOnPrimary, opacity: 0.85 }}>
        {label}
      </Text>
      <Text variant="bodyMedium" style={{ color: colors.textOnPrimary }}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.primary },
  scroll: { backgroundColor: colors.bg },
  heroBg: { backgroundColor: colors.primary, paddingBottom: spacing.lg },
  heroInner: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  todaysReportLabel: {
    color: colors.textOnPrimary,
    opacity: 0.7,
    marginTop: spacing.lg,
    marginBottom: spacing.xs,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: colors.primaryDark,
    padding: spacing.base,
    borderRadius: radius.md,
  },
  stat: { flex: 1 },
  section: { padding: spacing.lg },
  sectionTitle: { marginBottom: spacing.md },
  tileGrid: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
  syncBanner: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.warningLight,
    alignItems: 'center',
  },
  syncBannerFailed: { backgroundColor: colors.dangerLight },
});
