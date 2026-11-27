export interface Guardian {
  id: number;
  first_name: string;
  last_name: string;
  full_name: string;
  national_id: string | null;
  mobile: string | null;
  email: string | null;
  job: string | null;
  pivot?: {
    relation: string;
    is_primary: number | boolean;
    is_emergency: number | boolean;
    can_view_grades: number | boolean;
    can_view_attendance: number | boolean;
    can_pay: number | boolean;
    receive_sms: number | boolean;
  };
}

export interface Enrollment {
  id: number;
  academic_year_id: number;
  grade_id: number;
  classroom_id: number | null;
  status: string;
  previous_school: string | null;
  notes: string | null;
  academic_year?: { id: number; title: string };
  grade?: { id: number; name: string };
  classroom?: { id: number; name: string } | null;
}

export interface Student {
  id: number;
  student_code: string;
  file_number: string | null;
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
  address: string | null;
  photo_url: string | null;
  field_of_study: string | null;
  status: 'active' | 'transferred' | 'graduated' | 'dropped';
  current_grade_id: number | null;
  current_classroom_id: number | null;
  enrolled_on: string | null;
  notes: string | null;
  grade?: { id: number; name: string } | null;
  classroom?: { id: number; name: string } | null;
  guardians?: Guardian[];
  enrollments?: Enrollment[];
  subjects?: { id: number; name: string; pivot: { academic_year_id: number } }[];
}

export interface AuditEntry {
  id: number;
  event: string;
  diff: { old: Record<string, any>; new: Record<string, any> } | null;
  created_at: string;
  user?: { id: number; name: string } | null;
}

export const STATUS_LABELS: Record<string, string> = {
  active: 'فعال',
  transferred: 'انتقال‌یافته',
  graduated: 'فارغ‌التحصیل',
  dropped: 'ترک تحصیل',
};

export const STATUS_OPTIONS = Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label }));

export const GENDER_LABELS: Record<string, string> = { male: 'پسر', female: 'دختر' };
export const GENDER_OPTIONS = Object.entries(GENDER_LABELS).map(([value, label]) => ({ value, label }));

export const RELATION_LABELS: Record<string, string> = {
  father: 'پدر',
  mother: 'مادر',
  guardian: 'سرپرست',
  other: 'سایر',
};
export const RELATION_OPTIONS = Object.entries(RELATION_LABELS).map(([value, label]) => ({ value, label }));

export const ENROLLMENT_LABELS: Record<string, string> = {
  enrolled: 'ثبت‌نام',
  promoted: 'قبولی و ارتقا',
  repeated: 'تکرار پایه',
  transferred_in: 'انتقالی از مدرسه دیگر',
  transferred_out: 'انتقال به مدرسه دیگر',
  graduated: 'فارغ‌التحصیلی',
  dropped: 'ترک تحصیل',
};
export const ENROLLMENT_OPTIONS = Object.entries(ENROLLMENT_LABELS).map(([value, label]) => ({ value, label }));

export const EVENT_LABELS: Record<string, string> = {
  created: 'ایجاد پرونده',
  updated: 'ویرایش مشخصات',
  deleted: 'حذف',
  photo_changed: 'تغییر عکس',
  guardian_attached: 'افزودن ولی',
  guardian_detached: 'حذف ولی',
  guardian_access_changed: 'تغییر دسترسی ولی',
  enrollment_added: 'افزودن سابقه تحصیلی',
  enrollment_deleted: 'حذف سابقه تحصیلی',
  subjects_updated: 'تغییر درس‌های انتخابی',
  medical_updated: 'ویرایش اطلاعات پزشکی',
  account_created: 'ساخت حساب کاربری',
  account_updated: 'ویرایش حساب کاربری',
};

export const FIELD_LABELS: Record<string, string> = {
  first_name: 'نام',
  last_name: 'نام خانوادگی',
  father_name: 'نام پدر',
  national_id: 'کد ملی',
  student_code: 'کد دانش‌آموزی',
  file_number: 'شماره پرونده',
  gender: 'جنسیت',
  birth_date: 'تاریخ تولد',
  birth_place: 'محل تولد',
  mobile: 'موبایل',
  phone: 'تلفن',
  address: 'نشانی',
  field_of_study: 'رشته',
  status: 'وضعیت',
  current_grade_id: 'پایه',
  current_classroom_id: 'کلاس',
  enrolled_on: 'تاریخ ثبت‌نام',
  notes: 'توضیحات',
  user_id: 'حساب کاربری',
};

export function statusBadgeClass(status: string): string {
  switch (status) {
    case 'active':
      return 'badge badge-ok';
    case 'dropped':
      return 'badge bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300';
    default:
      return 'badge bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300';
  }
}
