import type {
  DepositPayload,
  InstallmentPayload,
  LoanDisbursementPayload,
  WithdrawPayload,
} from '@/types/api';

export type OutboxKind = 'deposit' | 'withdraw' | 'installment' | 'loan-disbursement';

interface BaseAction<K extends OutboxKind, P> {
  id: string;            // uuid; doubles as Idempotency-Key
  kind: K;
  payload: P;
  createdAt: string;     // ISO
  attempts: number;
  status: 'pending' | 'syncing' | 'failed';
  lastError?: string;
  // Denormalized for the pending-list UI so we don't need to look up names
  memberId: number;
  memberName: string;
}

export type DepositAction = BaseAction<'deposit', DepositPayload>;
export type WithdrawAction = BaseAction<'withdraw', WithdrawPayload>;
export type InstallmentAction = BaseAction<'installment', InstallmentPayload>;
export type LoanDisbursementAction = BaseAction<'loan-disbursement', LoanDisbursementPayload>;

export type OutboxAction =
  | DepositAction
  | WithdrawAction
  | InstallmentAction
  | LoanDisbursementAction;
