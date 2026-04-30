import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { AmountInput } from '@/components/AmountInput';
import { DateField } from '@/components/DateField';
import { financeApi } from '@/api';
import { todayIso } from '@/utils/dateFormat';
import { fmt } from '@/utils/fmt';
import { colors, radius, spacing } from '@/theme';
import { extractApiError } from '@/utils/apiError';
import type { CategoryKind, TransactionCategory } from '@/types/api';

export default function AddFinanceScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const params = useLocalSearchParams<{ kind?: string }>();
  const kind: CategoryKind = params.kind === 'expense' ? 'expense' : 'income';

  const [category, setCategory] = useState<TransactionCategory | null>(null);
  const [amount, setAmount] = useState(0);
  const [date, setDate] = useState(todayIso());
  const [remark, setRemark] = useState('');

  const categoriesQuery = useQuery({
    queryKey: ['categories', kind],
    queryFn: () => financeApi.listCategories(kind),
  });

  const mutation = useMutation({
    mutationFn: () => {
      const payload = {
        category: category!.id,
        amount,
        date,
        remark: remark.trim() || undefined,
      };
      return kind === 'income' ? financeApi.postIncome(payload) : financeApi.postExpense(payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['finance-summary'] });
      qc.invalidateQueries({ queryKey: kind === 'income' ? ['finance-income'] : ['finance-expense'] });
      qc.invalidateQueries({ queryKey: ['branch-summary'] });
      Alert.alert('সফল', `${kind === 'income' ? 'আয়' : 'ব্যয়'} এন্ট্রি যোগ হয়েছে`, [
        { text: 'ঠিক আছে', onPress: () => router.back() },
      ]);
    },
    onError: (err) => {
      Alert.alert('ত্রুটি', extractApiError(err, 'একটি সমস্যা হয়েছে'));
    },
  });

  const canSubmit = !!category && amount > 0 && !mutation.isPending;
  const title = kind === 'income' ? 'নতুন আয় যোগ' : 'নতুন ব্যয় যোগ';

  return (
    <SafeAreaView edges={['bottom']} style={styles.container}>
      <Stack.Screen options={{ title }} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.field}>
            <Text variant="caption" color="textMuted">
              {kind === 'income' ? 'আয়ের খাত' : 'ব্যয়ের খাত'}
            </Text>
            <View style={styles.chipGrid}>
              {categoriesQuery.data?.map((c) => (
                <Pressable
                  key={c.id}
                  onPress={() => setCategory(c)}
                  style={({ pressed }) => [
                    styles.catChip,
                    category?.id === c.id && styles.catChipActive,
                    pressed && { opacity: 0.7 },
                  ]}
                >
                  <Text
                    variant="bodyMedium"
                    color={category?.id === c.id ? 'textOnPrimary' : 'text'}
                  >
                    {c.name}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.amountWrap}>
            <AmountInput value={amount} onChange={setAmount} label="পরিমাণ" />
          </View>

          <View style={styles.field}>
            <Text variant="caption" color="textMuted">তারিখ</Text>
            <DateField value={date} onChange={setDate} />
          </View>

          <View style={styles.field}>
            <Text variant="caption" color="textMuted">মন্তব্য (ঐচ্ছিক)</Text>
            <TextInput
              value={remark}
              onChangeText={setRemark}
              style={styles.input}
              placeholder="বিবরণ"
              placeholderTextColor={colors.textSubtle}
              multiline
            />
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Button
            title="সংরক্ষণ করুন"
            subtitle={amount > 0 ? fmt.currency(amount) : undefined}
            size="xl"
            disabled={!canSubmit}
            loading={mutation.isPending}
            onPress={() => mutation.mutate()}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.base, gap: spacing.md },
  field: { gap: spacing.sm },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  catChip: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.base,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  catChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  amountWrap: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingBottom: spacing.sm,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    fontSize: 16,
    color: colors.text,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  footer: {
    padding: spacing.base,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.bg,
  },
});
