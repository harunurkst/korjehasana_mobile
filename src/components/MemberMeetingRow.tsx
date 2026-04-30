import React from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { Text } from './Text';
import { fmt } from '@/utils/fmt';
import { toEnglishNumerals } from '@/utils/bengaliNumerals';
import type { Member } from '@/types/api';

export type MeetingMode = 'deposit' | 'installment';

interface Props {
  member: Member;
  mode: MeetingMode;
  value: string;            // raw text from input ("500" or "")
  absent: boolean;
  onChangeAmount: (raw: string) => void;
  onToggleAbsent: () => void;
  registerInput?: (input: TextInput | null) => void;
  onSubmitEditing?: () => void;
}

export function MemberMeetingRow({
  member,
  mode,
  value,
  absent,
  onChangeAmount,
  onToggleAbsent,
  registerInput,
  onSubmitEditing,
}: Props) {
  const showInfo = mode === 'deposit'
    ? `স্থিতি ${fmt.currency(member.savings_balance)}`
    : member.active_loan
      ? `বাকি ${fmt.currency(member.active_loan.total_due)} • ${fmt.int(member.active_loan.installment_paid)}/${fmt.int(member.active_loan.total_installment)} কিস্তি`
      : '';

  return (
    <View style={[styles.row, absent && styles.rowAbsent]}>
      <View style={styles.serial}>
        <Text variant="bodyMedium" color={absent ? 'textSubtle' : 'primary'}>
          {fmt.int(member.serial_number)}
        </Text>
      </View>
      <View style={styles.body}>
        <Text variant="bodyMedium" color={absent ? 'textMuted' : 'text'} numberOfLines={1}>
          {member.name}
        </Text>
        {member.guardian_name ? (
          <Text variant="caption" color="textMuted" numberOfLines={1}>
            পিতা: {member.guardian_name}
          </Text>
        ) : null}
        <Text variant="caption" color="textSubtle">{showInfo}</Text>
      </View>
      <View style={styles.right}>
        {absent ? (
          <Pressable onPress={onToggleAbsent} style={styles.absentBadge} hitSlop={8}>
            <Text variant="caption" color="danger">অনুপস্থিত ✕</Text>
          </Pressable>
        ) : (
          <View style={styles.inputRow}>
            <TextInput
              ref={registerInput}
              value={value}
              onChangeText={(t) => onChangeAmount(toEnglishNumerals(t).replace(/[^0-9]/g, ''))}
              keyboardType="number-pad"
              placeholder="৳"
              placeholderTextColor={colors.textSubtle}
              style={styles.input}
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={onSubmitEditing}
              selectTextOnFocus
            />
            <Pressable onPress={onToggleAbsent} hitSlop={10} style={styles.skipBtn}>
              <Text variant="caption" color="textMuted">⊘</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.base,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: spacing.md,
  },
  rowAbsent: { backgroundColor: colors.surfaceAlt },
  serial: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, gap: 1 },
  right: { width: 130 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  input: {
    flex: 1,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    fontSize: 16,
    color: colors.text,
    textAlign: 'right',
    fontFamily: typography.bodyMedium.fontFamily,
  },
  skipBtn: { paddingHorizontal: 4 },
  absentBadge: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    backgroundColor: colors.dangerLight,
    borderRadius: radius.md,
    alignItems: 'center',
  },
});
