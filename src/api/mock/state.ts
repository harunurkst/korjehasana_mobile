import type { FinanceTransaction, Member, Team, TransactionCategory } from '@/types/api';
import { buildSeed } from './seed';
import { todayIso } from '@/utils/dateFormat';

interface MutableState {
  teams: Team[];
  members: Member[];
  cashInHand: number;
  todayDeposit: number;
  todayInstallment: number;
  todayDisbursement: number;
  todayWithdraw: number;
  monthDeposit: number;
  monthInstallment: number;
  monthDisbursement: number;
  monthly: { month: string; disbursement: number; collection: number; collection_percent: number }[];
  categories: TransactionCategory[];
  finance: FinanceTransaction[];
  nextMemberId: number;
  nextTeamId: number;
  nextTxnId: number;
  nextLoanId: number;
  nextCategoryId: number;
  nextFinanceId: number;
}

function buildMonthlyHistory() {
  // Generate last 6 months of plausible data ending with current month
  const now = new Date();
  const points: MutableState['monthly'] = [];
  const seedDisburse = [85_000, 110_000, 60_000, 145_000, 130_000, 95_000];
  const seedCollect = [72_000, 88_000, 70_000, 115_000, 105_000, 80_000];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const disburse = seedDisburse[5 - i] ?? 0;
    const collect = seedCollect[5 - i] ?? 0;
    const pct = disburse > 0 ? Math.round((collect / disburse) * 100) : 0;
    points.push({ month: key, disbursement: disburse, collection: collect, collection_percent: Math.min(100, pct) });
  }
  return points;
}

function init(): MutableState {
  const { teams, members } = buildSeed();
  const categories: TransactionCategory[] = [
    { id: 1, name: 'ভর্তি ফি', kind: 'income' },
    { id: 2, name: 'দান', kind: 'income' },
    { id: 3, name: 'সদকা', kind: 'income' },
    { id: 4, name: 'অন্যান্য আয়', kind: 'income' },
    { id: 5, name: 'অফিস ভাড়া', kind: 'expense' },
    { id: 6, name: 'বিদ্যুৎ বিল', kind: 'expense' },
    { id: 7, name: 'বেতন', kind: 'expense' },
    { id: 8, name: 'কাগজপত্র', kind: 'expense' },
    { id: 9, name: 'যাতায়াত', kind: 'expense' },
    { id: 10, name: 'অন্যান্য ব্যয়', kind: 'expense' },
  ];
  const today = todayIso();
  const dayOffset = (n: number) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d.toISOString().slice(0, 10);
  };
  const finance: FinanceTransaction[] = [
    { id: 1, kind: 'income', category: categories[0]!, amount: 500, date: today, remark: 'মোঃ ফারুক ভর্তি ফি' },
    { id: 2, kind: 'income', category: categories[1]!, amount: 2_000, date: dayOffset(1) },
    { id: 3, kind: 'income', category: categories[2]!, amount: 1_500, date: dayOffset(3) },
    { id: 4, kind: 'expense', category: categories[4]!, amount: 8_000, date: dayOffset(2), remark: 'এপ্রিল মাসের অফিস ভাড়া' },
    { id: 5, kind: 'expense', category: categories[5]!, amount: 1_200, date: dayOffset(5) },
    { id: 6, kind: 'expense', category: categories[7]!, amount: 350, date: dayOffset(7), remark: 'রসিদ বই' },
  ];
  return {
    teams,
    members,
    cashInHand: 152_000,
    todayDeposit: 12_500,
    todayInstallment: 8_000,
    todayDisbursement: 0,
    todayWithdraw: 0,
    monthDeposit: 320_000,
    monthInstallment: 180_000,
    monthDisbursement: 250_000,
    monthly: buildMonthlyHistory(),
    categories,
    finance,
    nextMemberId: members.length + 1,
    nextTeamId: teams.length + 1,
    nextTxnId: 1_000,
    nextLoanId: 500,
    nextCategoryId: categories.length + 1,
    nextFinanceId: finance.length + 1,
  };
}

export const state: MutableState = init();

export function findMember(id: number): Member | undefined {
  return state.members.find((m) => m.id === id);
}

export function findLoanOwner(loanId: number): Member | undefined {
  return state.members.find((m) => m.active_loan?.id === loanId);
}

export function findTeam(id: number): Team | undefined {
  return state.teams.find((t) => t.id === id);
}
