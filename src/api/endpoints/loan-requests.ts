import { api } from '../client';
import type { LoanRequest, LoanRequestCreate } from '@/types/api';

export async function listLoanRequests(): Promise<LoanRequest[]> {
  const { data } = await api.get<LoanRequest[]>('/transaction/loan-request/');
  return data;
}

export async function createLoanRequest(payload: LoanRequestCreate): Promise<LoanRequest> {
  const { data } = await api.post<LoanRequest>('/transaction/loan-request/', payload);
  return data;
}

export async function updateLoanRequest(
  id: number,
  payload: Partial<LoanRequestCreate>,
): Promise<LoanRequest> {
  const { data } = await api.patch<LoanRequest>(`/transaction/loan-request/${id}/`, payload);
  return data;
}

export async function deleteLoanRequest(id: number): Promise<void> {
  await api.delete(`/transaction/loan-request/${id}/`);
}

export async function reorderLoanRequests(order: number[]): Promise<void> {
  await api.post('/transaction/loan-request/reorder/', { order });
}

export async function markLoanRequestDisbursed(id: number): Promise<void> {
  await api.post(`/transaction/loan-request/${id}/disburse/`);
}
