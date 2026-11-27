export interface Staff {
  id: number;
  personnel_code: string;
  qr_token: string;
  first_name: string;
  last_name: string;
  full_name: string;
  father_name: string | null;
  national_id: string | null;
  gender: 'male' | 'female';
  birth_date: string | null;
  birth_place: string | null;
  mobile: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  photo_url: string | null;
  staff_type: string;
  job_title: string | null;
  employment_type: string;
  hired_on: string | null;
  status: string;
  specialty: string | null;
  teaching_field: string | null;
  weekly_duty_hours: number | null;
  notes: string | null;
  qualifications?: any[];
  responsibilities?: any[];
  trainings?: any[];
  assignments?: Assignment[];
  leaves?: any[];
  account?: Account | null;
}

export interface Account {
  id: number;
  mobile: string | null;
  email: string | null;
  is_active: boolean;
  roles: string[];
}

export interface Assignment {
  id: number;
  academic_year_id: number;
  classroom_id: number;
  subject_id: number;
  weekly_hours: number;
  kind: 'regular' | 'extracurricular';
  academic_year?: { id: number; title: string };
  classroom?: { id: number; name: string };
  subject?: { id: number; name: string };
}

const opts = (m: Record<string, string>) => Object.entries(m).map(([value, label]) => ({ value, label }));

export const TYPE_LABELS: Record<string, string> = { teacher: 'معلم', admin: 'اداری', service: 'خدماتی', other: 'سایر' };
export const EMPLOYMENT_LABELS: Record<string, string> = { official: 'رسمی', temporary: 'پیمانی', contract: 'قراردادی', hourly: 'حق‌التدریس' };
export const STATUS_LABELS: Record<string, string> = { active: 'شاغل', on_leave: 'در مرخصی', left: 'ترک کار' };
export const LEVEL_LABELS: Record<string, string> = {
  diploma: 'دیپلم', associate: 'کاردانی', bachelor: 'کارشناسی', master: 'کارشناسی ارشد', phd: 'دکتری', other: 'سایر',
};
export const LEAVE_TYPE_LABELS: Record<string, string> = {
  annual: 'مرخصی استحقاقی', sick: 'مرخصی استعلاجی', unpaid: 'مرخصی بدون حقوق', mission: 'مأموریت', late: 'تأخیر', other: 'سایر',
};
export const LEAVE_STATUS_LABELS: Record<string, string> = { pending: 'در انتظار بررسی', approved: 'تأیید شده', rejected: 'رد شده' };
export const ASSIGN_KIND_LABELS: Record<string, string> = { regular: 'تدریس موظفی', extracurricular: 'فوق‌برنامه' };

export const TYPE_OPTIONS = opts(TYPE_LABELS);
export const EMPLOYMENT_OPTIONS = opts(EMPLOYMENT_LABELS);
export const STATUS_OPTIONS = opts(STATUS_LABELS);
export const LEVEL_OPTIONS = opts(LEVEL_LABELS);
export const LEAVE_TYPE_OPTIONS = opts(LEAVE_TYPE_LABELS);
export const LEAVE_STATUS_OPTIONS = opts(LEAVE_STATUS_LABELS);
export const ASSIGN_KIND_OPTIONS = opts(ASSIGN_KIND_LABELS);

export function staffStatusClass(status: string): string {
  return status === 'active'
    ? 'badge badge-ok'
    : status === 'left'
      ? 'badge bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300'
      : 'badge bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300';
}

export function leaveStatusClass(status: string): string {
  return status === 'approved'
    ? 'badge badge-ok'
    : status === 'rejected'
      ? 'badge bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300'
      : 'badge bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300';
}

export const STAFF_EVENT_LABELS: Record<string, string> = {
  created: 'ایجاد پرونده',
  updated: 'ویرایش مشخصات',
  deleted: 'حذف',
  photo_changed: 'تغییر عکس',
  account_created: 'ساخت حساب کاربری',
  account_updated: 'ویرایش حساب کاربری',
  assignment_added: 'افزودن تخصیص تدریس',
  assignment_deleted: 'حذف تخصیص تدریس',
  qualifications_added: 'افزودن مدرک تحصیلی',
  qualifications_updated: 'ویرایش مدرک تحصیلی',
  qualifications_deleted: 'حذف مدرک تحصیلی',
  responsibilities_added: 'افزودن مسئولیت',
  responsibilities_updated: 'ویرایش مسئولیت',
  responsibilities_deleted: 'حذف مسئولیت',
  trainings_added: 'افزودن دوره آموزشی',
  trainings_updated: 'ویرایش دوره آموزشی',
  trainings_deleted: 'حذف دوره آموزشی',
  leave_requested: 'ثبت درخواست مرخصی/مأموریت',
  leave_approved: 'تأیید درخواست',
  leave_rejected: 'رد درخواست',
  evaluation_added: 'ثبت ارزیابی عملکرد',
  evaluation_deleted: 'حذف ارزیابی عملکرد',
};

export const STAFF_FIELD_LABELS: Record<string, string> = {
  first_name: 'نام', last_name: 'نام خانوادگی', father_name: 'نام پدر', national_id: 'کد ملی',
  personnel_code: 'کد پرسنلی', gender: 'جنسیت', birth_date: 'تاریخ تولد', birth_place: 'محل تولد',
  mobile: 'موبایل', phone: 'تلفن', email: 'ایمیل', address: 'نشانی', staff_type: 'نوع کارمند',
  job_title: 'سمت', employment_type: 'نوع استخدام', hired_on: 'تاریخ استخدام', status: 'وضعیت',
  specialty: 'تخصص', teaching_field: 'رشته تدریس', weekly_duty_hours: 'ساعات موظفی هفتگی', notes: 'توضیحات',
  user_id: 'حساب کاربری',
};

export const MEETING_STATUS_LABELS: Record<string, string> = { planned: 'برنامه‌ریزی‌شده', held: 'برگزار شد', cancelled: 'لغو شد' };
export const MEETING_STATUS_OPTIONS = Object.entries(MEETING_STATUS_LABELS).map(([value, label]) => ({ value, label }));

export interface Meeting {
  id: number;
  title: string;
  date: string;
  start_time: string | null;
  location: string | null;
  agenda: string | null;
  minutes: string | null;
  status: string;
  attendees_count?: number;
  attendees?: { id: number; full_name: string; personnel_code: string; pivot: { attended: number | boolean } }[];
}

export interface Evaluation {
  id: number;
  evaluated_on: string;
  scores: Record<string, number>;
  overall_score: number;
  strengths: string | null;
  improvements: string | null;
  evaluator?: { id: number; name: string } | null;
  academic_year?: { id: number; title: string } | null;
}
