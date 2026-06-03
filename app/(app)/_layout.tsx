import { Stack } from 'expo-router';
import { colors } from '@/theme';
import { fontFamily } from '@/theme/typography';

export default function AppLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.textOnPrimary,
        headerTitleStyle: { fontFamily: fontFamily.medium, fontSize: 18 },
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="deposit" options={{ title: 'সঞ্চয় জমা' }} />
      <Stack.Screen name="withdraw" options={{ title: 'উত্তোলন' }} />
      <Stack.Screen name="installment" options={{ title: 'কর্জ ফেরত' }} />
      <Stack.Screen name="loan-disbursement" options={{ title: 'কর্জ প্রদান' }} />
      <Stack.Screen name="loan-confirm" options={{ title: 'নিশ্চিত করুন' }} />
      <Stack.Screen name="meeting" options={{ title: 'মিটিং' }} />
      <Stack.Screen name="team/[id]" options={{ title: 'দল' }} />
      <Stack.Screen name="member/[id]" options={{ title: 'সদস্য' }} />
      <Stack.Screen name="add-member" options={{ title: 'সদস্য যোগ' }} />
      <Stack.Screen name="add-team" options={{ title: 'দল যোগ' }} />
      <Stack.Screen name="finance" options={{ title: 'আয়-ব্যয়' }} />
      <Stack.Screen name="add-finance" options={{ title: 'আয়-ব্যয় যোগ' }} />
      <Stack.Screen name="add-income" options={{ headerShown: false }} />
      <Stack.Screen name="add-expense" options={{ headerShown: false }} />
      <Stack.Screen name="change-password" options={{ title: 'পাসওয়ার্ড পরিবর্তন' }} />
    </Stack>
  );
}
