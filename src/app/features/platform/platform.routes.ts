import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards';

export const PLATFORM_ROUTES: Routes = [
  { path: 'notifications', loadComponent: () => import('./notifications-page.component').then((m) => m.NotificationsPageComponent) },
  { path: 'help', loadComponent: () => import('./help-page.component').then((m) => m.HelpPageComponent) },
  { path: 'import', canActivate: [permissionGuard], data: { permission: 'staff.manage|timetable.manage' }, loadComponent: () => import('./import-page.component').then((m) => m.ImportPageComponent) },
  { path: 'sync', loadComponent: () => import('./sync-page.component').then((m) => m.SyncPageComponent) },
  { path: 'health', canActivate: [permissionGuard], data: { permission: 'platform.health' }, loadComponent: () => import('./health-page.component').then((m) => m.HealthPageComponent) },
  { path: 'settings', canActivate: [permissionGuard], data: { permission: 'platform.settings' }, loadComponent: () => import('./platform-settings-page.component').then((m) => m.PlatformSettingsPageComponent) },
  { path: '', pathMatch: 'full', redirectTo: 'notifications' },
];
