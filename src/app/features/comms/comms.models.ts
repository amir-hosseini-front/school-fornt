export const KIND_LABELS: Record<string, string> = { message: 'پیام', announcement: 'اطلاعیه رسمی', circular: 'بخشنامه' };

export const CATEGORY_LABELS: Record<string, string> = {
  general: 'عمومی', attendance: 'غیبت', grades: 'نمره', homework: 'تکلیف', schedule: 'تغییر برنامه',
  exam: 'امتحان', fee: 'شهریه', urgent: 'فوری', other: 'سایر',
};

export const CHANNEL_LABELS: Record<string, string> = { inapp: 'درون‌برنامه', sms: 'پیامک', email: 'ایمیل' };

export const STATUS_LABELS: Record<string, string> = {
  draft: 'پیش‌نویس', scheduled: 'زمان‌بندی‌شده', sent: 'ارسال شد', cancelled: 'لغو شد', pending: 'در صف', failed: 'ناموفق', skipped: 'رد شد',
};

export const TICKET_STATUS: Record<string, string> = { open: 'باز', in_progress: 'در حال بررسی', answered: 'پاسخ داده شد', closed: 'بسته' };
export const TICKET_CATEGORY: Record<string, string> = { academic: 'آموزشی', financial: 'مالی', attendance: 'حضور و غیاب', technical: 'فنی', other: 'سایر' };
export const PRIORITY: Record<string, string> = { low: 'کم', normal: 'معمولی', high: 'زیاد' };
export const MEETING_STATUS: Record<string, string> = { open: 'آزاد', booked: 'رزرو شده', done: 'برگزار شد', cancelled: 'لغو شد' };
export const QUESTION_TYPES: Record<string, string> = { rating: 'امتیاز ۱ تا ۵', choice: 'چندگزینه‌ای', yesno: 'بله/خیر', text: 'متنی' };

export interface Audience {
  type: 'school' | 'grade' | 'classroom' | 'students' | 'staff';
  grade_id?: number | null;
  classroom_id?: number | null;
  student_ids?: number[];
  who: ('students' | 'guardians' | 'staff')[];
}

export function extractError(e: any, fallback: string): string {
  const errors = e?.error?.errors;
  if (errors) {
    const first = Object.values(errors)[0] as string[];
    if (first?.[0]) return first[0];
  }
  return e?.error?.message || fallback;
}

/** متن‌های تاریخ/ساعت ISO سرور برای نمایش (برچسب شمسی در کامپوننت‌ها با pipe انجام می‌شود) */
export function dateOnly(v: string | null | undefined): string {
  return v ? String(v).slice(0, 10) : '';
}
