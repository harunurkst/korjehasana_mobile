import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { membersApi } from '@/api';
import { colors, radius, spacing } from '@/theme';
import { extractApiError } from '@/utils/apiError';

export default function AddTeamScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');

  const mutation = useMutation({
    mutationFn: () => membersApi.createTeam({ name: name.trim(), address: address.trim() || undefined }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['teams'] });
      Alert.alert('সফল', 'দল তৈরি হয়েছে', [{ text: 'ঠিক আছে', onPress: () => router.back() }]);
    },
    onError: (err) => {
      Alert.alert(t('common.error'), extractApiError(err, t('errors.generic')));
    },
  });

  return (
    <SafeAreaView edges={['bottom']} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.field}>
          <Text variant="caption" color="textMuted">{t('teams.teamName')}</Text>
          <TextInput value={name} onChangeText={setName} style={styles.input} />
        </View>
        <View style={styles.field}>
          <Text variant="caption" color="textMuted">{t('teams.address')}</Text>
          <TextInput value={address} onChangeText={setAddress} style={styles.input} />
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <Button
          title={t('common.save')}
          size="xl"
          disabled={!name.trim()}
          loading={mutation.isPending}
          onPress={() => mutation.mutate()}
        />
      </View>
    </SafeAreaView>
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
