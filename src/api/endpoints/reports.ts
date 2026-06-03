import { api } from '../client';
import type {
  BorrowerRow,
  BranchKpis,
  BranchSummary,
  LoanRow,
  MonthlyPoint,
  SaverRow,
} from '@/types/api';

export async function getBranchSummary(date?: string): Promise<BranchSummary> {
  const { data } = await api.get<BranchSummary>('/report/branch-summary/', {
    params: { date },
  });
  return data;
}

export async function getKpis(): Promise<BranchKpis> {
  const { data } = await api.get<BranchKpis>('/report/kpis/');
  return data;
}

export async function getMonthly(months = 6): Promise<MonthlyPoint[]> {
  const { data } = await api.get<MonthlyPoint[]>('/report/monthly/', {
    params: { months },
  });
  return data;
}

export async function getTopBorrowers(limit = 10): Promise<BorrowerRow[]> {
  const { data } = await api.get<BorrowerRow[]>('/report/top-borrowers/', {
    params: { limit },
  });
  return data;
}

export async function getTopSavers(limit = 10): Promise<SaverRow[]> {
  const { data } = await api.get<SaverRow[]>('/report/top-savers/', {
    params: { limit },
  });
  return data;
}

export async function getLoans(
  status: 'active' | 'overdue' | 'paid' | 'all' = 'active',
): Promise<LoanRow[]> {
  const { data } = await api.get<LoanRow[]>('/report/loans/', { params: { status } });
  return data;
}

export interface TeamStat {
  team_id: number;
  team_name: string;
  member_count: number;
  active_loan_count: number;
  total_savings: number;
  total_outstanding: number;
}

export async function getTeamStats(): Promise<TeamStat[]> {
  const { data } = await api.get<TeamStat[]>('/report/team-stats/');
  return data;
}
