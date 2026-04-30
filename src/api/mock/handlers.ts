import { state, findMember, findLoanOwner, findTeam } from './state';
import { todayIso } from '@/utils/dateFormat';
import type {
  BorrowerRow,
  BranchKpis,
  BranchSummary,
  LoginResponse,
  Member,
  MonthlyPoint,
  SaverRow,
  Team,
  User,
} from '@/types/api';

interface Req {
  method: string;
  url: string;
  params?: Record<string, unknown>;
  data?: any;
}

interface Resp {
  status: number;
  data: unknown;
}

const MOCK_USER: User = {
  id: 1,
  username: 'রহিম শাখা',
  role: 'BO',
  branch: 1,
  branch_name: 'প্রধান শাখা',
  organization_name: 'আন-নূর কর্জে হাসানা',
  is_active: true,
  is_staff: false,
};

const FAKE_TOKEN = 'mock.access.token';
const FAKE_REFRESH = 'mock.refresh.token';

function ok(data: unknown, status = 200): Resp {
  return { status, data };
}
function err(status: number, body: unknown = { detail: 'mock error' }): Resp {
  return { status, data: body };
}

function matchPath(url: string, pattern: RegExp): RegExpMatchArray | null {
  return url.match(pattern);
}

export function handleMock(req: Req): Resp {
  const method = req.method.toUpperCase();
  const url = req.url.replace(/^https?:\/\/[^/]+/, '').replace(/^\/api\/v1/, '');

  // ---- AUTH ----
  if (method === 'POST' && url.startsWith('/auth/login')) {
    const body = req.data ?? {};
    if (!body.username || !body.password) return err(400, { detail: 'লগইন তথ্য দিন' });
    const u: User = { ...MOCK_USER, username: String(body.username) };
    const resp: LoginResponse = { access: FAKE_TOKEN, refresh: FAKE_REFRESH, user: u };
    return ok(resp);
  }
  if (method === 'POST' && url.startsWith('/auth/refresh')) {
    return ok({ access: FAKE_TOKEN, refresh: FAKE_REFRESH });
  }
  if (method === 'POST' && url.startsWith('/auth/logout')) {
    return ok({ detail: 'logged out' });
  }
  if (method === 'POST' && url.startsWith('/auth/password/change')) {
    return ok({ detail: 'পাসওয়ার্ড পরিবর্তন হয়েছে' });
  }
  if (method === 'GET' && url.startsWith('/auth/me')) {
    return ok(MOCK_USER);
  }

  // ---- ORGANIZATION ----
  if (method === 'GET' && url.startsWith('/organization/teams')) {
    return ok(state.teams);
  }
  if (method === 'POST' && url.startsWith('/organization/teams')) {
    const body = req.data ?? {};
    if (!body.name) return err(400, { name: ['দলের নাম দরকার'] });
    const team: Team = {
      id: state.nextTeamId++,
      name: body.name,
      address: body.address ?? null,
      member_count: 0,
    };
    state.teams.push(team);
    return ok(team, 201);
  }

  // ---- MEMBERS ----
  if (method === 'GET' && matchPath(url, /^\/peoples\/members\/(\d+)\/?$/)) {
    const id = Number(url.match(/\/peoples\/members\/(\d+)/)![1]);
    const m = findMember(id);
    if (!m) return err(404, { detail: 'সদস্য পাওয়া যায়নি' });
    return ok(m);
  }
  if (method === 'GET' && url.startsWith('/peoples/members')) {
    let list: Member[] = state.members;
    const team = req.params?.team ?? undefined;
    const hasActiveLoan = req.params?.has_active_loan;
    const q = (req.params?.q as string | undefined)?.toLowerCase().trim();
    if (team !== undefined && team !== null && team !== '') {
      const tid = Number(team);
      list = list.filter((m) => m.team.id === tid);
    }
    if (hasActiveLoan === true || hasActiveLoan === 'true') {
      list = list.filter((m) => !!m.active_loan);
    }
    if (q) {
      list = list.filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          (m.guardian_name ?? '').toLowerCase().includes(q) ||
          (m.mobile ?? '').includes(q),
      );
    }
    return ok(list);
  }
  if (method === 'POST' && url.startsWith('/peoples/members')) {
    const body = req.data ?? {};
    const team = findTeam(Number(body.team));
    if (!team) return err(400, { team: ['দল খুঁজে পাওয়া যায়নি'] });
    const dup = state.members.some(
      (m) => m.team.id === team.id && m.serial_number === Number(body.serial_number),
    );
    if (dup) return err(400, { serial_number: ['এই সিরিয়াল ইতিমধ্যে ব্যবহৃত'] });
    const m: Member = {
      id: state.nextMemberId++,
      serial_number: Number(body.serial_number),
      name: body.name,
      guardian_name: body.guardian_name ?? null,
      mobile: body.mobile ?? null,
      team: { id: team.id, name: team.name },
      savings_balance: 0,
      active_loan: null,
    };
    state.members.push(m);
    team.member_count = (team.member_count ?? 0) + 1;
    return ok(m, 201);
  }

  // ---- TRANSACTIONS ----
  if (method === 'POST' && url.startsWith('/transaction/deposit-bulk')) {
    const items: { member: number; amount: number }[] = req.data?.items ?? [];
    const results = items.map((item) => {
      const m = findMember(item.member);
      if (!m) return { member: item.member, status: 'error' as const, error: 'not found' };
      m.savings_balance += item.amount;
      state.cashInHand += item.amount;
      state.todayDeposit += item.amount;
      state.monthDeposit += item.amount;
      return { member: item.member, status: 'ok' as const, id: state.nextTxnId++ };
    });
    return ok({ results }, 201);
  }
  if (method === 'POST' && url.startsWith('/transaction/installment-bulk')) {
    const items: { loan: number; amount: number }[] = req.data?.items ?? [];
    const results = items.map((item) => {
      const owner = findLoanOwner(item.loan);
      if (!owner?.active_loan) {
        return { member: 0, status: 'error' as const, error: 'loan not found' };
      }
      const loan = owner.active_loan;
      loan.total_due = Math.max(0, loan.total_due - item.amount);
      loan.installment_paid += 1;
      if (loan.total_due === 0) owner.active_loan = null;
      state.cashInHand += item.amount;
      state.todayInstallment += item.amount;
      state.monthInstallment += item.amount;
      return { member: owner.id, status: 'ok' as const, id: state.nextTxnId++ };
    });
    return ok({ results }, 201);
  }
  if (method === 'POST' && url.startsWith('/transaction/deposit')) {
    const { member, amount } = req.data ?? {};
    const m = findMember(Number(member));
    if (!m) return err(400, { detail: 'সদস্য খুঁজে পাওয়া যায়নি' });
    if (!amount || amount <= 0) return err(400, { detail: 'পরিমাণ ভুল' });
    m.savings_balance += Number(amount);
    state.cashInHand += Number(amount);
    state.todayDeposit += Number(amount);
    state.monthDeposit += Number(amount);
    return ok({ id: state.nextTxnId++ }, 201);
  }
  if (method === 'POST' && url.startsWith('/transaction/loan-installment')) {
    const { loan, amount } = req.data ?? {};
    const owner = findLoanOwner(Number(loan));
    if (!owner?.active_loan) return err(400, { detail: 'কর্জ খুঁজে পাওয়া যায়নি' });
    const lo = owner.active_loan;
    if (amount > lo.total_due) {
      return err(400, { detail: 'অতিরিক্ত পরিমাণ' });
    }
    lo.total_due -= Number(amount);
    lo.installment_paid += 1;
    if (lo.total_due <= 0) owner.active_loan = null;
    state.cashInHand += Number(amount);
    state.todayInstallment += Number(amount);
    state.monthInstallment += Number(amount);
    return ok({ id: state.nextTxnId++ }, 201);
  }
  if (method === 'POST' && url.startsWith('/transaction/loan-disbursement')) {
    const { member, amount, total_installment, date } = req.data ?? {};
    const m = findMember(Number(member));
    if (!m) return err(400, { detail: 'সদস্য খুঁজে পাওয়া যায়নি' });
    if (m.active_loan) {
      return err(400, { detail: 'এই সদস্যের চলমান কর্জ আছে' });
    }
    const ti = Number(total_installment) || 24;
    m.active_loan = {
      id: state.nextLoanId++,
      amount: Number(amount),
      total_due: Number(amount),
      total_installment: ti,
      installment_paid: 0,
      monthly_installment: Math.round(Number(amount) / ti),
    };
    state.cashInHand -= Number(amount);
    state.todayDisbursement += Number(amount);
    state.monthDisbursement += Number(amount);
    return ok({ id: state.nextTxnId++ }, 201);
  }
  if (method === 'POST' && url.startsWith('/transaction/withdraw')) {
    const { amount } = req.data ?? {};
    state.cashInHand -= Number(amount);
    state.todayWithdraw += Number(amount);
    return ok({ id: state.nextTxnId++ }, 201);
  }

  // ---- INCOME / EXPENSE ----
  if (method === 'GET' && url.startsWith('/transaction/transaction-category-list')) {
    const kind = req.params?.kind as string | undefined;
    const list = kind ? state.categories.filter((c) => c.kind === kind) : state.categories;
    return ok(list);
  }
  if (method === 'GET' && url.startsWith('/transaction/income')) {
    const list = state.finance
      .filter((f) => f.kind === 'income')
      .sort((a, b) => b.date.localeCompare(a.date));
    return ok(list);
  }
  if (method === 'GET' && url.startsWith('/transaction/expense')) {
    const list = state.finance
      .filter((f) => f.kind === 'expense')
      .sort((a, b) => b.date.localeCompare(a.date));
    return ok(list);
  }
  if (method === 'POST' && url.startsWith('/transaction/income')) {
    const body = req.data ?? {};
    const cat = state.categories.find((c) => c.id === Number(body.category) && c.kind === 'income');
    if (!cat) return err(400, { category: ['আয়ের খাত নির্বাচন করুন'] });
    if (!body.amount || Number(body.amount) <= 0) return err(400, { amount: ['পরিমাণ ভুল'] });
    const txn = {
      id: state.nextFinanceId++,
      kind: 'income' as const,
      category: cat,
      amount: Number(body.amount),
      date: body.date ?? todayIso(),
      remark: body.remark ?? null,
    };
    state.finance.push(txn);
    state.cashInHand += txn.amount;
    return ok(txn, 201);
  }
  if (method === 'POST' && url.startsWith('/transaction/expense')) {
    const body = req.data ?? {};
    const cat = state.categories.find((c) => c.id === Number(body.category) && c.kind === 'expense');
    if (!cat) return err(400, { category: ['ব্যয়ের খাত নির্বাচন করুন'] });
    if (!body.amount || Number(body.amount) <= 0) return err(400, { amount: ['পরিমাণ ভুল'] });
    const txn = {
      id: state.nextFinanceId++,
      kind: 'expense' as const,
      category: cat,
      amount: Number(body.amount),
      date: body.date ?? todayIso(),
      remark: body.remark ?? null,
    };
    state.finance.push(txn);
    state.cashInHand -= txn.amount;
    return ok(txn, 201);
  }
  if (method === 'GET' && url.startsWith('/transaction/finance-summary')) {
    const today = todayIso();
    const month = today.slice(0, 7); // "2026-04"
    let income_today = 0, expense_today = 0, income_month = 0, expense_month = 0;
    for (const f of state.finance) {
      const isMonth = f.date.startsWith(month);
      const isToday = f.date === today;
      if (f.kind === 'income') {
        if (isMonth) income_month += f.amount;
        if (isToday) income_today += f.amount;
      } else {
        if (isMonth) expense_month += f.amount;
        if (isToday) expense_today += f.amount;
      }
    }
    return ok({ income_today, expense_today, income_month, expense_month });
  }

  // ---- REPORTS ----
  if (method === 'GET' && url.startsWith('/report/monthly')) {
    const months = Number(req.params?.months ?? 6);
    const points: MonthlyPoint[] = state.monthly.slice(-months);
    return ok(points);
  }
  if (method === 'GET' && url.startsWith('/report/kpis')) {
    const activeMembers = state.members.length;
    const activeLoansList = state.members.filter((m) => m.active_loan);
    const totalSavings = state.members.reduce((sum, m) => sum + m.savings_balance, 0);
    const totalOutstanding = activeLoansList.reduce((sum, m) => sum + (m.active_loan?.total_due ?? 0), 0);
    const totalDisbursedLifetime = state.monthly.reduce((s, p) => s + p.disbursement, 0) + state.todayDisbursement;
    const totalCollectedLifetime = state.monthly.reduce((s, p) => s + p.collection, 0) + state.todayInstallment;
    const kpis: BranchKpis = {
      total_members: activeMembers,
      active_members: activeMembers,
      active_loans_count: activeLoansList.length,
      total_savings: totalSavings,
      total_outstanding_loan: totalOutstanding,
      total_disbursed_lifetime: totalDisbursedLifetime,
      total_collected_lifetime: totalCollectedLifetime,
    };
    return ok(kpis);
  }
  if (method === 'GET' && url.startsWith('/report/top-borrowers')) {
    const limit = Number(req.params?.limit ?? 10);
    const list: BorrowerRow[] = state.members
      .filter((m) => m.active_loan)
      .sort((a, b) => (b.active_loan!.total_due) - (a.active_loan!.total_due))
      .slice(0, limit)
      .map((m) => ({
        id: m.id,
        name: m.name,
        guardian_name: m.guardian_name,
        team_name: m.team.name,
        serial_number: m.serial_number,
        loan_amount: m.active_loan!.amount,
        total_due: m.active_loan!.total_due,
        installment_paid: m.active_loan!.installment_paid,
        total_installment: m.active_loan!.total_installment,
      }));
    return ok(list);
  }
  if (method === 'GET' && url.startsWith('/report/top-savers')) {
    const limit = Number(req.params?.limit ?? 10);
    const list: SaverRow[] = state.members
      .slice()
      .sort((a, b) => b.savings_balance - a.savings_balance)
      .slice(0, limit)
      .map((m) => ({
        id: m.id,
        name: m.name,
        guardian_name: m.guardian_name,
        team_name: m.team.name,
        serial_number: m.serial_number,
        savings_balance: m.savings_balance,
      }));
    return ok(list);
  }
  if (method === 'GET' && url.startsWith('/report/team-stats')) {
    const stats = state.teams.map((team) => {
      const teamMembers = state.members.filter((m) => m.team.id === team.id);
      const savings = teamMembers.reduce((s, m) => s + m.savings_balance, 0);
      const loans = teamMembers.filter((m) => m.active_loan);
      const outstanding = loans.reduce((s, m) => s + (m.active_loan?.total_due ?? 0), 0);
      return {
        team_id: team.id,
        team_name: team.name,
        member_count: teamMembers.length,
        active_loan_count: loans.length,
        total_savings: savings,
        total_outstanding: outstanding,
      };
    });
    return ok(stats);
  }
  if (method === 'GET' && url.startsWith('/report/branch-summary')) {
    const summary: BranchSummary = {
      date: (req.params?.date as string) ?? todayIso(),
      cash_in_hand: state.cashInHand,
      today: {
        deposit_total: state.todayDeposit,
        deposit_count: 0,
        installment_total: state.todayInstallment,
        installment_count: 0,
        disbursement_total: state.todayDisbursement,
        disbursement_count: 0,
        withdraw_total: state.todayWithdraw,
        withdraw_count: 0,
      },
      month_to_date: {
        deposit_total: state.monthDeposit,
        installment_total: state.monthInstallment,
        disbursement_total: state.monthDisbursement,
      },
    };
    return ok(summary);
  }

  return err(404, { detail: `Mock route not implemented: ${method} ${url}` });
}
