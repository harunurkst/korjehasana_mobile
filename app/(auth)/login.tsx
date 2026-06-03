import React, { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Svg, { Path, Line } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useMutation } from '@tanstack/react-query';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { authApi } from '@/api';
import { useAuthStore } from '@/store/auth';
import { colors, radius, spacing } from '@/theme';
import { config } from '@/config';

function EyeIcon({ visible }: { visible: boolean }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={colors.textMuted} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <Path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
      {!visible ? <Line x1={3} y1={3} x2={21} y2={21} /> : null}
    </Svg>
  );
}

export default function LoginScreen() {
  const { t } = useTranslation();
  const setSession = useAuthStore((s) => s.setSession);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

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
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.brand}>
            <Image
              source={require('@/assets/logo.png')}
              style={styles.logo}
              resizeMode="contain"
            />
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
              <View style={styles.passwordWrapper}>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  style={[styles.input, styles.passwordInput]}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <Pressable
                  onPress={() => setShowPassword((v) => !v)}
                  style={styles.eyeButton}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                >
                  <EyeIcon visible={showPassword} />
                </Pressable>
              </View>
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
  scroll: { flexGrow: 1, padding: spacing.lg, justifyContent: 'center', paddingBottom: spacing.xxl },
  brand: { alignItems: 'center', marginBottom: spacing.xxl, gap: spacing.xs },
  logo: { width: 96, height: 96, marginBottom: spacing.sm },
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
  passwordWrapper: { position: 'relative', justifyContent: 'center' },
  passwordInput: { paddingRight: spacing.xxl },
  eyeButton: {
    position: 'absolute',
    right: spacing.base,
    height: '100%',
    justifyContent: 'center',
  },
  mockBanner: {
    marginTop: spacing.base,
    padding: spacing.sm,
    backgroundColor: colors.warningLight,
    borderRadius: radius.md,
    paddingHorizontal: spacing.base,
  },
});
