import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { TeamChip } from '@/components/TeamChip';
import { membersApi } from '@/api';
import { listTeams } from '@/api/endpoints/members';
import { colors, radius, spacing } from '@/theme';
import { toEnglishNumerals } from '@/utils/bengaliNumerals';
import { extractApiError } from '@/utils/apiError';

export default function AddMemberScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const qc = useQueryClient();
  const teamsQuery = useQuery({ queryKey: ['teams'], queryFn: listTeams });

  const [teamId, setTeamId] = useState<number | null>(null);
  const [serial, setSerial] = useState('');
  const [name, setName] = useState('');
  const [guardian, setGuardian] = useState('');
  const [mobile, setMobile] = useState('');

  const mutation = useMutation({
    mutationFn: () =>
      membersApi.createMember({
        name: name.trim(),
        guardian_name: guardian.trim() || undefined,
        mobile: mobile.trim() || undefined,
        team: teamId!,
        serial_number: Number(toEnglishNumerals(serial)),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['members'] });
      qc.invalidateQueries({ queryKey: ['teams'] });
      Alert.alert('সফল', 'সদস্য যোগ হয়েছে', [{ text: 'ঠিক আছে', onPress: () => router.back() }]);
    },
    onError: (err) => {
      Alert.alert(t('common.error'), extractApiError(err, t('errors.generic')));
    },
  });

  const canSubmit = !!teamId && !!name.trim() && serial.trim().length > 0;

  return (
    <SafeAreaView edges={['bottom']} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text variant="caption" color="textMuted">{t('members.selectTeam')}</Text>
        <View style={styles.teamRow}>
          {teamsQuery.data?.map((team) => (
            <TeamChip
              key={team.id}
              name={team.name}
              selected={team.id === teamId}
              onPress={() => setTeamId(team.id)}
            />
          ))}
        </View>

        <Field label={t('members.serial')}>
          <TextInput
            value={serial}
            onChangeText={setSerial}
            style={styles.input}
            keyboardType="number-pad"
          />
        </Field>
        <Field label="নাম">
          <TextInput value={name} onChangeText={setName} style={styles.input} />
        </Field>
        <Field label="পিতার নাম">
          <TextInput value={guardian} onChangeText={setGuardian} style={styles.input} />
        </Field>
        <Field label="মোবাইল">
          <TextInput value={mobile} onChangeText={setMobile} style={styles.input} keyboardType="phone-pad" />
        </Field>
      </ScrollView>
      <View style={styles.footer}>
        <Button
          title={t('common.save')}
          size="xl"
          disabled={!canSubmit}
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
  teamRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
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
