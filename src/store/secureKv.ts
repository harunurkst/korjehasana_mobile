import * as SecureStore from 'expo-secure-store';

export const secureKv = {
  async get(key: string): Promise<string | null> {
    return SecureStore.getItemAsync(key);
  },
  async set(key: string, value: string): Promise<void> {
    await SecureStore.setItemAsync(key, value);
  },
  async remove(key: string): Promise<void> {
    await SecureStore.deleteItemAsync(key);
  },
};

export const SECURE_KEYS = {
  refreshToken: 'kh.refreshToken',
  pinHash: 'kh.pinHash',
  user: 'kh.user',
} as const;
