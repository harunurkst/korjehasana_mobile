import { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Stack, SplashScreen, useRouter, useSegments } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { QueryClientProvider } from '@tanstack/react-query';
import '@/i18n';
import { queryClient } from '@/store/queryClient';
import { useAuthStore } from '@/store/auth';
import { useAppFonts } from '@/hooks/useAppFonts';
import { setupSync } from '@/sync/setupSync';
import { colors } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {
  /* ignore */
});

export default function RootLayout() {
  const { loaded: fontsLoaded } = useAppFonts();
  const hydrated = useAuthStore((s) => s.hydrated);
  const hydrate = useAuthStore((s) => s.hydrate);

  useEffect(() => {
    void hydrate();
    setupSync();
  }, [hydrate]);

  useEffect(() => {
    if (fontsLoaded && hydrated) {
      SplashScreen.hideAsync().catch(() => {
        /* ignore */
      });
    }
  }, [fontsLoaded, hydrated]);

  if (!fontsLoaded || !hydrated) {
    return (
      <View
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary }}
      >
        <ActivityIndicator color={colors.textOnPrimary} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar style="light" />
          <AuthGate />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(app)" />
          </Stack>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function AuthGate() {
  const router = useRouter();
  const segments = useSegments();
  const { user, refreshToken, pinSet, unlocked } = useAuthStore();

  useEffect(() => {
    const segs = segments as readonly string[];
    const inAuth = segs[0] === '(auth)';
    const authScreen = segs[1];

    // Not logged in: must be in auth group on the login screen
    if (!user || !refreshToken) {
      if (!inAuth || authScreen !== 'login') router.replace('/(auth)/login');
      return;
    }

    // Logged in but no PIN: send to PIN setup
    if (!pinSet) {
      if (authScreen !== 'pin-setup') router.replace('/(auth)/pin-setup');
      return;
    }

    // Logged in, PIN set, but locked: send to unlock
    if (!unlocked) {
      if (authScreen !== 'pin-unlock') router.replace('/(auth)/pin-unlock');
      return;
    }

    // Fully authenticated: leave auth group if still there
    if (inAuth) router.replace('/(app)/(tabs)');
  }, [user, refreshToken, pinSet, unlocked, segments, router]);

  return null;
}
