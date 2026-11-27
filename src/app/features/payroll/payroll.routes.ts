import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards';

const VIEW = 'payroll.view|payroll.manage';

export const PAYROLL_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    canActivate: [permissionGuard],
    data: { permission: VIEW },
    loadComponent: () => import('./payroll-list.component').then((m) => m.PayrollListComponent),
  },
  {
    path: 'slips/:id',
    canActivate: [permissionGuard],
    data: { permission: VIEW },
    loadComponent: () => import('./payslip-detail.component').then((m) => m.PayslipDetailComponent),
  },
];
