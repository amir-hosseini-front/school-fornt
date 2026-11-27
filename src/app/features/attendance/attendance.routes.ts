import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards';

const VIEW = 'attendance.view|attendance.record|attendance.manage';
const MANAGE = 'attendance.manage';

export const ATTENDANCE_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'students' },
  {
    path: 'students',
    canActivate: [permissionGuard],
    data: { permission: VIEW },
    loadComponent: () => import('./student-sheet.component').then((m) => m.StudentSheetComponent),
  },
  {
    path: 'staff',
    canActivate: [permissionGuard],
    data: { permission: MANAGE },
    loadComponent: () => import('./staff-sheet.component').then((m) => m.StaffSheetComponent),
  },
  {
    path: 'alerts',
    canActivate: [permissionGuard],
    data: { permission: VIEW },
    loadComponent: () => import('./alerts-page.component').then((m) => m.AlertsPageComponent),
  },
  {
    path: 'reports',
    canActivate: [permissionGuard],
    data: { permission: VIEW },
    loadComponent: () => import('./attendance-reports.component').then((m) => m.AttendanceReportsComponent),
  },
  {
    path: 'requests',
    canActivate: [permissionGuard],
    data: { permission: VIEW },
    loadComponent: () => import('./requests-page.component').then((m) => m.AbsenceRequestsPageComponent),
  },
  {
    path: 'extracurricular',
    canActivate: [permissionGuard],
    data: { permission: MANAGE },
    loadComponent: () => import('./extracurricular-page.component').then((m) => m.ExtracurricularPageComponent),
  },
  {
    path: 'notifications',
    canActivate: [permissionGuard],
    data: { permission: MANAGE },
    loadComponent: () => import('./notifications-page.component').then((m) => m.NotificationsPageComponent),
  },
];
