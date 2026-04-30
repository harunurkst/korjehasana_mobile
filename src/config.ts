import Constants from 'expo-constants';

export const config = {
  apiUrl:
    process.env.EXPO_PUBLIC_API_URL ??
    (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl ??
    'https://korjehasana.com/api/v1',

  // Mock mode is OFF by default — the app talks to the real backend.
  // Set EXPO_PUBLIC_MOCK_MODE=1 (or any non-"0") in .env to use seeded UI data.
  mockMode: process.env.EXPO_PUBLIC_MOCK_MODE === '1',
};
