import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import DateTimePicker, {
  DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { colors, radius, spacing } from '@/theme';
import { Text } from './Text';
import { formatBengaliDateRelative, toIsoDate } from '@/utils/dateFormat';

interface DateFieldProps {
  value: string; // ISO yyyy-mm-dd
  onChange: (next: string) => void;
  label?: string;
}

export function DateField({ value, onChange, label }: DateFieldProps) {
  const [open, setOpen] = useState(false);

  const handleChange = (_e: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') setOpen(false);
    if (selected) onChange(toIsoDate(selected));
  };

  return (
    <View>
      <Pressable style={styles.row} onPress={() => setOpen(true)}>
        <Text variant="bodyMedium" style={styles.icon}>📅</Text>
        <Text variant="bodyMedium">{formatBengaliDateRelative(value)}</Text>
        <Text style={styles.edit} color="primary">✎</Text>
      </Pressable>
      {label ? (
        <Text variant="caption" color="textMuted" style={styles.label}>
          {label}
        </Text>
      ) : null}
      {open ? (
        <DateTimePicker
          value={new Date(value)}
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          onChange={handleChange}
          maximumDate={new Date()}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  icon: { fontSize: 18 },
  edit: { marginLeft: 'auto', fontSize: 18 },
  label: { marginTop: spacing.xs },
});
