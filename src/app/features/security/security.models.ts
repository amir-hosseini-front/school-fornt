export type Row = Record<string, any>;

/** تبدیل ارقام لاتین به فارسی (مستقل از سایر ماژول‌ها) */
export function faDigits(v: number | string | null | undefined): string {
  return String(v ?? '').replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d]);
}

const dateTimeFmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });

export function fmtDateTime(v: string | null | undefined): string {
  if (!v) return '—';
  const d = new Date(String(v).replace(' ', 'T') + (/[zZ]|[+-]\d\d:?\d\d$/.test(String(v)) ? '' : 'Z'));
  return isNaN(d.getTime()) ? '—' : dateTimeFmt.format(d);
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function errMsg(e: any, fallback = 'خطایی رخ داد.'): string {
  return e?.error?.message ?? fallback;
}

export const LOGIN_STATUS: Record<string, string> = {
  success: 'ورود موفق', failed: 'ورود ناموفق', locked: 'مسدود (قفل)', unlock: 'بازشدن قفل', logout: 'خروج', '2fa_ok': 'تأیید دومرحله‌ای', '2fa_failed': 'کد دومرحله‌ای نادرست',
};
export const LOGIN_BADGE: Record<string, string> = {
  success: 'badge badge-ok', failed: 'badge badge-danger', locked: 'badge badge-danger', unlock: 'badge', logout: 'badge', '2fa_ok': 'badge badge-ok', '2fa_failed': 'badge badge-danger',
};

export const EVENT_LABELS: Record<string, string> = {
  'login.suspicious': 'ورود مشکوک', 'account.locked': 'قفل شدن حساب', 'password.changed': 'تغییر رمز', 'user.password_reset': 'بازنشانی رمز توسط مدیر',
  '2fa.enabled': 'فعال‌سازی دومرحله‌ای', '2fa.disabled': 'غیرفعال‌سازی دومرحله‌ای', '2fa.reset_by_admin': 'بازنشانی دومرحله‌ای توسط مدیر', '2fa.recovery_used': 'استفاده از کد بازیابی',
  'role.created': 'ساخت نقش', 'role.updated': 'ویرایش نقش', 'role.deleted': 'حذف نقش', 'role.reset': 'بازنشانی نقش', 'user.roles_changed': 'تغییر نقش کاربر',
  'user.unlocked': 'بازکردن قفل حساب', 'user.sessions_revoked': 'بستن نشست‌های کاربر', 'user.scopes_changed': 'تغییر محدودیت دسترسی',
  'session.revoked': 'بستن نشست', 'session.revoked_others': 'بستن سایر نشست‌ها', 'settings.updated': 'تغییر تنظیمات امنیتی',
  'backup.created': 'ساخت پشتیبان', 'backup.failed': 'شکست پشتیبان‌گیری', 'backup.downloaded': 'دانلود پشتیبان', 'backup.deleted': 'حذف پشتیبان', 'backup.restored': 'بازیابی پایگاه‌داده', 'backup.restore_failed': 'شکست بازیابی',
  'confidential.view': 'مشاهدهٔ پرونده محرمانه', 'confidential.denied': 'رد دسترسی به پرونده محرمانه', 'confidential.granted': 'صدور مجوز پرونده محرمانه', 'confidential.revoked': 'لغو مجوز پرونده محرمانه',
  'system.access': 'ورود مدیر سامانه به مدرسه', 'system.access_denied': 'رد ورود مدیر سامانه', 'support.granted': 'صدور مجوز مدیر سامانه', 'support.revoked': 'لغو مجوز مدیر سامانه',
  download: 'دانلود/خروجی', 'download.blocked': 'مسدود شدن دانلود', 'record.reverted': 'بازگردانی ویرایش رکورد', 'record.restored': 'بازیابی رکورد حذف‌شده', 'recovery.requested': 'درخواست بازیابی رمز', 'recovery.failed': 'کد بازیابی نادرست', 'password.recovered': 'بازیابی رمز با پیامک', 'scope.denied': 'رد دسترسی خارج از محدودهٔ کلاس/درس', 'consent.created': 'ساخت متن رضایت', 'consent.updated': 'ویرایش متن رضایت', 'consent.deleted': 'حذف متن رضایت', 'consent.accepted': 'پذیرش رضایت‌نامه',
};
export const SEVERITY_LABELS: Record<string, string> = { info: 'اطلاع', warning: 'هشدار', critical: 'بحرانی' };
export const SEVERITY_BADGE: Record<string, string> = { info: 'badge', warning: 'badge badge-warn', critical: 'badge badge-danger' };

export const SCOPE_LABELS: Record<string, string> = { classroom: 'کلاس‌ها', subject: 'درس‌ها', grade: 'پایه‌ها' };

export const FIELD_LABELS: Record<string, string> = {
  first_name: 'نام', last_name: 'نام خانوادگی', father_name: 'نام پدر', national_id: 'کد ملی', gender: 'جنسیت', birth_date: 'تاریخ تولد',
  birth_place: 'محل تولد', mobile: 'موبایل', phone: 'تلفن', email: 'ایمیل', address: 'نشانی', status: 'وضعیت', notes: 'یادداشت',
  student_code: 'کد دانش‌آموزی', file_number: 'شمارهٔ پرونده', field_of_study: 'رشته', current_grade_id: 'پایه', current_classroom_id: 'کلاس',
  enrolled_on: 'تاریخ ثبت‌نام', personnel_code: 'کد پرسنلی', staff_type: 'نوع کارمند', job_title: 'عنوان شغلی', employment_type: 'نوع استخدام',
  hired_on: 'تاریخ استخدام', job: 'شغل',
};
export const EVENT_VERSION: Record<string, string> = { created: 'ایجاد', updated: 'ویرایش', deleted: 'حذف' };
