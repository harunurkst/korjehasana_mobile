import React, { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { financeApi } from '@/api';
import { fmt } from '@/utils/fmt';
import { formatBengaliDateRelative } from '@/utils/dateFormat';
import { colors, radius, spacing } from '@/theme';
import type { FinanceTransaction } from '@/types/api';

type Mode = 'income' | 'expense';

export default function FinanceScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('income');

  const summaryQuery = useQuery({
    queryKey: ['finance-summary'],
    queryFn: financeApi.getFinanceSummary,
  });
  const incomeQuery = useQuery({
    queryKey: ['finance-income'],
    queryFn: financeApi.listIncome,
  });
  const expenseQuery = useQuery({
    queryKey: ['finance-expense'],
    queryFn: financeApi.listExpense,
  });

  const refreshing = summaryQuery.isFetching || incomeQuery.isFetching || expenseQuery.isFetching;
  const handleRefresh = () => {
    summaryQuery.refetch();
    incomeQuery.refetch();
    expenseQuery.refetch();
  };

  const list = mode === 'income' ? incomeQuery.data : expenseQuery.data;
  const isLoading = mode === 'income' ? incomeQuery.isLoading : expenseQuery.isLoading;

  const monthIncome = summaryQuery.data?.income_month ?? 0;
  const monthExpense = summaryQuery.data?.expense_month ?? 0;
  const net = monthIncome - monthExpense;

  const goAdd = () => {
    router.push(mode === 'income' ? '/(app)/add-income' : '/(app)/add-expense');
  };

  return (
    <View style={styles.container}>
      {/* Summary card */}
      <View style={styles.summary}>
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Text variant="caption" color="textMuted">এই মাসে আয়</Text>
            <Text variant="h3" color="success">{fmt.currency(monthIncome)}</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text variant="caption" color="textMuted">এই মাসে ব্যয়</Text>
            <Text variant="h3" color="danger">{fmt.currency(monthExpense)}</Text>
          </View>
        </View>
        <View style={styles.netBar}>
          <Text variant="caption" color="textMuted">নিট</Text>
          <Text variant="h3" color={net >= 0 ? 'success' : 'danger'}>
            {net >= 0 ? '+' : ''}{fmt.currency(Math.abs(net))}
          </Text>
        </View>
      </View>

      {/* Mode toggle */}
      <View style={styles.modeBar}>
        <ModeChip label="আয়" active={mode === 'income'} onPress={() => setMode('income')} />
        <ModeChip label="ব্যয়" active={mode === 'expense'} onPress={() => setMode('expense')} />
      </View>

      {/* List */}
      {isLoading ? (
        <View style={styles.center}><ActivityIndicator color={colors.primary} /></View>
      ) : (
        <FlatList
          data={list ?? []}
          keyExtractor={(item) => String(item.id)}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
          renderItem={({ item }) => <FinanceRow item={item} />}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text color="textMuted">
                {mode === 'income' ? 'কোনো আয় এন্ট্রি নেই' : 'কোনো ব্যয় এন্ট্রি নেই'}
              </Text>
            </View>
          }
          contentContainerStyle={list?.length === 0 ? { flex: 1 } : undefined}
        />
      )}

      {/* FAB */}
      <View style={styles.fab}>
        <Button
          title={mode === 'income' ? '+ নতুন আয় যোগ' : '+ নতুন ব্যয় যোগ'}
          variant="primary"
          size="lg"
          onPress={goAdd}
        />
      </View>
    </View>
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

function FinanceRow({ item }: { item: FinanceTransaction }) {
  const isIncome = item.kind === 'income';
  return (
    <View style={styles.row}>
      <View style={[styles.rowGlyph, { backgroundColor: isIncome ? colors.successLight : colors.dangerLight }]}>
        <Text style={{ fontSize: 18, color: isIncome ? colors.success : colors.danger }}>
          {isIncome ? '↑' : '↓'}
        </Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="bodyMedium" numberOfLines={1}>{item.category.name}</Text>
        <Text variant="caption" color="textMuted" numberOfLines={1}>
          {formatBengaliDateRelative(item.date)}
          {item.remark ? ` • ${item.remark}` : ''}
        </Text>
      </View>
      <Text variant="bodyMedium" color={isIncome ? 'success' : 'danger'}>
        {isIncome ? '+' : '−'}{fmt.currency(item.amount)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  summary: {
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    paddingHorizontal: spacing.base,
    paddingTop: spacing.base,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: spacing.base,
    paddingBottom: spacing.sm,
  },
  summaryItem: { flex: 1 },
  netBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  modeBar: {
    flexDirection: 'row',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    backgroundColor: colors.bg,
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: spacing.md,
  },
  rowGlyph: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  fab: {
    padding: spacing.base,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.bg,
  },
});
