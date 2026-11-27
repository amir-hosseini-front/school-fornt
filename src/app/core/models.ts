export interface SchoolRef {
  id: number;
  name: string;
}

export interface AuthUser {
  id: number;
  name: string;
  mobile: string | null;
  email: string | null;
  school_id: number | null;
  school: SchoolRef | null;
  roles: string[];
  /** '*' یعنی همه مجوزها (مدیر کل) */
  permissions: string[];
}

export interface Paginated<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export const ROLE_LABELS: Record<string, string> = {
  'super-admin': 'مدیر کل سامانه',
  admin: 'مدیر',
  deputy: 'معاون',
  teacher: 'معلم',
  student: 'دانش‌آموز',
  guardian: 'ولی',
  accountant: 'حسابدار',
  counselor: 'مشاور',
};
