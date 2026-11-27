export interface Option {
  value: any;
  label: string;
}

export interface FieldDef {
  key: string;
  label: string;
  type: 'text' | 'password' | 'textarea' | 'number' | 'date' | 'select' | 'checkbox';
  required?: boolean;
  default?: any;
  /** گزینه‌های ثابت برای select */
  options?: Option[];
  /** گزینه‌ها از API بارگذاری شوند */
  optionsFrom?: { endpoint: string; labelKey: string; labelFn?: (item: any) => string };
  /** تمام عرض فرم (در حالت دو ستونه) */
  full?: boolean;
  hint?: string;
}

export interface ColumnDef {
  key: string;
  label: string;
  /** مسیر تو در تو، مثلاً grade.name */
  path?: string;
  type?: 'text' | 'date' | 'bool' | 'badge' | 'money' | 'datetime';
  /** برای badge: نگاشت مقدار به برچسب */
  map?: Record<string, string>;
}

export interface CrudConfig {
  title: string; // عنوان صفحه (جمع)
  singular: string; // مفرد، برای دکمه‌ها
  endpoint: string; // مثلاً structure/grades
  managePermission: string;
  columns: ColumnDef[];
  fields: FieldDef[];
  searchable?: boolean;
}
