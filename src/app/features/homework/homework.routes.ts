import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards';

const VIEW = 'homework.view|homework.record|homework.manage';
const RECORD = 'homework.record|homework.manage';

/** مسیرهای /homework (معلم و مدیر) */
export const HOMEWORK_ROUTES: Routes = [
  { path: '', pathMatch: 'full', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./homework-list.component').then((m) => m.HomeworkListComponent) },
  { path: 'new', canActivate: [permissionGuard], data: { permission: RECORD }, loadComponent: () => import('./homework-form.component').then((m) => m.HomeworkFormComponent) },
  { path: 'reports', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./homework-report.component').then((m) => m.HomeworkReportComponent) },
  { path: ':id/edit', canActivate: [permissionGuard], data: { permission: RECORD }, loadComponent: () => import('./homework-form.component').then((m) => m.HomeworkFormComponent) },
  { path: ':id', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./homework-detail.component').then((m) => m.HomeworkDetailComponent) },
];

/** مسیرهای /my (پنل دانش‌آموز) */
export const MY_ROUTES: Routes = [
  { path: 'homework', pathMatch: 'full', canActivate: [permissionGuard], data: { permission: 'homework.submit' }, loadComponent: () => import('./my-homework.component').then((m) => m.MyHomeworkComponent) },
  { path: 'homework/:id', canActivate: [permissionGuard], data: { permission: 'homework.submit' }, loadComponent: () => import('./my-homework-detail.component').then((m) => m.MyHomeworkDetailComponent) },
];
