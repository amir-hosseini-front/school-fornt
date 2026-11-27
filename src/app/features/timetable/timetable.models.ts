import { JALALI_MONTHS, faDigits, gregorianToJalali } from '../../shared/jalali';

export const DAY_NAMES = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];

export const EVENT_LABELS: Record<string, string> = {
  exam: 'امتحان',
  parent_meeting: 'جلسه اولیا',
  extracurricular: 'فوق‌برنامه',
  online_class: 'کلاس آنلاین',
  other: 'سایر',
};

export const HOLIDAY_KINDS: Record<string, string> = { official: 'تعطیل رسمی', school: 'تعطیلی مدرسه', class: 'تعطیلی کلاس' };

export interface Period {
  id: number;
  name: string;
  kind: 'lesson' | 'break';
  start_time: string;
  end_time: string;
}

export interface Ref {
  id: number | null;
  name: string | null;
}

export interface DayItem {
  kind: 'lesson' | 'event';
  // درس
  slot_id?: number | null;
  period_id?: number;
  period_name?: string | null;
  lesson_kind?: string;
  role?: 'owner' | 'substitute' | 'replaced';
  change?: { id: number; type: string; reason: string | null } | null;
  original?: { subject: Ref; staff: Ref; room: string | null } | null;
  // رویداد
  event_id?: number;
  event_type?: string;
  title?: string;
  notes?: string | null;
  grade_id?: number | null;
  // مشترک
  start: string | null;
  end: string | null;
  classroom: Ref | null;
  subject: Ref | null;
  staff: Ref | null;
  room: string | null;
  online_link: string | null;
  status: 'normal' | 'cancelled' | 'changed' | 'extra';
}

export interface DayView {
  date: string;
  weekday: number;
  holiday: { title: string; kind: string } | null;
  items: DayItem[];
}

export interface DaySummary {
  date: string;
  weekday: number;
  holiday: { title: string; kind: string } | null;
  lessons: number;
  changes: number;
  events: { type: string; title: string }[];
}

export interface ViewPayload<T = DayView> {
  from: string;
  to: string;
  periods: Period[];
  days: T[];
  who?: { type: 'student' | 'staff'; name: string | null };
}

export interface Slot {
  id: number;
  classroom_id: number;
  day: number;
  period_id: number;
  subject_id: number;
  staff_id: number;
  room: string | null;
  online_link: string | null;
  kind: string;
  note: string | null;
}

// ---------------------------------------------------------------- تاریخ

export function parseIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function toIso(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function addDays(iso: string, n: number): string {
  const d = parseIso(iso);
  d.setDate(d.getDate() + n);
  return toIso(d);
}

/** شنبه = 0 ... جمعه = 6 */
export function weekdayOf(iso: string): number {
  return (parseIso(iso).getDay() + 1) % 7;
}

export function weekStart(iso: string): string {
  return addDays(iso, -weekdayOf(iso));
}

export function jalaliLabel(iso: string, withYear = false): string {
  const d = parseIso(iso);
  const [jy, jm, jd] = gregorianToJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
  return `${faDigits(jd)} ${JALALI_MONTHS[jm - 1]}${withYear ? ' ' + faDigits(jy) : ''}`;
}

export function timeFa(t: string | null | undefined): string {
  return t ? faDigits(t) : '';
}

export function extractError(e: any, fallback: string): string {
  const errors = e?.error?.errors;
  if (errors) {
    const first = Object.values(errors)[0] as string[];
    if (first?.[0]) return first[0];
  }
  return e?.error?.message || fallback;
}
