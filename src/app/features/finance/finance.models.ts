export interface FinancePlanItem {
  id?: number;
  title: string;
  kind: 'tuition' | 'registration' | 'service' | 'other';
  amount: number;
}

export interface FinancePlan {
  id: number;
  title: string;
  academic_year_id: number;
  grade: { id: number; name: string } | null;
  classroom: { id: number; name: string } | null;
  description: string | null;
  installment_count: number;
  first_due_date: string | null;
  is_active: boolean;
  total: number;
  items: FinancePlanItem[];
  assigned: number;
}

export interface FeeInstallmentRow {
  id: number;
  seq: number;
  title: string;
  amount: number;
  paid: number;
  remaining: number;
  due_date: string | null;
  status: 'pending' | 'partial' | 'paid' | 'overdue';
}

export interface FeePaymentRow {
  id: number;
  amount: number;
  method: string;
  reference: string | null;
  receipt_no: string;
  paid_at: string | null;
  status: string;
  note: string | null;
  refunded_at: string | null;
}

export interface FeeRow {
  id: number;
  title: string;
  student: { id: number; full_name: string; student_code: string; current_classroom_id?: number | null } | null;
  plan: { id: number; title: string } | null;
  total_amount: number;
  discount_amount: number;
  discount_reason?: string | null;
  payable: number;
  paid: number;
  balance: number;
  status: 'open' | 'settled' | 'canceled';
  installments?: FeeInstallmentRow[];
  payments?: FeePaymentRow[];
  next_due?: string | null;
}

export interface PaymentRow {
  id: number;
  amount: number;
  method: string;
  reference: string | null;
  receipt_no: string;
  paid_at: string | null;
  status: 'completed' | 'refunded';
  note: string | null;
  student?: { id: number; first_name: string; last_name: string; student_code: string };
  fee?: { id: number; title: string } | null;
}

export interface ReceiptPayload {
  receipt_no: string;
  amount: number;
  method: string;
  reference: string | null;
  paid_at: string | null;
  status: string;
  note: string | null;
  student: { full_name: string; student_code: string };
  fee: string | null;
  school: { id: number; name: string } | null;
}

export interface ExpenseRow {
  id: number;
  title: string;
  category: string;
  amount: number;
  spent_on: string;
  note: string | null;
}

export interface ReportOverview {
  range: { from: string; to: string };
  income: number;
  expenses: number;
  net: number;
  outstanding: number;
  debtors: number;
  by_method: { method: string; total: string; cnt: number }[];
  by_category: { category: string; total: string }[];
  series: { month: string; income: number; expense: number }[];
  top_debtors: { student: { id: number; full_name: string; student_code: string }; debt: number }[];
}

export interface MyFinance {
  students: { id: number; full_name: string; student_code: string; classroom?: string | null }[];
  student: { id: number; full_name: string; student_code: string; classroom: string | null };
  summary: { payable: number; paid: number; balance: number; overdue_count: number; next_due: string | null; next_amount: number | null };
  fees: FeeRow[];
  payments: FeePaymentRow[];
}

export const METHOD_LABELS: Record<string, string> = {
  cash: 'نقدی',
  pos: 'کارت‌خوان',
  online: 'آنلاین',
  other: 'دیگر',
};

export const INSTALLMENT_STATUS_LABELS: Record<string, string> = {
  pending: 'در انتظار',
  partial: 'پرداخت جزئی',
  paid: 'پرداخت‌شده',
  overdue: 'معوق',
};

export const FEE_STATUS_LABELS: Record<string, string> = {
  open: 'بدهکار',
  settled: 'تسویه‌شده',
  canceled: 'لغو‌شده',
};

export const EXPENSE_CATEGORY_LABELS: Record<string, string> = {
  rent: 'اجاره',
  salary: 'حقوق',
  maintenance: 'تعمیر و نگهداری',
  supplies: 'ملزومات',
  transport: 'حمل و نقل',
  other: 'سایر',
};

export const PLAN_ITEM_KIND_LABELS: Record<string, string> = {
  tuition: 'شهریه',
  registration: 'ثبت‌نام',
  service: 'خدمات',
  other: 'سایر',
};

export function financeBadgeClass(status: string): string {
  switch (status) {
    case 'paid':
    case 'settled':
    case 'completed':
      return 'badge badge-ok';
    case 'overdue':
    case 'canceled':
    case 'refunded':
      return 'badge badge-danger';
    case 'partial':
      return 'badge badge-warn';
    default:
      return 'badge';
  }
}
