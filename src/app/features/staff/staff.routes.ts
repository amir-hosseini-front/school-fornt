import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards';
import { CrudConfig } from '../../shared/crud.types';

const VIEW = 'staff.view|staff.manage';

/** مسیرهای /staff */
export const STAFF_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    canActivate: [permissionGuard],
    data: { permission: VIEW },
    loadComponent: () => import('./staff-list.component').then((m) => m.StaffListComponent),
  },
  {
    path: 'new',
    canActivate: [permissionGuard],
    data: { permission: 'staff.manage' },
    loadComponent: () => import('./staff-create.component').then((m) => m.StaffCreateComponent),
  },
  {
    path: ':id',
    canActivate: [permissionGuard],
    data: { permission: VIEW },
    loadComponent: () => import('./staff-detail.component').then((m) => m.StaffDetailComponent),
  },
];

const staffOption = { endpoint: 'staff', labelKey: 'full_name', labelFn: (s: any) => s.full_name };

const substitutions: CrudConfig = {
  title: 'جانشین معلم غایب',
  singular: 'جانشین',
  endpoint: 'substitutions',
  managePermission: 'staff.manage',
  columns: [
    { key: 'date', label: 'تاریخ', type: 'date' },
    { key: 'absent_staff', label: 'معلم غایب', path: 'absent_staff.full_name' },
    { key: 'substitute_staff', label: 'جانشین', path: 'substitute_staff.full_name' },
    { key: 'classroom', label: 'کلاس', path: 'classroom.name' },
    { key: 'subject', label: 'درس', path: 'subject.name' },
    { key: 'period', label: 'زنگ' },
  ],
  fields: [
    { key: 'date', label: 'تاریخ', type: 'date', required: true },
    { key: 'absent_staff_id', label: 'معلم غایب', type: 'select', required: true, optionsFrom: staffOption },
    { key: 'substitute_staff_id', label: 'جانشین', type: 'select', required: true, optionsFrom: staffOption },
    {
      key: 'classroom_id', label: 'کلاس', type: 'select',
      optionsFrom: { endpoint: 'structure/classrooms', labelKey: 'name', labelFn: (c: any) => `${c.name}${c.grade ? ' — ' + c.grade.name : ''}` },
    },
    { key: 'subject_id', label: 'درس', type: 'select', optionsFrom: { endpoint: 'structure/subjects', labelKey: 'name' } },
    { key: 'period', label: 'زنگ (مثلاً زنگ دوم)', type: 'text' },
    { key: 'reason', label: 'دلیل غیبت', type: 'text' },
    { key: 'notes', label: 'توضیحات', type: 'textarea' },
  ],
};

/** مسیرهای /hr: مرخصی و جانشین */
export const HR_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'leaves' },
  {
    path: 'leaves',
    canActivate: [permissionGuard],
    data: { permission: VIEW },
    loadComponent: () => import('./leaves-page.component').then((m) => m.LeavesPageComponent),
  },
  {
    path: 'meetings',
    canActivate: [permissionGuard],
    data: { permission: VIEW },
    loadComponent: () => import('./meetings-page.component').then((m) => m.MeetingsPageComponent),
  },
  {
    path: 'substitutions',
    canActivate: [permissionGuard],
    data: { permission: VIEW, crud: substitutions },
    loadComponent: () => import('../../shared/crud-page.component').then((m) => m.CrudPageComponent),
  },
];
