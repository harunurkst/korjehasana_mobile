import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useMutation } from '@tanstack/react-query';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { authApi } from '@/api';
import { useAuthStore } from '@/store/auth';
import { colors, radius, spacing } from '@/theme';
import { config } from '@/config';

export default function LoginScreen() {
  const { t } = useTranslation();
  const setSession = useAuthStore((s) => s.setSession);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const mutation = useMutation({
    mutationFn: async () => authApi.login(username.trim(), password),
    onSuccess: async (res) => {
      await setSession({ access: res.access, refresh: res.refresh, user: res.user });
    },
    onError: () => {
      Alert.alert(t('common.error'), t('auth.loginError'));
    },
  });

  const canSubmit = username.trim().length > 0 && password.length > 0;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <Text variant="display" color="primary">কর্জে হাসানা</Text>
            <Text variant="body" color="textMuted">{t('app.tagline')}</Text>
            {config.mockMode ? (
              <View style={styles.mockBanner}>
                <Text variant="caption" color="warning" center>
                  🧪 ডেমো মোড — যেকোনো ব্যবহারকারীর নাম ও পাসওয়ার্ড দিয়ে লগইন করুন
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.form}>
            <Text variant="h2">{t('auth.loginTitle')}</Text>

            <View style={styles.field}>
              <Text variant="caption" color="textMuted">{t('auth.username')}</Text>
              <TextInput
                value={username}
                onChangeText={setUsername}
                style={styles.input}
                autoCapitalize="none"
                autoCorrect={false}
                placeholderTextColor={colors.textSubtle}
              />
            </View>

            <View style={styles.field}>
              <Text variant="caption" color="textMuted">{t('auth.password')}</Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                style={styles.input}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <Button
              title={t('auth.loginCta')}
              size="xl"
              onPress={() => mutation.mutate()}
              disabled={!canSubmit}
              loading={mutation.isPending}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scroll: { flexGrow: 1, padding: spacing.lg, justifyContent: 'center' },
  brand: { alignItems: 'center', marginBottom: spacing.xxl, gap: spacing.xs },
  form: { gap: spacing.base },
  field: { gap: spacing.xs },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    fontSize: 16,
    color: colors.text,
  },
  mockBanner: {
    marginTop: spacing.base,
    padding: spacing.sm,
    backgroundColor: colors.warningLight,
    borderRadius: radius.md,
    paddingHorizontal: spacing.base,
  },
});
