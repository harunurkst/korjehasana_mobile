import { api } from '../client';
import type {
  DepositPayload,
  InstallmentPayload,
  LoanDisbursementPayload,
  WithdrawPayload,
  BulkItemResult,
} from '@/types/api';

export async function postDeposit(payload: DepositPayload): Promise<{ id: number }> {
  const { data } = await api.post<{ id: number }>('/transaction/deposit/', payload);
  return data;
}

export async function postWithdraw(payload: WithdrawPayload): Promise<{ id: number }> {
  const { data } = await api.post<{ id: number }>('/transaction/withdraw/', payload);
  return data;
}

export async function postInstallment(payload: InstallmentPayload): Promise<{ id: number }> {
  const { data } = await api.post<{ id: number }>('/transaction/loan-installment/', payload);
  return data;
}

export async function postLoanDisbursement(
  payload: LoanDisbursementPayload,
): Promise<{ id: number }> {
  const { data } = await api.post<{ id: number }>('/transaction/loan-disbursement/', payload);
  return data;
}

export async function postDepositBulk(payload: {
  date: string;
  items: { member: number; amount: number }[];
}): Promise<{ results: BulkItemResult[] }> {
  const { data } = await api.post<{ results: BulkItemResult[] }>(
    '/transaction/deposit-bulk/',
    payload,
  );
  return data;
}

export async function postInstallmentBulk(payload: {
  date: string;
  items: { loan: number; amount: number }[];
}): Promise<{ results: BulkItemResult[] }> {
  const { data } = await api.post<{ results: BulkItemResult[] }>(
    '/transaction/installment-bulk/',
    payload,
  );
  return data;
}
