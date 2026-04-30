import { api } from '../client';
import type {
  CategoryKind,
  FinanceSummary,
  FinanceTransaction,
  TransactionCategory,
} from '@/types/api';

export async function listCategories(kind?: CategoryKind): Promise<TransactionCategory[]> {
  const { data } = await api.get<TransactionCategory[]>('/transaction/transaction-category-list/', {
    params: kind ? { kind } : undefined,
  });
  return data;
}

export async function listIncome(): Promise<FinanceTransaction[]> {
  const { data } = await api.get<FinanceTransaction[]>('/transaction/income/');
  return data;
}

export async function listExpense(): Promise<FinanceTransaction[]> {
  const { data } = await api.get<FinanceTransaction[]>('/transaction/expense/');
  return data;
}

export async function postIncome(payload: {
  category: number;
  amount: number;
  date: string;
  remark?: string;
}): Promise<FinanceTransaction> {
  const { data } = await api.post<FinanceTransaction>('/transaction/income/', payload);
  return data;
}

export async function postExpense(payload: {
  category: number;
  amount: number;
  date: string;
  remark?: string;
}): Promise<FinanceTransaction> {
  const { data } = await api.post<FinanceTransaction>('/transaction/expense/', payload);
  return data;
}

export async function getFinanceSummary(): Promise<FinanceSummary> {
  const { data } = await api.get<FinanceSummary>('/transaction/finance-summary/');
  return data;
}
