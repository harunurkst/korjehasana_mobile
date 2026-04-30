import React, { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Text } from '@/components/Text';
import { PinPad } from '@/components/PinPad';
import { useAuthStore, simpleHashPin } from '@/store/auth';
import { colors, spacing } from '@/theme';

type Step = 'create' | 'confirm';

export default function PinSetupScreen() {
  const { t } = useTranslation();
  const setPinHash = useAuthStore((s) => s.setPinHash);

  const [step, setStep] = useState<Step>('create');
  const [first, setFirst] = useState('');
  const [confirm, setConfirm] = useState('');
  const PIN_LENGTH = 4;

  const handleChange = (next: string) => {
    if (step === 'create') {
      setFirst(next);
      if (next.length === PIN_LENGTH) {
        setTimeout(() => setStep('confirm'), 150);
      }
    } else {
      setConfirm(next);
      if (next.length === PIN_LENGTH) {
        if (next === first) {
          void setPinHash(simpleHashPin(next));
        } else {
          Alert.alert(t('common.error'), t('auth.pinMismatch'));
          setFirst('');
          setConfirm('');
          setStep('create');
        }
      }
    }
  };

  const value = step === 'create' ? first : confirm;
  const title = step === 'create' ? t('auth.pinSetupTitle') : t('auth.pinConfirmTitle');
  const subtitle = step === 'create' ? t('auth.pinSetupSubtitle') : '';

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Text variant="h1" center>{title}</Text>
        {subtitle ? (
          <Text variant="body" color="textMuted" center style={{ marginTop: spacing.xs }}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={styles.padWrap}>
        <PinPad value={value} length={PIN_LENGTH} onChange={handleChange} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.xxl },
  padWrap: { flex: 1, justifyContent: 'center' },
});
