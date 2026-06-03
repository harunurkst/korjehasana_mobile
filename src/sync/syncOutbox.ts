import { isAxiosError } from 'axios';
import { api } from '@/api/client';
import { queryClient } from '@/store/queryClient';
import { useOutboxStore } from './outbox';
import type { OutboxAction } from './types';

const ENDPOINT: Record<OutboxAction['kind'], string> = {
  deposit: '/transaction/deposit/',
  withdraw: '/transaction/withdraw/',
  installment: '/transaction/loan-installment/',
  'loan-disbursement': '/transaction/loan-disbursement/',
};

// Errors that mean "this action is already on the server" — drop from queue.
// We rely on natural-key dedupe (deposit triple, installment unique_together,
// loan active-loan check) since the backend doesn't honour Idempotency-Key.
const DUPLICATE_HINTS = [
  'ইতিমধ্যে জমা',
  'ইতিমধ্যে',
  'duplicate',
  'already',
  'already exists',
  'চলমান কর্জ',
];

let running = false;

export async function syncOutbox(): Promise<void> {
  if (running) return;
  running = true;
  try {
    while (true) {
      const next = useOutboxStore
        .getState()
        .actions.find((a) => a.status === 'pending');
      if (!next) break;

      await useOutboxStore.getState().setStatus(next.id, 'syncing');
      await useOutboxStore.getState().incrementAttempt(next.id);

      try {
        await api.post(ENDPOINT[next.kind], next.payload, {
          headers: { 'Idempotency-Key': next.id },
        });
        await useOutboxStore.getState().remove(next.id);
        invalidateForKind(next);
      } catch (err) {
        if (isNetworkError(err)) {
          // Stop the drain and wait for the next reconnect; leave as pending.
          await useOutboxStore.getState().setStatus(next.id, 'pending');
          break;
        }
        if (isDuplicateError(err)) {
          // Server already has this — treat as success.
          await useOutboxStore.getState().remove(next.id);
          invalidateForKind(next);
          continue;
        }
        const status = (err as any)?.response?.status;
        if (typeof status === 'number' && status >= 400 && status < 500) {
          // 4xx other than dupe → bad data, don't keep retrying.
          await useOutboxStore
            .getState()
            .setStatus(next.id, 'failed', extractErrorMessage(err));
          continue;
        }
        // 5xx / unknown → leave pending and stop the drain so we retry later.
        await useOutboxStore.getState().setStatus(next.id, 'pending', extractErrorMessage(err));
        break;
      }
    }
  } finally {
    running = false;
  }
}

function isNetworkError(err: unknown): boolean {
  if (!isAxiosError(err)) return false;
  if (err.code === 'ECONNABORTED') return true;
  if (err.code === 'ERR_NETWORK') return true;
  return !err.response; // no response = network/transport problem
}

function isDuplicateError(err: unknown): boolean {
  if (!isAxiosError(err) || !err.response) return false;
  if (err.response.status !== 400) return false;
  const data = err.response.data;
  const msg = typeof data === 'string'
    ? data
    : typeof data === 'object' && data
      ? JSON.stringify(data)
      : '';
  return DUPLICATE_HINTS.some((h) => msg.toLowerCase().includes(h.toLowerCase()));
}

function extractErrorMessage(err: unknown): string {
  if (isAxiosError(err)) {
    const data = err.response?.data as any;
    if (typeof data === 'string') return data;
    if (data?.detail) return String(data.detail);
    return err.message;
  }
  return String(err);
}

function invalidateForKind(action: OutboxAction) {
  queryClient.invalidateQueries({ queryKey: ['branch-summary'] });
  queryClient.invalidateQueries({ queryKey: ['member', action.memberId] });
  queryClient.invalidateQueries({ queryKey: ['members'] });
  if (action.kind === 'loan-disbursement' || action.kind === 'installment') {
    queryClient.invalidateQueries({ queryKey: ['loans'] });
  }
}
