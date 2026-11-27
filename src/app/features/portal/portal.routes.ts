import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards';

const STUDENT = 'portal.student';
const GUARDIAN = 'portal.guardian';
const MANAGE = 'portal.manage';

/** پنل دانش‌آموز (/student) */
export const STUDENT_ROUTES: Routes = [
  { path: '', pathMatch: 'full', canActivate: [permissionGuard], data: { permission: STUDENT, mode: 'student' }, loadComponent: () => import('./portal-home.component').then((m) => m.PortalHomeComponent) },
  { path: 'grades', canActivate: [permissionGuard], data: { permission: STUDENT }, loadComponent: () => import('./grades-page.component').then((m) => m.PortalGradesComponent) },
  { path: 'attendance', canActivate: [permissionGuard], data: { permission: STUDENT }, loadComponent: () => import('./attendance-page.component').then((m) => m.PortalAttendanceComponent) },
  { path: 'tasks', canActivate: [permissionGuard], data: { permission: STUDENT }, loadComponent: () => import('./tasks-page.component').then((m) => m.PortalTasksComponent) },
  { path: 'extracurricular', canActivate: [permissionGuard], data: { permission: STUDENT }, loadComponent: () => import('./extracurricular-page.component').then((m) => m.PortalExtracurricularComponent) },
  { path: 'services', canActivate: [permissionGuard], data: { permission: 'services.own' }, loadComponent: () => import('../services/my-services.component').then((m) => m.MyServicesComponent) },
  { path: 'history', canActivate: [permissionGuard], data: { permission: STUDENT }, loadComponent: () => import('./history-page.component').then((m) => m.PortalHistoryComponent) },
  { path: 'resources', canActivate: [permissionGuard], data: { permission: 'content.study', mode: 'student' }, loadComponent: () => import('../content/student-resources.component').then((m) => m.StudentResourcesComponent) },
  { path: 'settings', canActivate: [permissionGuard], data: { permission: STUDENT }, loadComponent: () => import('./notification-settings.component').then((m) => m.NotificationSettingsComponent) },
];

/** پنل والدین (/parent) */
export const PARENT_ROUTES: Routes = [
  { path: '', pathMatch: 'full', canActivate: [permissionGuard], data: { permission: GUARDIAN, mode: 'parent' }, loadComponent: () => import('./portal-home.component').then((m) => m.PortalHomeComponent) },
  { path: 'grades', canActivate: [permissionGuard], data: { permission: GUARDIAN }, loadComponent: () => import('./grades-page.component').then((m) => m.PortalGradesComponent) },
  { path: 'attendance', canActivate: [permissionGuard], data: { permission: GUARDIAN }, loadComponent: () => import('./attendance-page.component').then((m) => m.PortalAttendanceComponent) },
  { path: 'tasks', canActivate: [permissionGuard], data: { permission: GUARDIAN }, loadComponent: () => import('./tasks-page.component').then((m) => m.PortalTasksComponent) },
  { path: 'requests', canActivate: [permissionGuard], data: { permission: 'portal.request' }, loadComponent: () => import('./parent-requests.component').then((m) => m.ParentRequestsComponent) },
  { path: 'camps', canActivate: [permissionGuard], data: { permission: GUARDIAN }, loadComponent: () => import('./parent-camps.component').then((m) => m.ParentCampsComponent) },
  { path: 'settings', canActivate: [permissionGuard], data: { permission: GUARDIAN }, loadComponent: () => import('./notification-settings.component').then((m) => m.NotificationSettingsComponent) },
  { path: 'services', canActivate: [permissionGuard], data: { permission: 'services.own' }, loadComponent: () => import('../services/my-services.component').then((m) => m.MyServicesComponent) },
  { path: 'history', canActivate: [permissionGuard], data: { permission: GUARDIAN }, loadComponent: () => import('./history-page.component').then((m) => m.PortalHistoryComponent) },
  { path: 'fees', canActivate: [permissionGuard], data: { permission: 'finance.pay' }, loadComponent: () => import('../finance/parent-fees.component').then((m) => m.ParentFeesComponent) },
  { path: 'resources', canActivate: [permissionGuard], data: { permission: 'content.study', mode: 'parent' }, loadComponent: () => import('../content/student-resources.component').then((m) => m.StudentResourcesComponent) },
  { path: 'behavior', canActivate: [permissionGuard], data: { permission: 'behavior.own' }, loadComponent: () => import('../behavior/parent-behavior.component').then((m) => m.ParentBehaviorComponent) },
];

/** مدیریت پنل: بررسی درخواست‌ها و مدیریت اردوها (/portal) */
export const PORTAL_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'requests' },
  { path: 'requests', canActivate: [permissionGuard], data: { permission: MANAGE }, loadComponent: () => import('./requests-admin.component').then((m) => m.RequestsAdminComponent) },
  { path: 'camps', canActivate: [permissionGuard], data: { permission: MANAGE }, loadComponent: () => import('./camps-admin.component').then((m) => m.CampsAdminComponent) },
];
