export type Role = 'ME' | 'BO' | 'CL' | 'OO' | 'OM';

export interface User {
  id: number;
  username: string;
  role: Role;
  branch: number | null;
  branch_name?: string | null;
  organization_name?: string | null;
  is_active: boolean;
  is_staff: boolean;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface LoginResponse extends AuthTokens {
  user: User;
}

export interface Team {
  id: number;
  name: string;
  address?: string | null;
  member_count?: number;
}

export interface ActiveLoan {
  id: number;
  amount: number;
  total_due: number;
  total_installment: number;
  installment_paid: number;
  monthly_installment: number;
}

export interface Member {
  id: number;
  serial_number: number;
  name: string;
  guardian_name?: string | null;
  mobile?: string | null;
  team: { id: number; name: string };
  savings_balance: number;
  active_loan: ActiveLoan | null;
}

export interface BranchSummary {
  date: string;
  cash_in_hand: number;
  today: {
    deposit_total: number;
    deposit_count: number;
    installment_total: number;
    installment_count: number;
    disbursement_total: number;
    disbursement_count: number;
    withdraw_total: number;
    withdraw_count: number;
  };
  month_to_date: {
    deposit_total: number;
    installment_total: number;
    disbursement_total: number;
  };
}

export interface DepositPayload {
  member: number;
  amount: number;
  date: string;
}

export interface WithdrawPayload {
  member: number;
  amount: number;
  date: string;
}

export interface InstallmentPayload {
  loan: number;
  amount: number;
  date: string;
}

export interface LoanDisbursementPayload {
  member: number;
  amount: number;
  total_installment: number;
  loan_reason?: number | null;
  date: string;
}

export interface BulkItemResult {
  member: number;
  status: 'ok' | 'error';
  id?: number;
  error?: string;
}

export interface MonthlyPoint {
  month: string;            // "2026-04"
  disbursement: number;
  collection: number;
  collection_percent: number;
}

export interface BranchKpis {
  total_members: number;
  active_members: number;
  active_loans_count: number;
  total_savings: number;
  total_outstanding_loan: number;
  total_disbursed_lifetime: number;
  total_collected_lifetime: number;
}

export interface MemberMini {
  id: number;
  name: string;
  guardian_name?: string | null;
  team_name: string;
  serial_number: number;
}

export interface BorrowerRow extends MemberMini {
  loan_amount: number;
  total_due: number;
  installment_paid: number;
  total_installment: number;
}

export interface SaverRow extends MemberMini {
  savings_balance: number;
}

export interface LoanRequest {
  id: number;
  member: number;
  member_name: string;
  member_serial: number;
  team_name: string;
  requested_amount: number;
  total_installment: number;
  loan_reason: number | null;
  loan_reason_name: string | null;
  note: string;
  position: number;
  status: 'pending' | 'disbursed' | 'cancelled';
  has_active_loan: boolean;
  created_at: string;
}

export interface LoanRequestCreate {
  member: number;
  requested_amount: number;
  total_installment: number;
  loan_reason?: number | null;
  note?: string;
}

export interface LoanRow {
  loan_id: number;
  member_id: number;
  name: string;
  guardian_name?: string | null;
  mobile?: string | null;
  team_name: string;
  serial_number: number;
  loan_amount: number;
  loan_date: string;
  final_due_date: string;
  weekly_installment: number;
  total_installment: number;
  installment_paid: number;
  total_paid: number;
  total_due: number;
  is_paid: boolean;
  weeks_overdue: number;
  amount_overdue: number;
  last_payment_date: string | null;
  days_since_last_payment: number | null;
  past_final_due_date: boolean;
}

export type CategoryKind = 'income' | 'expense';

export interface TransactionCategory {
  id: number;
  name: string;
  kind: CategoryKind;
}

export interface FinanceTransaction {
  id: number;
  kind: CategoryKind;
  category: TransactionCategory;
  amount: number;
  date: string;
  remark?: string | null;
}

export interface FinanceSummary {
  income_month: number;
  expense_month: number;
  income_today: number;
  expense_today: number;
}
