import React, { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { PinPad } from '@/components/PinPad';
import { useAuthStore, verifyPin } from '@/store/auth';
import { colors, spacing } from '@/theme';

export default function PinUnlockScreen() {
  const { t } = useTranslation();
  const unlock = useAuthStore((s) => s.unlock);
  const logout = useAuthStore((s) => s.logout);
  const [pin, setPin] = useState('');
  const PIN_LENGTH = 4;

  const handleChange = async (next: string) => {
    setPin(next);
    if (next.length === PIN_LENGTH) {
      const ok = await verifyPin(next);
      if (ok) {
        unlock();
      } else {
        Alert.alert(t('common.error'), t('auth.pinWrong'));
        setPin('');
      }
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Text variant="h1" center>{t('auth.pinUnlockTitle')}</Text>
      </View>
      <View style={styles.padWrap}>
        <PinPad value={pin} length={PIN_LENGTH} onChange={handleChange} />
      </View>
      <View style={styles.footer}>
        <Button
          title={t('auth.logout')}
          variant="ghost"
          onPress={() => void logout()}
          fullWidth={false}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.xxl },
  padWrap: { flex: 1, justifyContent: 'center' },
  footer: { padding: spacing.lg, alignItems: 'center' },
});
