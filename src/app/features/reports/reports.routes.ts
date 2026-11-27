import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards';

const ANY = 'reports.view|reports.finance|reports.manage';
const MANAGE = 'reports.manage';

/** مسیرهای گزارش‌ها و داشبورد مدیریتی (/reports) */
export const REPORTS_ROUTES: Routes = [
  { path: '', pathMatch: 'full', canActivate: [permissionGuard], data: { permission: ANY }, loadComponent: () => import('./dashboard-page.component').then((m) => m.DashboardPageComponent) },
  { path: 'catalog', canActivate: [permissionGuard], data: { permission: ANY }, loadComponent: () => import('./reports-page.component').then((m) => m.ReportsPageComponent) },
  { path: 'schedules', canActivate: [permissionGuard], data: { permission: ANY }, loadComponent: () => import('./schedules-page.component').then((m) => m.SchedulesPageComponent) },
  { path: 'kpis', canActivate: [permissionGuard], data: { permission: MANAGE }, loadComponent: () => import('./kpis-page.component').then((m) => m.KpisPageComponent) },
];
