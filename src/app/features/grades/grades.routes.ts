import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards';
import { CrudConfig } from '../../shared/crud.types';

const VIEW = 'grades.view|grades.record|grades.approve|grades.manage';
const RECORD = 'grades.record|grades.approve';

const KIND_MAP = { oral: 'شفاهی', written: 'کتبی', practical: 'عملی', continuous: 'مستمر', final: 'پایانی', other: 'سایر' };
const KIND_OPTIONS = Object.entries(KIND_MAP).map(([value, label]) => ({ value, label }));
const PERIOD_MAP = { midterm: 'میان‌ترم', final: 'پایان‌ترم' };
const PERIOD_OPTIONS = Object.entries(PERIOD_MAP).map(([value, label]) => ({ value, label }));

const types: CrudConfig = {
  title: 'انواع ارزشیابی و ضرایب',
  singular: 'نوع ارزشیابی',
  endpoint: 'grades/assessment-types',
  managePermission: 'grades.manage',
  columns: [
    { key: 'name', label: 'نام' },
    { key: 'kind', label: 'نوع', type: 'badge', map: KIND_MAP },
    { key: 'default_weight', label: 'ضریب پیش‌فرض' },
    { key: 'period', label: 'محاسبه در', type: 'badge', map: PERIOD_MAP },
  ],
  fields: [
    { key: 'name', label: 'نام (مثلاً کتبی میان‌ترم)', type: 'text', required: true, full: true },
    { key: 'kind', label: 'نوع', type: 'select', required: true, default: 'written', options: KIND_OPTIONS },
    { key: 'default_weight', label: 'ضریب پیش‌فرض', type: 'number', required: true, default: 1 },
    { key: 'period', label: 'محاسبه در', type: 'select', required: true, default: 'midterm', options: PERIOD_OPTIONS },
    { key: 'sort_order', label: 'ترتیب نمایش', type: 'number', default: 0 },
  ],
};

const rules: CrudConfig = {
  title: 'قوانین ارتقا و قبولی',
  singular: 'قانون',
  endpoint: 'grades/promotion-rules',
  managePermission: 'grades.manage',
  searchable: false,
  columns: [
    { key: 'stage', label: 'مقطع', path: 'stage.name' },
    { key: 'min_year_average', label: 'حداقل معدل سال' },
    { key: 'max_failed_subjects', label: 'حداکثر دروس مردودی' },
    { key: 'min_attendance_percent', label: 'حداقل درصد حضور' },
  ],
  fields: [
    { key: 'stage_id', label: 'مقطع', type: 'select', required: true, optionsFrom: { endpoint: 'structure/stages', labelKey: 'name' } },
    { key: 'min_year_average', label: 'حداقل معدل سال برای قبولی', type: 'number', required: true, default: 10 },
    { key: 'max_failed_subjects', label: 'حداکثر تعداد دروس مردودی مجاز', type: 'number', required: true, default: 0 },
    { key: 'min_attendance_percent', label: 'حداقل درصد حضور (اختیاری)', type: 'number' },
    { key: 'note', label: 'توضیحات', type: 'textarea' },
  ],
};

const crud = (path: string, cfg: CrudConfig, permission: string) => ({
  path,
  canActivate: [permissionGuard],
  data: { permission, crud: cfg },
  loadComponent: () => import('../../shared/crud-page.component').then((m) => m.CrudPageComponent),
});

export const GRADES_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'exams' },
  { path: 'exams', pathMatch: 'full', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./exams-pages.component').then((m) => m.ExamsListComponent) },
  { path: 'exams/new', canActivate: [permissionGuard], data: { permission: RECORD }, loadComponent: () => import('./exams-pages.component').then((m) => m.ExamFormComponent) },
  { path: 'exams/:id/edit', canActivate: [permissionGuard], data: { permission: RECORD }, loadComponent: () => import('./exams-pages.component').then((m) => m.ExamFormComponent) },
  { path: 'exams/:id', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./exam-detail.component').then((m) => m.ExamDetailComponent) },
  { path: 'class-stats', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./class-stats.component').then((m) => m.ClassStatsComponent) },
  { path: 'objections', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./objections-page.component').then((m) => m.ObjectionsPageComponent) },
  { path: 'report-cards', pathMatch: 'full', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./report-card-pages.component').then((m) => m.ReportCardsPageComponent) },
  { path: 'report-cards/preview', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./report-card-pages.component').then((m) => m.ReportCardPreviewComponent) },
  { path: 'report-cards/:id', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./report-card-pages.component').then((m) => m.ReportCardSavedComponent) },
  { path: 'settings', pathMatch: 'full', canActivate: [permissionGuard], data: { permission: 'grades.manage' }, loadComponent: () => import('./settings-pages.component').then((m) => m.GradesSettingsComponent) },
  crud('settings/types', types, 'grades.manage'),
  crud('settings/rules', rules, 'grades.manage'),
  { path: 'settings/schemes', canActivate: [permissionGuard], data: { permission: 'grades.manage' }, loadComponent: () => import('./settings-pages.component').then((m) => m.SchemesPageComponent) },
  { path: 'settings/template', canActivate: [permissionGuard], data: { permission: 'grades.manage' }, loadComponent: () => import('./settings-pages.component').then((m) => m.ReportTemplatePageComponent) },
];
