import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards';

const VIEW = 'finance.view|finance.manage';
const MANAGE = 'finance.manage';

/** مسیرهای مدیریت مالی (/finance) */
export const FINANCE_ROUTES: Routes = [
  { path: '', pathMatch: 'full', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./finance-home.component').then((m) => m.FinanceHomeComponent) },
  { path: 'plans', canActivate: [permissionGuard], data: { permission: MANAGE }, loadComponent: () => import('./plans-page.component').then((m) => m.FinancePlansComponent) },
  { path: 'fees', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./fees-page.component').then((m) => m.FinanceFeesComponent) },
  { path: 'payments', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./payments-page.component').then((m) => m.FinancePaymentsComponent) },
  { path: 'report', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./report-print.component').then((m) => m.FinanceReportComponent) },
  { path: 'expenses', canActivate: [permissionGuard], data: { permission: MANAGE }, loadComponent: () => import('./expenses-page.component').then((m) => m.FinanceExpensesComponent) },
];
