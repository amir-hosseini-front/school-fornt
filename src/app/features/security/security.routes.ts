import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards';

const VIEW = 'security.view';
const ROLES = 'security.roles';
const USERS = 'security.roles|security.users';
const LOGS = 'security.logs';
const SETTINGS = 'security.settings';
const BACKUP = 'security.backup';
const CONF = 'security.confidential';
const VERSIONS = 'security.versions';

/** مسیرهای امنیت و دسترسی (/security). صفحات «حساب من» و «حریم خصوصی» برای همهٔ کاربران واردشده باز است. */
export const SECURITY_ROUTES: Routes = [
  { path: '', pathMatch: 'full', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./security-dashboard.component').then((m) => m.SecurityDashboardComponent) },
  { path: 'account', loadComponent: () => import('./account-page.component').then((m) => m.AccountPageComponent) },
  { path: 'privacy', loadComponent: () => import('./privacy-page.component').then((m) => m.PrivacyPageComponent) },
  { path: 'roles', canActivate: [permissionGuard], data: { permission: ROLES }, loadComponent: () => import('./roles-page.component').then((m) => m.RolesPageComponent) },
  { path: 'users', canActivate: [permissionGuard], data: { permission: USERS }, loadComponent: () => import('./users-page.component').then((m) => m.UsersPageComponent) },
  { path: 'logs', canActivate: [permissionGuard], data: { permission: LOGS }, loadComponent: () => import('./logs-page.component').then((m) => m.LogsPageComponent) },
  { path: 'settings', canActivate: [permissionGuard], data: { permission: SETTINGS }, loadComponent: () => import('./settings-page.component').then((m) => m.SettingsPageComponent) },
  { path: 'confidential', canActivate: [permissionGuard], data: { permission: CONF }, loadComponent: () => import('./confidential-page.component').then((m) => m.ConfidentialPageComponent) },
  { path: 'versions', canActivate: [permissionGuard], data: { permission: VERSIONS }, loadComponent: () => import('./versions-page.component').then((m) => m.VersionsPageComponent) },
  { path: 'backups', canActivate: [permissionGuard], data: { permission: BACKUP }, loadComponent: () => import('./backups-page.component').then((m) => m.BackupsPageComponent) },
];
