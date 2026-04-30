import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { useAuthStore } from '@/store/auth';
import { colors, radius, spacing } from '@/theme';

export default function AccountScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <View style={styles.profile}>
        <View style={styles.avatar}>
          <Text variant="h1" color="textOnPrimary">
            {user?.username?.[0]?.toUpperCase() ?? '?'}
          </Text>
        </View>
        <Text variant="h2">{user?.username ?? ''}</Text>
        <Text variant="caption" color="textMuted">
          {t('account.role')}: {roleLabel(user?.role)}
        </Text>
      </View>

      <View style={styles.list}>
        <Row
          label={t('account.changePassword')}
          onPress={() => router.push('/(app)/change-password')}
        />
        <Row
          label={t('account.syncStatus')}
          right={t('sync.allSynced')}
          onPress={() => {}}
        />
        <Row label={t('account.language')} right="বাংলা" onPress={() => {}} />
        <Row label={t('account.version')} right={Constants.expoConfig?.version ?? '0.1.0'} />
      </View>

      <View style={styles.footer}>
        <Button
          title={t('auth.logout')}
          variant="danger"
          onPress={() => void logout()}
        />
      </View>
    </ScrollView>
  );
}

function Row({ label, right, onPress }: { label: string; right?: string; onPress?: () => void }) {
  const Wrapper = onPress ? require('react-native').Pressable : View;
  return (
    <Wrapper onPress={onPress} style={styles.row}>
      <Text variant="body">{label}</Text>
      <Text variant="small" color="textMuted">{right ?? ''}</Text>
    </Wrapper>
  );
}

function roleLabel(role: string | undefined) {
  switch (role) {
    case 'BO': return 'শাখা ব্যবস্থাপক';
    case 'OO': return 'সংস্থা মালিক';
    case 'OM': return 'সংস্থা সদস্য';
    case 'CL': return 'কালেক্টর';
    case 'ME': return 'সদস্য';
    default: return '';
  }
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.base, gap: spacing.lg },
  profile: { alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.lg },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  list: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.base,
    paddingHorizontal: spacing.base,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  footer: { paddingTop: spacing.lg },
});
