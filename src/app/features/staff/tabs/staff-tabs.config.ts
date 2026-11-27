import { FieldDef } from '../../../shared/crud.types';
import { LEVEL_LABELS, LEVEL_OPTIONS, Staff } from '../staff.models';

export interface ChildColumn {
  key: string;
  label: string;
  type?: 'text' | 'date';
  map?: Record<string, string>;
}

export interface ChildTabConfig {
  relation: 'qualifications' | 'responsibilities' | 'trainings';
  title: string;
  addLabel: string;
  empty: string;
  columns: ChildColumn[];
  fields: FieldDef[];
  items: (s: Staff) => any[];
}

export const QUALIFICATIONS_TAB: ChildTabConfig = {
  relation: 'qualifications',
  title: 'مدرک تحصیلی',
  addLabel: 'افزودن مدرک',
  empty: 'مدرکی ثبت نشده است.',
  columns: [
    { key: 'level', label: 'مقطع', map: LEVEL_LABELS },
    { key: 'field', label: 'رشته' },
    { key: 'institution', label: 'دانشگاه / مؤسسه' },
    { key: 'graduated_year', label: 'سال فارغ‌التحصیلی' },
  ],
  fields: [
    { key: 'level', label: 'مقطع', type: 'select', required: true, options: LEVEL_OPTIONS },
    { key: 'field', label: 'رشته', type: 'text' },
    { key: 'institution', label: 'دانشگاه / مؤسسه', type: 'text' },
    { key: 'graduated_year', label: 'سال فارغ‌التحصیلی (شمسی)', type: 'number', hint: 'مثلاً 1395' },
    { key: 'notes', label: 'توضیحات', type: 'textarea' },
  ],
  items: (s) => s.qualifications ?? [],
};

export const RESPONSIBILITIES_TAB: ChildTabConfig = {
  relation: 'responsibilities',
  title: 'مسئولیت',
  addLabel: 'افزودن مسئولیت',
  empty: 'مسئولیتی ثبت نشده است.',
  columns: [
    { key: 'title', label: 'عنوان' },
    { key: 'description', label: 'شرح وظایف' },
    { key: 'starts_on', label: 'از', type: 'date' },
    { key: 'ends_on', label: 'تا', type: 'date' },
  ],
  fields: [
    { key: 'title', label: 'عنوان مسئولیت (مثلاً سرپرست آزمایشگاه)', type: 'text', required: true, full: true },
    { key: 'description', label: 'شرح وظایف', type: 'textarea' },
    { key: 'starts_on', label: 'تاریخ شروع', type: 'date' },
    { key: 'ends_on', label: 'تاریخ پایان', type: 'date' },
  ],
  items: (s) => s.responsibilities ?? [],
};

export const TRAININGS_TAB: ChildTabConfig = {
  relation: 'trainings',
  title: 'دوره آموزشی',
  addLabel: 'افزودن دوره',
  empty: 'دوره‌ای ثبت نشده است.',
  columns: [
    { key: 'title', label: 'عنوان دوره' },
    { key: 'provider', label: 'برگزارکننده' },
    { key: 'hours', label: 'ساعت' },
    { key: 'completed_on', label: 'تاریخ پایان', type: 'date' },
    { key: 'certificate_no', label: 'شماره گواهی' },
  ],
  fields: [
    { key: 'title', label: 'عنوان دوره', type: 'text', required: true, full: true },
    { key: 'provider', label: 'برگزارکننده', type: 'text' },
    { key: 'hours', label: 'مدت (ساعت)', type: 'number' },
    { key: 'completed_on', label: 'تاریخ پایان دوره', type: 'date' },
    { key: 'certificate_no', label: 'شماره گواهی', type: 'text' },
    { key: 'notes', label: 'توضیحات', type: 'textarea' },
  ],
  items: (s) => s.trainings ?? [],
};
