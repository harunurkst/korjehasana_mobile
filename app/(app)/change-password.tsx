import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { authApi } from '@/api';
import { colors, radius, spacing } from '@/theme';
import { extractApiError } from '@/utils/apiError';

export default function ChangePasswordScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [oldPwd, setOldPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');

  const mutation = useMutation({
    mutationFn: () => authApi.changePassword(oldPwd, newPwd),
    onSuccess: () => {
      Alert.alert('সফল', 'পাসওয়ার্ড পরিবর্তন হয়েছে', [
        { text: 'ঠিক আছে', onPress: () => router.back() },
      ]);
    },
    onError: (err) =>
      Alert.alert(t('common.error'), extractApiError(err, t('errors.generic'))),
  });

  return (
    <SafeAreaView edges={['bottom']} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Field label="পুরনো পাসওয়ার্ড">
          <TextInput value={oldPwd} onChangeText={setOldPwd} secureTextEntry style={styles.input} />
        </Field>
        <Field label="নতুন পাসওয়ার্ড">
          <TextInput value={newPwd} onChangeText={setNewPwd} secureTextEntry style={styles.input} />
        </Field>
      </ScrollView>
      <View style={styles.footer}>
        <Button
          title={t('common.save')}
          size="xl"
          disabled={oldPwd.length < 1 || newPwd.length < 4}
          loading={mutation.isPending}
          onPress={() => mutation.mutate()}
        />
      </View>
    </SafeAreaView>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <Text variant="caption" color="textMuted">{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.base, gap: spacing.md },
  field: { gap: spacing.xs },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    fontSize: 16,
    color: colors.text,
  },
  footer: { padding: spacing.base, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
});
