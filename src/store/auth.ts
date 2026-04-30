import { create } from 'zustand';
import { SECURE_KEYS, secureKv } from './secureKv';
import type { User } from '@/types/api';

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: User | null;
  hydrated: boolean;
  pinSet: boolean;
  unlocked: boolean;

  hydrate: () => Promise<void>;
  setSession: (params: { access: string; refresh: string; user: User }) => Promise<void>;
  setAccessToken: (access: string) => void;
  setPinHash: (hash: string) => Promise<void>;
  unlock: () => void;
  lock: () => void;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: null,
  refreshToken: null,
  user: null,
  hydrated: false,
  pinSet: false,
  unlocked: false,

  async hydrate() {
    const [refresh, pinHash, userJson] = await Promise.all([
      secureKv.get(SECURE_KEYS.refreshToken),
      secureKv.get(SECURE_KEYS.pinHash),
      secureKv.get(SECURE_KEYS.user),
    ]);
    set({
      refreshToken: refresh,
      pinSet: !!pinHash,
      user: userJson ? (JSON.parse(userJson) as User) : null,
      hydrated: true,
      unlocked: false,
    });
  },

  async setSession({ access, refresh, user }) {
    await Promise.all([
      secureKv.set(SECURE_KEYS.refreshToken, refresh),
      secureKv.set(SECURE_KEYS.user, JSON.stringify(user)),
    ]);
    set({ accessToken: access, refreshToken: refresh, user, unlocked: true });
  },

  setAccessToken(access) {
    set({ accessToken: access });
  },

  async setPinHash(hash) {
    await secureKv.set(SECURE_KEYS.pinHash, hash);
    set({ pinSet: true, unlocked: true });
  },

  unlock() {
    set({ unlocked: true });
  },

  lock() {
    set({ unlocked: false, accessToken: null });
  },

  async logout() {
    await Promise.all([
      secureKv.remove(SECURE_KEYS.refreshToken),
      secureKv.remove(SECURE_KEYS.pinHash),
      secureKv.remove(SECURE_KEYS.user),
    ]);
    set({
      accessToken: null,
      refreshToken: null,
      user: null,
      pinSet: false,
      unlocked: false,
    });
  },
}));

export async function verifyPin(pin: string): Promise<boolean> {
  const stored = await secureKv.get(SECURE_KEYS.pinHash);
  if (!stored) return false;
  return stored === simpleHashPin(pin);
}

export function simpleHashPin(pin: string): string {
  // NOTE: For v1 we use a simple obfuscation since SecureStore is already
  // encrypted at rest by the OS keystore. Replace with argon2/scrypt before GA
  // if threat model requires offline-attack resistance.
  let h = 5381;
  for (let i = 0; i < pin.length; i++) {
    h = (h * 33) ^ pin.charCodeAt(i);
  }
  return `v1$${(h >>> 0).toString(16)}$${pin.length}`;
}
