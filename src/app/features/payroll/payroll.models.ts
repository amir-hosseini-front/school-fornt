export interface ContractItem {
  id: number;
  type: 'allowance' | 'deduction';
  title: string;
  amount: number;
}

export interface Contract {
  id: number;
  staff_id: number;
  pay_type: 'monthly' | 'hourly';
  base_salary: number;
  hourly_rate: number;
  overtime_rate: number | null;
  insurance_percent: number;
  tax_percent: number;
  starts_on: string;
  ends_on: string | null;
  is_active: boolean;
  notes: string | null;
  items: ContractItem[];
  staff?: { id: number; full_name: string; personnel_code: string };
}

export interface Payslip {
  id: number;
  staff_id: number;
  jalali_year: number;
  jalali_month: number;
  status: 'draft' | 'final' | 'paid';
  pay_type: 'monthly' | 'hourly';
  base_salary: number;
  hourly_rate: number;
  overtime_rate: number | null;
  insurance_percent: number;
  tax_percent: number;
  month_days: number;
  items: { type: 'allowance' | 'deduction'; title: string; amount: number }[];
  worked_hours: number;
  overtime_hours: number;
  unpaid_leave_days: number;
  extra_allowance: number;
  extra_deduction: number;
  base_amount: number;
  allowances_total: number;
  overtime_amount: number;
  unpaid_deduction: number;
  gross: number;
  insurance: number;
  tax: number;
  deductions_total: number;
  net: number;
  notes: string | null;
  finalized_at: string | null;
  paid_at: string | null;
  staff?: { id: number; full_name: string; personnel_code: string; job_title: string | null; national_id: string | null };
}

export const PAY_TYPE_LABELS: Record<string, string> = { monthly: 'حقوق ماهانه', hourly: 'حق‌التدریس (ساعتی)' };
export const PAYSLIP_STATUS_LABELS: Record<string, string> = { draft: 'پیش‌نویس', final: 'نهایی‌شده', paid: 'پرداخت‌شده' };

export function payslipStatusClass(status: string): string {
  return status === 'paid'
    ? 'badge badge-ok'
    : status === 'final'
      ? 'badge bg-sky-100 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300'
      : 'badge bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300';
}
