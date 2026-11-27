import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards';
import { CrudConfig } from '../../shared/crud.types';

const VIEW = 'classbook.view|classbook.record|classbook.manage';
const RECORD = 'classbook.record|classbook.manage';

const curriculum: CrudConfig = {
  title: 'برنامه درسی مصوب',
  singular: 'سرفصل',
  endpoint: 'classbook/curriculum',
  managePermission: 'classbook.manage',
  columns: [
    { key: 'sort_order', label: 'ترتیب' },
    { key: 'title', label: 'سرفصل' },
    { key: 'grade', label: 'پایه', path: 'grade.name' },
    { key: 'subject', label: 'درس', path: 'subject.name' },
    { key: 'academic_year', label: 'سال تحصیلی', path: 'academic_year.title' },
  ],
  fields: [
    { key: 'academic_year_id', label: 'سال تحصیلی', type: 'select', required: true, optionsFrom: { endpoint: 'structure/academic-years', labelKey: 'title' } },
    { key: 'grade_id', label: 'پایه', type: 'select', required: true, optionsFrom: { endpoint: 'structure/grades', labelKey: 'name' } },
    { key: 'subject_id', label: 'درس', type: 'select', required: true, optionsFrom: { endpoint: 'structure/subjects', labelKey: 'name' } },
    { key: 'sort_order', label: 'ترتیب تدریس', type: 'number', default: 0, hint: 'سرفصل‌ها به‌ترتیب این عدد مرتب می‌شوند' },
    { key: 'title', label: 'عنوان سرفصل (مثلاً فصل ۱: عددهای صحیح)', type: 'text', required: true },
  ],
};

export const CLASSBOOK_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    canActivate: [permissionGuard],
    data: { permission: VIEW },
    loadComponent: () => import('./sessions-home.component').then((m) => m.SessionsHomeComponent),
  },
  {
    path: 'sessions/new',
    canActivate: [permissionGuard],
    data: { permission: RECORD },
    loadComponent: () => import('./session-form.component').then((m) => m.SessionFormComponent),
  },
  {
    path: 'sessions/:id/edit',
    canActivate: [permissionGuard],
    data: { permission: RECORD },
    loadComponent: () => import('./session-form.component').then((m) => m.SessionFormComponent),
  },
  {
    path: 'sessions/:id',
    canActivate: [permissionGuard],
    data: { permission: VIEW },
    loadComponent: () => import('./session-detail.component').then((m) => m.SessionDetailComponent),
  },
  {
    path: 'reports',
    canActivate: [permissionGuard],
    data: { permission: VIEW },
    loadComponent: () => import('./reports-page.component').then((m) => m.ReportsPageComponent),
  },
  {
    path: 'curriculum',
    canActivate: [permissionGuard],
    data: { permission: 'classbook.manage', crud: curriculum },
    loadComponent: () => import('../../shared/crud-page.component').then((m) => m.CrudPageComponent),
  },
];
