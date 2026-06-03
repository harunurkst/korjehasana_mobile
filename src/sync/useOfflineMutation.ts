import { isAxiosError } from 'axios';
import { useState } from 'react';
import { api } from '@/api/client';
import { useOutboxStore } from './outbox';
import { syncOutbox } from './syncOutbox';
import type {
  DepositAction,
  InstallmentAction,
  LoanDisbursementAction,
  OutboxAction,
  WithdrawAction,
} from './types';

export type SubmitResult = { offline: boolean };

const ENDPOINT: Record<OutboxAction['kind'], string> = {
  deposit: '/transaction/deposit/',
  withdraw: '/transaction/withdraw/',
  installment: '/transaction/loan-installment/',
  'loan-disbursement': '/transaction/loan-disbursement/',
};

type EnqueueInput =
  | Omit<DepositAction, 'id' | 'attempts' | 'status' | 'createdAt'>
  | Omit<WithdrawAction, 'id' | 'attempts' | 'status' | 'createdAt'>
  | Omit<InstallmentAction, 'id' | 'attempts' | 'status' | 'createdAt'>
  | Omit<LoanDisbursementAction, 'id' | 'attempts' | 'status' | 'createdAt'>;

/**
 * Try to POST immediately. On network failure, enqueue to the outbox so the
 * sync worker can replay when connectivity returns. 4xx errors still bubble
 * up so the UI can show the validation message.
 */
export function useOfflineMutation() {
  const enqueue = useOutboxStore((s) => s.enqueue);
  const [isPending, setPending] = useState(false);

  const submit = async (input: EnqueueInput): Promise<SubmitResult> => {
    setPending(true);
    // Pre-create the action so we can use its id as the Idempotency-Key
    // regardless of which path (direct or queued) succeeds.
    const action = await enqueue(input);
    try {
      await api.post(ENDPOINT[action.kind], action.payload as any, {
        headers: { 'Idempotency-Key': action.id },
      });
      await useOutboxStore.getState().remove(action.id);
      return { offline: false };
    } catch (err) {
      if (isNetworkError(err)) {
        // Leave it in the outbox for the sync worker. Kick off a sync attempt
        // in case the network just came back during this call.
        void syncOutbox();
        return { offline: true };
      }
      // Non-network failure — drop from outbox and propagate so the UI can
      // surface the validation error like before.
      await useOutboxStore.getState().remove(action.id);
      throw err;
    } finally {
      setPending(false);
    }
  };

  return { submit, isPending };
}

function isNetworkError(err: unknown): boolean {
  if (!isAxiosError(err)) return false;
  if (err.code === 'ECONNABORTED' || err.code === 'ERR_NETWORK') return true;
  return !err.response;
}
