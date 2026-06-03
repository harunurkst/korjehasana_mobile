import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import DraggableFlatList, { ScaleDecorator, RenderItemParams } from 'react-native-draggable-flatlist';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { AmountInput } from '@/components/AmountInput';
import { MemberPicker } from '@/components/MemberPicker';
import { loanRequestsApi, reportsApi } from '@/api';
import { fmt } from '@/utils/fmt';
import { formatBengaliDate } from '@/utils/dateFormat';
import { toBengaliNumerals } from '@/utils/bengaliNumerals';
import { extractApiError } from '@/utils/apiError';
import { colors, radius, spacing } from '@/theme';
import type { LoanRequest, LoanRow, Member } from '@/types/api';

type Tab = 'active' | 'queue';
type SortKey = 'newest' | 'oldest';

export default function LoansScreen() {
  const [tab, setTab] = useState<Tab>('active');

  return (
    <View style={styles.container}>
      <View style={styles.tabBar}>
        <TabBtn label="চলমান কর্জ" active={tab === 'active'} onPress={() => setTab('active')} />
        <TabBtn label="অপেক্ষমান" active={tab === 'queue'} onPress={() => setTab('queue')} />
      </View>

      {tab === 'active' ? <ActiveLoansView /> : <QueueView />}
    </View>
  );
}

function ActiveLoansView() {
  const router = useRouter();
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>('newest');

  const loansQuery = useQuery({
    queryKey: ['loans', 'active'],
    queryFn: () => reportsApi.getLoans('active'),
  });

  const rows = useMemo(() => {
    const list = (loansQuery.data ?? []).slice();
    const filtered = overdueOnly ? list.filter((l) => l.weeks_overdue > 0) : list;
    filtered.sort((a, b) => {
      const cmp = a.loan_date.localeCompare(b.loan_date);
      return sort === 'newest' ? -cmp : cmp;
    });
    return filtered;
  }, [loansQuery.data, overdueOnly, sort]);

  const overdueCount = useMemo(
    () => (loansQuery.data ?? []).filter((l) => l.weeks_overdue > 0).length,
    [loansQuery.data],
  );

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.toolbar}>
        <View style={styles.segment}>
          <SegmentBtn label="নতুন আগে" active={sort === 'newest'} onPress={() => setSort('newest')} />
          <SegmentBtn label="পুরাতন আগে" active={sort === 'oldest'} onPress={() => setSort('oldest')} />
        </View>
        <Pressable
          onPress={() => setOverdueOnly((v) => !v)}
          style={[styles.filterChip, overdueOnly && styles.filterChipActive]}
        >
          <Text variant="caption" style={overdueOnly ? styles.filterChipTextActive : styles.filterChipText}>
            বকেয়া {overdueCount > 0 ? `(${toBengaliNumerals(overdueCount)})` : ''}
          </Text>
        </Pressable>
      </View>

      {loansQuery.isLoading ? (
        <View style={styles.center}><ActivityIndicator color={colors.primary} /></View>
      ) : rows.length === 0 ? (
        <View style={styles.center}>
          <Text color="textMuted">{overdueOnly ? 'কোনো বকেয়া কর্জ নেই' : 'কোনো চলমান কর্জ নেই'}</Text>
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(r) => String(r.loan_id)}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <LoanCard item={item} onPress={() => router.push(`/(app)/member/${item.member_id}`)} />
          )}
          refreshControl={
            <RefreshControl refreshing={loansQuery.isFetching} onRefresh={() => loansQuery.refetch()} />
          }
        />
      )}
    </View>
  );
}

function QueueView() {
  const router = useRouter();
  const qc = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [localOrder, setLocalOrder] = useState<LoanRequest[] | null>(null);

  const requestsQuery = useQuery({
    queryKey: ['loan-requests'],
    queryFn: loanRequestsApi.listLoanRequests,
  });

  const reorderMutation = useMutation({
    mutationFn: (order: number[]) => loanRequestsApi.reorderLoanRequests(order),
    onError: () => {
      Alert.alert('ত্রুটি', 'সাজানো সংরক্ষণ করা যায়নি');
      setLocalOrder(null);
      qc.invalidateQueries({ queryKey: ['loan-requests'] });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['loan-requests'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => loanRequestsApi.deleteLoanRequest(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['loan-requests'] }),
    onError: (err) => Alert.alert('ত্রুটি', extractApiError(err, 'বাতিল করা যায়নি')),
  });

  const data = localOrder ?? requestsQuery.data ?? [];

  const handleProvide = (req: LoanRequest) => {
    if (req.has_active_loan) {
      Alert.alert('সতর্কতা', 'এই সদস্যের চলমান কর্জ আছে।');
      return;
    }
    router.push({
      pathname: '/(app)/loan-disbursement',
      params: {
        memberId: String(req.member),
        amount: String(req.requested_amount),
        totalInstallment: String(req.total_installment),
        requestId: String(req.id),
      },
    });
  };

  const handleRemove = (req: LoanRequest) => {
    Alert.alert('আবেদন বাতিল', `${req.member_name}-এর আবেদন বাতিল করবেন?`, [
      { text: 'না', style: 'cancel' },
      { text: 'হ্যাঁ', style: 'destructive', onPress: () => deleteMutation.mutate(req.id) },
    ]);
  };

  if (requestsQuery.isLoading) {
    return (
      <View style={styles.center}><ActivityIndicator color={colors.primary} /></View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      {data.length === 0 ? (
        <View style={styles.center}>
          <Text color="textMuted">কোনো অপেক্ষমান কর্জ নেই</Text>
          <Text variant="caption" color="textSubtle" style={{ marginTop: spacing.sm }}>
            নতুন আবেদন যোগ করতে নিচের বোতাম চাপুন
          </Text>
        </View>
      ) : (
        <DraggableFlatList<LoanRequest>
          data={data}
          keyExtractor={(r) => String(r.id)}
          onDragEnd={({ data: next }) => {
            setLocalOrder(next);
            reorderMutation.mutate(next.map((r) => r.id));
          }}
          activationDistance={5}
          ListHeaderComponent={
            <Text variant="caption" color="textMuted" style={styles.dragHint}>
              ↕ চাপ ধরে টেনে সাজান
            </Text>
          }
          contentContainerStyle={styles.list}
          renderItem={({ item, drag, isActive, getIndex }: RenderItemParams<LoanRequest>) => (
            <ScaleDecorator>
              <RequestCard
                item={item}
                index={getIndex() ?? 0}
                isActive={isActive}
                onDragStart={drag}
                onProvide={() => handleProvide(item)}
                onRemove={() => handleRemove(item)}
              />
            </ScaleDecorator>
          )}
        />
      )}

      <Pressable style={styles.fab} onPress={() => setCreateOpen(true)}>
        <Text style={styles.fabText}>＋</Text>
      </Pressable>

      <CreateRequestModal visible={createOpen} onClose={() => setCreateOpen(false)} />
    </View>
  );
}

function CreateRequestModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const [member, setMember] = useState<Member | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [amount, setAmount] = useState(0);
  const [installments, setInstallments] = useState(24);

  const reset = () => {
    setMember(null);
    setAmount(0);
    setInstallments(24);
  };

  const createMutation = useMutation({
    mutationFn: () =>
      loanRequestsApi.createLoanRequest({
        member: member!.id,
        requested_amount: amount,
        total_installment: installments,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['loan-requests'] });
      reset();
      onClose();
    },
    onError: (err) => Alert.alert('ত্রুটি', extractApiError(err, 'সংরক্ষণ ব্যর্থ')),
  });

  const canSubmit = !!member && amount > 0 && installments > 0;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.bg }}>
        <View style={styles.modalHeader}>
          <Pressable onPress={onClose}><Text color="primary">বাতিল</Text></Pressable>
          <Text variant="h3">নতুন কর্জ আবেদন</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
          <Pressable style={styles.placeholder} onPress={() => setPickerOpen(true)}>
            {member ? (
              <View>
                <Text variant="bodyMedium">{member.name}</Text>
                <Text variant="caption" color="textMuted">
                  {member.team.name} • সিরিয়াল {fmt.int(member.serial_number)}
                </Text>
              </View>
            ) : (
              <Text variant="bodyMedium" color="primary">👤 সদস্য নির্বাচন করুন →</Text>
            )}
          </Pressable>

          <View style={styles.amountSection}>
            <AmountInput value={amount} onChange={setAmount} label="কর্জের পরিমাণ" />
          </View>

          <View style={styles.field}>
            <Text variant="caption" color="textMuted">মোট কিস্তি (সপ্তাহ)</Text>
            <View style={styles.stepper}>
              <Pressable style={styles.stepperBtn} onPress={() => setInstallments((n) => Math.max(1, n - 1))}>
                <Text variant="h2">−</Text>
              </Pressable>
              <Text variant="h2" style={styles.stepperValue}>{fmt.int(installments)}</Text>
              <Pressable style={styles.stepperBtn} onPress={() => setInstallments((n) => Math.min(120, n + 1))}>
                <Text variant="h2">+</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Button
            title="আবেদন যোগ করুন"
            size="xl"
            disabled={!canSubmit}
            loading={createMutation.isPending}
            onPress={() => createMutation.mutate()}
          />
        </View>
      </KeyboardAvoidingView>

      <MemberPicker
        visible={pickerOpen}
        context="loan-disbursement"
        onClose={() => setPickerOpen(false)}
        onSelect={(m) => setMember(m)}
      />
    </Modal>
  );
}

function TabBtn({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.tabBtn, active && styles.tabBtnActive]}>
      <Text variant="bodyMedium" style={active ? styles.tabBtnTextActive : styles.tabBtnText}>{label}</Text>
    </Pressable>
  );
}

function SegmentBtn({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.segmentBtn, active && styles.segmentBtnActive]}>
      <Text variant="caption" style={active ? styles.segmentBtnTextActive : styles.segmentBtnText}>{label}</Text>
    </Pressable>
  );
}

function LoanCard({ item, onPress }: { item: LoanRow; onPress: () => void }) {
  const isOverdue = item.weeks_overdue > 0;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.7 }]}>
      <View style={styles.cardHeader}>
        <View style={{ flex: 1 }}>
          <Text variant="bodyMedium" numberOfLines={1}>{item.name}</Text>
          <Text variant="caption" color="textMuted" numberOfLines={1}>
            {item.team_name} • সিরিয়াল {fmt.int(item.serial_number)}
          </Text>
        </View>
        {isOverdue ? (
          <View style={styles.overdueBadge}>
            <Text variant="caption" style={styles.overdueBadgeText}>
              {toBengaliNumerals(item.weeks_overdue)} সপ্তাহ বকেয়া
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.kvRow}>
        <KV label="কর্জ" value={fmt.currency(item.loan_amount)} />
        <KV label="বাকি" value={fmt.currency(item.total_due)} tone={isOverdue ? 'warning' : 'text'} />
      </View>
      <View style={styles.kvRow}>
        <KV label="কিস্তি" value={`${fmt.int(item.installment_paid)}/${fmt.int(item.total_installment)}`} />
        <KV label="তারিখ" value={formatBengaliDate(item.loan_date)} />
      </View>
      {isOverdue ? (
        <Text variant="caption" color="warning" style={{ marginTop: spacing.xs }}>
          বকেয়া পরিমাণ {fmt.currency(item.amount_overdue)}
          {item.past_final_due_date ? ' • মেয়াদ শেষ' : ''}
        </Text>
      ) : null}
    </Pressable>
  );
}

function RequestCard({
  item,
  index,
  isActive,
  onDragStart,
  onProvide,
  onRemove,
}: {
  item: LoanRequest;
  index: number;
  isActive: boolean;
  onDragStart: () => void;
  onProvide: () => void;
  onRemove: () => void;
}) {
  return (
    <View style={[styles.card, isActive && { opacity: 0.85, borderColor: colors.primary }]}>
      <Pressable onLongPress={onDragStart} delayLongPress={180}>
        <View style={styles.cardHeader}>
          <View style={styles.dragHandle}>
            <Text style={styles.dragGlyph}>≡</Text>
          </View>
          <View style={styles.queueRank}>
            <Text variant="bodyMedium" color="primary">{toBengaliNumerals(index + 1)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="bodyMedium" numberOfLines={1}>{item.member_name}</Text>
            <Text variant="caption" color="textMuted" numberOfLines={1}>
              {item.team_name} • সিরিয়াল {toBengaliNumerals(item.member_serial)}
            </Text>
          </View>
        </View>

        <View style={styles.kvRow}>
          <KV label="পরিমাণ" value={fmt.currency(item.requested_amount)} />
          <KV label="কিস্তি" value={toBengaliNumerals(item.total_installment)} />
        </View>

        {item.has_active_loan ? (
          <Text variant="caption" color="warning" style={{ marginTop: spacing.xs }}>
            ⚠ এই সদস্যের চলমান কর্জ আছে
          </Text>
        ) : null}
      </Pressable>

      <View style={styles.actionRow}>
        <Pressable style={styles.removeBtn} onPress={onRemove}>
          <Text variant="bodyMedium" color="warning">বাতিল</Text>
        </Pressable>
        <Pressable
          style={[styles.provideBtn, item.has_active_loan && styles.provideBtnDisabled]}
          onPress={onProvide}
          disabled={item.has_active_loan}
        >
          <Text variant="bodyMedium" style={styles.provideBtnText}>প্রদান করুন</Text>
        </Pressable>
      </View>
    </View>
  );
}

function KV({ label, value, tone = 'text' }: { label: string; value: string; tone?: 'text' | 'warning' }) {
  return (
    <View style={styles.kv}>
      <Text variant="caption" color="textMuted">{label}</Text>
      <Text variant="bodyMedium" color={tone === 'warning' ? 'warning' : 'text'}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surfaceAlt },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  tabBtn: { flex: 1, paddingVertical: spacing.md, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabBtnActive: { borderBottomColor: colors.primary },
  tabBtnText: { color: colors.textMuted },
  tabBtnTextActive: { color: colors.primary },

  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.base,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  segment: { flexDirection: 'row', backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: 2, flex: 1 },
  segmentBtn: { flex: 1, paddingVertical: spacing.xs, paddingHorizontal: spacing.sm, borderRadius: radius.sm, alignItems: 'center' },
  segmentBtnActive: { backgroundColor: colors.surface },
  segmentBtnText: { color: colors.textMuted },
  segmentBtnTextActive: { color: colors.text },
  filterChip: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  filterChipActive: { backgroundColor: colors.warningLight, borderColor: colors.warning },
  filterChipText: { color: colors.textMuted },
  filterChipTextActive: { color: colors.warning },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  list: { padding: spacing.base, gap: spacing.md },

  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.base,
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  overdueBadge: { backgroundColor: colors.warningLight, paddingVertical: 2, paddingHorizontal: spacing.sm, borderRadius: radius.sm },
  overdueBadgeText: { color: colors.warning },
  kvRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.xs },
  kv: { flex: 1 },

  dragHandle: {
    width: 28, height: 28,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
  },
  dragGlyph: { fontSize: 20, color: colors.textMuted, lineHeight: 22 },
  dragHint: {
    paddingHorizontal: spacing.xs,
    paddingBottom: spacing.sm,
    textAlign: 'center',
  },
  queueRank: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: colors.primaryLight,
    alignItems: 'center', justifyContent: 'center',
  },

  actionRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  removeBtn: {
    flex: 1, paddingVertical: spacing.sm, alignItems: 'center',
    borderRadius: radius.md, borderWidth: 1, borderColor: colors.warning,
    backgroundColor: colors.surface,
  },
  provideBtn: {
    flex: 2, paddingVertical: spacing.sm, alignItems: 'center',
    borderRadius: radius.md, backgroundColor: colors.primary,
  },
  provideBtnDisabled: { backgroundColor: colors.textSubtle },
  provideBtnText: { color: colors.textOnPrimary },

  fab: {
    position: 'absolute',
    right: spacing.lg, bottom: spacing.lg,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 4, shadowOffset: { width: 0, height: 2 },
  },
  fabText: { color: colors.textOnPrimary, fontSize: 28, lineHeight: 30 },

  modalHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: spacing.base, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border,
  },
  modalBody: { padding: spacing.base, gap: spacing.md },
  placeholder: {
    backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1,
    borderRadius: radius.md, paddingVertical: spacing.lg, paddingHorizontal: spacing.base,
  },
  amountSection: {
    backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border,
    paddingBottom: spacing.sm,
  },
  field: { gap: spacing.sm },
  stepper: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border,
  },
  stepperBtn: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  stepperValue: { flex: 1, textAlign: 'center' },
  footer: { padding: spacing.base, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
});
