export type DailyStatus = 'present' | 'late' | 'excused' | 'unexcused';

export const DAILY_LABELS: Record<DailyStatus, string> = {
  present: 'حاضر',
  late: 'تأخیر',
  excused: 'غیبت موجه',
  unexcused: 'غیبت غیرموجه',
};
export const DAILY_STATUSES: DailyStatus[] = ['present', 'late', 'excused', 'unexcused'];

export function dailyBadgeClass(status: string): string {
  switch (status) {
    case 'present':
      return 'badge badge-ok';
    case 'late':
      return 'badge bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300';
    case 'excused':
      return 'badge bg-sky-100 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300';
    default:
      return 'badge bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300';
  }
}

export function dailyActiveClass(status: DailyStatus): string {
  switch (status) {
    case 'present':
      return 'border-brand-600 bg-brand-600 text-white dark:border-brand-500 dark:bg-brand-500 dark:text-slate-950';
    case 'late':
      return 'border-amber-500 bg-amber-500 text-white';
    case 'excused':
      return 'border-sky-600 bg-sky-600 text-white';
    default:
      return 'border-red-600 bg-red-600 text-white';
  }
}

export interface SheetRecord {
  id?: number;
  status: DailyStatus;
  arrival_time: string | null;
  departure_time: string | null;
  late_minutes: number | null;
  early_leave: boolean;
  reason: string | null;
}

export interface SheetRow {
  key: number;
  name: string;
  code: string;
  photo: string | null;
  recordId: number | null;
  status: DailyStatus;
  late_minutes: number | null;
  arrival_time: string | null;
  early_leave: boolean;
  departure_time: string | null;
  reason: string;
  request: { id: number; reason: string } | null;
  leave: { type: string; minutes: number | null } | null;
}

export interface AttendanceRecord {
  id: number;
  attendance_date: string;
  status: DailyStatus;
  arrival_time: string | null;
  late_minutes: number | null;
  early_leave: boolean;
  departure_time: string | null;
  reason: string | null;
}

export interface AbsenceRequest {
  id: number;
  student_id: number;
  from_date: string;
  to_date: string;
  reason: string;
  channel: string;
  status: string;
  student?: { id: number; full_name: string; student_code: string };
}

export interface AttAttachment {
  id: number;
  original_name: string;
  size: number;
}

export const CHANNEL_LABELS: Record<string, string> = { school: 'ثبت در مدرسه', phone: 'تماس تلفنی', parent_portal: 'پنل والدین' };
export const REQUEST_STATUS_LABELS: Record<string, string> = { pending: 'در انتظار', approved: 'تأیید شده', rejected: 'رد شده' };
export const ALERT_REASON_LABELS: Record<string, string> = {
  consecutive: 'غیبت متوالی',
  unexcused: 'غیبت غیرموجه زیاد',
  late: 'تأخیر زیاد',
};

export const percentClass = percentBadge;

export function percentBadge(p: number | null): string {
  if (p === null) return 'badge';
  if (p >= 90) return 'badge badge-ok';
  if (p >= 80) return 'badge bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300';
  return 'badge bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300';
}
