import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards';
import { CrudConfig } from '../../shared/crud.types';

const VIEW = 'structure.view|structure.manage';
const MANAGE = 'structure.manage';

const academicYears: CrudConfig = {
  title: 'سال‌های تحصیلی',
  singular: 'سال تحصیلی',
  endpoint: 'structure/academic-years',
  managePermission: MANAGE,
  columns: [
    { key: 'title', label: 'عنوان' },
    { key: 'starts_on', label: 'شروع', type: 'date' },
    { key: 'ends_on', label: 'پایان', type: 'date' },
    { key: 'is_current', label: 'سال جاری', type: 'bool' },
  ],
  fields: [
    { key: 'title', label: 'عنوان (مثلاً ۱۴۰۵-۱۴۰۶)', type: 'text', required: true },
    { key: 'starts_on', label: 'تاریخ شروع', type: 'date', required: true },
    { key: 'ends_on', label: 'تاریخ پایان', type: 'date', required: true },
    { key: 'is_current', label: 'این سال تحصیلی، سال جاری است', type: 'checkbox' },
  ],
};

const terms: CrudConfig = {
  title: 'ترم‌ها',
  singular: 'ترم',
  endpoint: 'structure/terms',
  managePermission: MANAGE,
  columns: [
    { key: 'title', label: 'عنوان' },
    { key: 'academic_year', label: 'سال تحصیلی', path: 'academic_year.title' },
    { key: 'starts_on', label: 'شروع', type: 'date' },
    { key: 'ends_on', label: 'پایان', type: 'date' },
  ],
  fields: [
    { key: 'academic_year_id', label: 'سال تحصیلی', type: 'select', required: true, optionsFrom: { endpoint: 'structure/academic-years', labelKey: 'title' } },
    { key: 'title', label: 'عنوان (مثلاً نیم‌سال اول)', type: 'text', required: true },
    { key: 'starts_on', label: 'تاریخ شروع', type: 'date', required: true },
    { key: 'ends_on', label: 'تاریخ پایان', type: 'date', required: true },
  ],
};

const stages: CrudConfig = {
  title: 'مقاطع تحصیلی',
  singular: 'مقطع',
  endpoint: 'structure/stages',
  managePermission: MANAGE,
  columns: [
    { key: 'name', label: 'نام مقطع' },
    { key: 'sort_order', label: 'ترتیب' },
  ],
  fields: [
    { key: 'name', label: 'نام مقطع (مثلاً ابتدایی)', type: 'text', required: true },
    { key: 'sort_order', label: 'ترتیب نمایش', type: 'number', default: 0 },
  ],
};

const grades: CrudConfig = {
  title: 'پایه‌ها',
  singular: 'پایه',
  endpoint: 'structure/grades',
  managePermission: MANAGE,
  columns: [
    { key: 'name', label: 'نام پایه' },
    { key: 'stage', label: 'مقطع', path: 'stage.name' },
    { key: 'sort_order', label: 'ترتیب' },
  ],
  fields: [
    { key: 'stage_id', label: 'مقطع', type: 'select', required: true, optionsFrom: { endpoint: 'structure/stages', labelKey: 'name' } },
    { key: 'name', label: 'نام پایه (مثلاً پایه هفتم)', type: 'text', required: true },
    { key: 'sort_order', label: 'ترتیب نمایش', type: 'number', default: 0 },
  ],
};

const CLASS_TYPES = [
  { value: 'main', label: 'اصلی' },
  { value: 'remedial', label: 'جبرانی' },
  { value: 'private', label: 'خصوصی' },
  { value: 'extracurricular', label: 'فوق‌برنامه' },
];

const classrooms: CrudConfig = {
  title: 'کلاس‌ها',
  singular: 'کلاس',
  endpoint: 'structure/classrooms',
  managePermission: MANAGE,
  columns: [
    { key: 'name', label: 'نام کلاس' },
    { key: 'grade', label: 'پایه', path: 'grade.name' },
    { key: 'academic_year', label: 'سال تحصیلی', path: 'academic_year.title' },
    { key: 'type', label: 'نوع', type: 'badge', map: Object.fromEntries(CLASS_TYPES.map((t) => [t.value, t.label])) },
    { key: 'capacity', label: 'ظرفیت' },
    { key: 'is_active', label: 'فعال', type: 'bool' },
  ],
  fields: [
    { key: 'academic_year_id', label: 'سال تحصیلی', type: 'select', required: true, optionsFrom: { endpoint: 'structure/academic-years', labelKey: 'title' } },
    { key: 'grade_id', label: 'پایه', type: 'select', required: true, optionsFrom: { endpoint: 'structure/grades', labelKey: 'name' } },
    { key: 'name', label: 'نام کلاس (مثلاً ۷۰۱)', type: 'text', required: true },
    { key: 'type', label: 'نوع کلاس', type: 'select', required: true, default: 'main', options: CLASS_TYPES },
    { key: 'capacity', label: 'ظرفیت', type: 'number' },
    { key: 'is_active', label: 'کلاس فعال است', type: 'checkbox', default: true },
  ],
};

const subjects: CrudConfig = {
  title: 'دروس',
  singular: 'درس',
  endpoint: 'structure/subjects',
  managePermission: MANAGE,
  columns: [
    { key: 'name', label: 'نام درس' },
    { key: 'code', label: 'کد درس' },
    { key: 'credits', label: 'تعداد واحد' },
  ],
  fields: [
    { key: 'name', label: 'نام درس', type: 'text', required: true },
    { key: 'code', label: 'کد درس', type: 'text' },
    { key: 'credits', label: 'تعداد واحد', type: 'number' },
  ],
};

const page = (path: string, crud: CrudConfig) => ({
  path,
  canActivate: [permissionGuard],
  data: { permission: VIEW, crud },
  loadComponent: () => import('../../shared/crud-page.component').then((m) => m.CrudPageComponent),
});

export const STRUCTURE_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'academic-years' },
  page('academic-years', academicYears),
  page('terms', terms),
  page('stages', stages),
  page('grades', grades),
  page('classrooms', classrooms),
  page('subjects', subjects),
];
