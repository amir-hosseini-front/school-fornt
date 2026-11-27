import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards';

const VIEW = 'behavior.view|behavior.manage|counseling.view|counseling.manage';
const COUNSEL = 'counseling.view|counseling.manage';

/** مسیرهای انضباط و مشاوره (/behavior) */
export const BEHAVIOR_ROUTES: Routes = [
  { path: '', pathMatch: 'full', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./behavior-page.component').then((m) => m.BehaviorPageComponent) },
  { path: 'cases', canActivate: [permissionGuard], data: { permission: COUNSEL }, loadComponent: () => import('./cases-page.component').then((m) => m.CasesPageComponent) },
  { path: 'cases/:id', canActivate: [permissionGuard], data: { permission: COUNSEL }, loadComponent: () => import('./case-detail.component').then((m) => m.CaseDetailComponent) },
  { path: 'risk', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./risk-page.component').then((m) => m.RiskPageComponent) },
];
