import { faMoney } from '../../shared/jalali';

export type Row = Record<string, any>;

export interface ChartSpec {
  type: 'line' | 'bar';
  labels: string[];
  series: { name: string; values: (number | null)[] }[];
  max?: number;
}

export const FREQ_LABELS: Record<string, string> = { daily: 'روزانه', weekly: 'هفتگی', monthly: 'ماهانه' };
export const WEEKDAY_LABELS: Record<number, string> = { 1: 'دوشنبه', 2: 'سه‌شنبه', 3: 'چهارشنبه', 4: 'پنجشنبه', 5: 'جمعه', 6: 'شنبه', 7: 'یکشنبه' };
export const KPI_STATUS_LABELS: Record<string, string> = { ok: 'مطلوب', warn: 'هشدار', bad: 'نامطلوب', unknown: 'بدون داده' };
export const JALALI_MONTH_NAMES = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];

const num = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 });
const dateFmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
const dateTimeFmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });

export function fmtDate(v: string | null | undefined): string {
  if (!v) return '—';
  const d = new Date(v.length === 10 ? `${v}T00:00:00Z` : v);
  return isNaN(d.getTime()) ? '—' : dateFmt.format(d);
}

export function fmtDateTime(v: string | null | undefined): string {
  if (!v) return '—';
  const d = new Date(v);
  return isNaN(d.getTime()) ? '—' : dateTimeFmt.format(d);
}

/** قالب‌بندی مقدار یک ستون بر اساس نوع */
export function fmtValue(type: string, v: unknown): string {
  if (v === null || v === undefined || v === '') return '—';
  switch (type) {
    case 'percent': return num.format(Number(v)) + '٪';
    case 'money': return faMoney(Number(v) as number);
    case 'number': return typeof v === 'number' || /^-?\d+(\.\d+)?$/.test(String(v)) ? num.format(Number(v)) : String(v);
    case 'date': return fmtDate(String(v));
    default: return String(v);
  }
}

export function kpiBadge(status: string): string {
  switch (status) {
    case 'ok': return 'badge badge-ok';
    case 'warn': return 'badge badge-warn';
    case 'bad': return 'badge badge-danger';
    default: return 'badge';
  }
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
