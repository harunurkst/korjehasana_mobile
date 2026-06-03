import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import type { OutboxAction } from './types';
import { newIdempotencyKey } from '@/utils/idempotency';

const STORAGE_KEY = 'outbox:v1';

interface OutboxState {
  hydrated: boolean;
  actions: OutboxAction[];

  hydrate: () => Promise<void>;
  enqueue: (action: Omit<OutboxAction, 'id' | 'attempts' | 'status' | 'createdAt'>) => Promise<OutboxAction>;
  setStatus: (id: string, status: OutboxAction['status'], lastError?: string) => Promise<void>;
  incrementAttempt: (id: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  retryFailed: () => Promise<void>;
}

async function persist(actions: OutboxAction[]) {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(actions));
  } catch {
    // Storage failure is unrecoverable but the in-memory queue still works
    // for the rest of the session.
  }
}

export const useOutboxStore = create<OutboxState>((set, get) => ({
  hydrated: false,
  actions: [],

  async hydrate() {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const parsed: OutboxAction[] = raw ? JSON.parse(raw) : [];
      // Reset any actions left in 'syncing' state (they were interrupted)
      const cleaned = parsed.map((a) => (a.status === 'syncing' ? { ...a, status: 'pending' as const } : a));
      set({ actions: cleaned, hydrated: true });
    } catch {
      set({ actions: [], hydrated: true });
    }
  },

  async enqueue(partial) {
    const action = {
      ...partial,
      id: newIdempotencyKey(),
      attempts: 0,
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
    } as OutboxAction;
    const next = [...get().actions, action];
    set({ actions: next });
    await persist(next);
    return action;
  },

  async setStatus(id, status, lastError) {
    const next = get().actions.map((a) =>
      a.id === id ? { ...a, status, ...(lastError ? { lastError } : {}) } : a,
    );
    set({ actions: next });
    await persist(next);
  },

  async incrementAttempt(id) {
    const next = get().actions.map((a) => (a.id === id ? { ...a, attempts: a.attempts + 1 } : a));
    set({ actions: next });
    await persist(next);
  },

  async remove(id) {
    const next = get().actions.filter((a) => a.id !== id);
    set({ actions: next });
    await persist(next);
  },

  async retryFailed() {
    const next = get().actions.map((a) => (a.status === 'failed' ? { ...a, status: 'pending' as const, attempts: 0 } : a));
    set({ actions: next });
    await persist(next);
  },
}));

export function pendingCount(actions: OutboxAction[]) {
  return actions.filter((a) => a.status === 'pending' || a.status === 'syncing').length;
}

export function failedCount(actions: OutboxAction[]) {
  return actions.filter((a) => a.status === 'failed').length;
}
