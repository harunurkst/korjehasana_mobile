import React, { useMemo } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View, Pressable } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { BarChart } from 'react-native-gifted-charts';
import { Text } from '@/components/Text';
import { KpiCard } from '@/components/KpiCard';
import { reportsApi } from '@/api';
import { todayIso, bengaliShortMonth } from '@/utils/dateFormat';
import { fmt } from '@/utils/fmt';
import { toBengaliNumerals } from '@/utils/bengaliNumerals';
import { colors, radius, spacing } from '@/theme';
import type { BorrowerRow, SaverRow } from '@/types/api';

export default function ReportsScreen() {
  const router = useRouter();

  const summaryQuery = useQuery({
    queryKey: ['branch-summary', todayIso()],
    queryFn: () => reportsApi.getBranchSummary(todayIso()),
  });
  const kpisQuery = useQuery({ queryKey: ['kpis'], queryFn: reportsApi.getKpis });
  const monthlyQuery = useQuery({ queryKey: ['monthly'], queryFn: () => reportsApi.getMonthly(6) });
  const borrowersQuery = useQuery({ queryKey: ['top-borrowers'], queryFn: () => reportsApi.getTopBorrowers(5) });
  const saversQuery = useQuery({ queryKey: ['top-savers'], queryFn: () => reportsApi.getTopSavers(5) });

  const refreshing =
    summaryQuery.isFetching ||
    kpisQuery.isFetching ||
    monthlyQuery.isFetching ||
    borrowersQuery.isFetching ||
    saversQuery.isFetching;

  const handleRefresh = () => {
    summaryQuery.refetch();
    kpisQuery.refetch();
    monthlyQuery.refetch();
    borrowersQuery.refetch();
    saversQuery.refetch();
  };

  // Build chart data (grouped bars: disbursement vs collection per month).
  // Only includes months that actually have any disbursement or collection
  // value, so an account with no history just shows "no data" instead of
  // crashing the chart with all-zero bars.
  const chartData = useMemo(() => {
    const data: Array<Record<string, unknown>> = [];
    const months = (monthlyQuery.data ?? []).filter(
      (p) => (p.disbursement ?? 0) > 0 || (p.collection ?? 0) > 0,
    );
    for (const p of months) {
      const label = bengaliShortMonth(p.month);
      const disbursementK = Math.round((p.disbursement ?? 0) / 1000);
      const collectionK = Math.round((p.collection ?? 0) / 1000);
      data.push({
        value: disbursementK,
        label,
        spacing: 2,
        labelWidth: 40,
        labelTextStyle: { color: colors.textMuted, fontSize: 10 },
        frontColor: colors.warning,
        topLabelComponent: () => (
          <Text variant="caption" style={styles.barTopLabel}>
            {toBengaliNumerals(disbursementK)}
          </Text>
        ),
      });
      data.push({
        value: collectionK,
        frontColor: colors.success,
        topLabelComponent: () => (
          <Text variant="caption" style={styles.barTopLabel}>
            {toBengaliNumerals(collectionK)}
          </Text>
        ),
      });
    }
    return data;
  }, [monthlyQuery.data]);

  const chartMaxValue = useMemo(() => {
    const months = monthlyQuery.data ?? [];
    if (months.length === 0) return 50;
    const peak = Math.max(
      ...months.map((p) => Math.max(p.disbursement ?? 0, p.collection ?? 0)),
    );
    return Math.max(50, Math.ceil(peak / 1000 / 10) * 10);
  }, [monthlyQuery.data]);

  const collectionPctData = useMemo(() => {
    const months = (monthlyQuery.data ?? []).filter(
      (p) => (p.disbursement ?? 0) > 0 || (p.collection ?? 0) > 0,
    );
    return months.map((p) => ({
      value: p.collection_percent ?? 0,
      label: bengaliShortMonth(p.month),
      labelTextStyle: { color: colors.textMuted, fontSize: 10 },
      frontColor: colors.primary,
      topLabelComponent: () => (
        <Text variant="caption" style={{ fontSize: 9, marginBottom: 2 }}>
          {toBengaliNumerals(p.collection_percent ?? 0)}%
        </Text>
      ),
    }));
  }, [monthlyQuery.data]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scroll}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
    >
      {/* KPI grid */}
      <View style={styles.row}>
        <KpiCard
          glyph="👥"
          tone="primary"
          label="মোট সদস্য"
          value={fmt.int(kpisQuery.data?.total_members ?? 0)}
        />
        <KpiCard
          glyph="💸"
          tone="warning"
          label="চলমান কর্জ"
          value={fmt.int(kpisQuery.data?.active_loans_count ?? 0)}
        />
      </View>
      <View style={styles.row}>
        <KpiCard
          glyph="💰"
          tone="success"
          label="মোট সঞ্চয়"
          value={fmt.currency(kpisQuery.data?.total_savings ?? 0)}
        />
        <KpiCard
          glyph="📋"
          tone="danger"
          label="মোট বাকি কর্জ"
          value={fmt.currency(kpisQuery.data?.total_outstanding_loan ?? 0)}
        />
      </View>

      {/* Today snapshot */}
      <Section title="আজকের সারাংশ">
        <KV label="নগদ স্থিতি" value={fmt.currency(summaryQuery.data?.cash_in_hand ?? 0)} highlight />
        <KV label="আজকের সঞ্চয়" value={fmt.currency(summaryQuery.data?.today?.deposit_total ?? 0)} />
        <KV label="আজকের কিস্তি" value={fmt.currency(summaryQuery.data?.today?.installment_total ?? 0)} />
        <KV label="আজকের কর্জ প্রদান" value={fmt.currency(summaryQuery.data?.today?.disbursement_total ?? 0)} />
      </Section>

      {/* Monthly bar chart - disbursement vs collection */}
      <Section title="মাসিক কর্জ প্রদান বনাম আদায়">
        <View style={styles.legend}>
          <LegendDot color={colors.warning} label="কর্জ প্রদান" />
          <LegendDot color={colors.success} label="আদায়" />
          <Text variant="caption" color="textSubtle">  (হাজারে)</Text>
        </View>
        {monthlyQuery.isLoading ? (
          <Loading />
        ) : chartData.length === 0 ? (
          <Text color="textMuted" center style={styles.emptyChart}>কোনো ডেটা নেই</Text>
        ) : (
          <View style={styles.chartWrap}>
            <BarChart
              data={chartData as any}
              barWidth={18}
              spacing={18}
              initialSpacing={12}
              roundedTop
              hideRules
              xAxisColor={colors.border}
              yAxisColor={colors.border}
              yAxisTextStyle={{ color: colors.textMuted, fontSize: 10 }}
              noOfSections={4}
              maxValue={chartMaxValue}
              isAnimated
            />
          </View>
        )}
      </Section>

      {/* Collection % */}
      <Section title="মাসিক আদায় শতাংশ">
        {monthlyQuery.isLoading ? (
          <Loading />
        ) : collectionPctData.length === 0 ? (
          <Text color="textMuted" center style={styles.emptyChart}>কোনো ডেটা নেই</Text>
        ) : (
          <View style={styles.chartWrap}>
            <BarChart
              data={collectionPctData as any}
              barWidth={32}
              spacing={24}
              initialSpacing={16}
              roundedTop
              hideRules
              xAxisColor={colors.border}
              yAxisColor={colors.border}
              yAxisTextStyle={{ color: colors.textMuted, fontSize: 10 }}
              maxValue={100}
              noOfSections={4}
              isAnimated
            />
          </View>
        )}
      </Section>

      {/* Top borrowers */}
      <Section title="সবচেয়ে বেশি বাকি কর্জ" subtitle="ফলো-আপ প্রয়োজন">
        {borrowersQuery.isLoading ? (
          <Loading />
        ) : borrowersQuery.data?.length === 0 ? (
          <Text color="textMuted" center>কোনো চলমান কর্জ নেই</Text>
        ) : (
          borrowersQuery.data?.map((b, i) => <BorrowerListRow key={b.id} item={b} index={i} onPress={() => router.push(`/(app)/member/${b.id}`)} />)
        )}
      </Section>

      {/* Top savers */}
      <Section title="সবচেয়ে বেশি সঞ্চয়কারী">
        {saversQuery.isLoading ? (
          <Loading />
        ) : saversQuery.data?.length === 0 ? (
          <Text color="textMuted" center>কোনো সদস্য নেই</Text>
        ) : (
          saversQuery.data?.map((s, i) => <SaverListRow key={s.id} item={s} index={i} onPress={() => router.push(`/(app)/member/${s.id}`)} />)
        )}
      </Section>
    </ScrollView>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <View>
        <Text variant="h3">{title}</Text>
        {subtitle ? (
          <Text variant="caption" color="textMuted">{subtitle}</Text>
        ) : null}
      </View>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

function KV({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <View style={styles.kv}>
      <Text variant="body" color="textMuted">{label}</Text>
      <Text variant={highlight ? 'h3' : 'bodyMedium'} color={highlight ? 'primary' : 'text'}>{value}</Text>
    </View>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text variant="caption" color="textMuted">{label}</Text>
    </View>
  );
}

function BorrowerListRow({ item, index, onPress }: { item: BorrowerRow; index: number; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.listRow, pressed && { opacity: 0.7 }]}>
      <View style={styles.rank}>
        <Text variant="bodyMedium" color="primary">{fmt.int(index + 1)}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="bodyMedium" numberOfLines={1}>{item.name}</Text>
        <Text variant="caption" color="textMuted">
          {item.team_name} • সিরিয়াল {fmt.int(item.serial_number)}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text variant="bodyMedium" color="warning">বাকি {fmt.currency(item.total_due)}</Text>
        <Text variant="caption" color="textMuted">
          {fmt.int(item.installment_paid)}/{fmt.int(item.total_installment)} কিস্তি
        </Text>
      </View>
    </Pressable>
  );
}

function SaverListRow({ item, index, onPress }: { item: SaverRow; index: number; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.listRow, pressed && { opacity: 0.7 }]}>
      <View style={styles.rank}>
        <Text variant="bodyMedium" color="primary">{fmt.int(index + 1)}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="bodyMedium" numberOfLines={1}>{item.name}</Text>
        <Text variant="caption" color="textMuted">
          {item.team_name} • সিরিয়াল {fmt.int(item.serial_number)}
        </Text>
      </View>
      <Text variant="bodyMedium" color="success">{fmt.currency(item.savings_balance)}</Text>
    </Pressable>
  );
}

function Loading() {
  return (
    <View style={{ paddingVertical: spacing.lg, alignItems: 'center' }}>
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surfaceAlt },
  scroll: { padding: spacing.base, gap: spacing.md, paddingBottom: spacing.xxl },
  row: { flexDirection: 'row', gap: spacing.md },
  section: { gap: spacing.sm },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.base,
  },
  kv: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.base,
    paddingVertical: spacing.sm,
    flexWrap: 'wrap',
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  dot: { width: 10, height: 10, borderRadius: 5 },
  chartWrap: { paddingVertical: spacing.sm, paddingRight: spacing.sm },
  barTopLabel: { fontSize: 9, marginBottom: 2, color: colors.textMuted },
  emptyChart: { paddingVertical: spacing.xl },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rank: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
