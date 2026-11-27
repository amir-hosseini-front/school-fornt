import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards';

const MANAGE = 'content.manage';
const LIBRARY = 'library.view|library.manage';

/** مسیرهای مدیریت محتوا و کتابخانه (/content) */
export const CONTENT_ROUTES: Routes = [
  { path: '', pathMatch: 'full', canActivate: [permissionGuard], data: { permission: MANAGE }, loadComponent: () => import('./content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'paths', canActivate: [permissionGuard], data: { permission: MANAGE }, loadComponent: () => import('./paths-page.component').then((m) => m.ContentPathsComponent) },
  { path: 'library', canActivate: [permissionGuard], data: { permission: LIBRARY }, loadComponent: () => import('./library-page.component').then((m) => m.ContentLibraryComponent) },
];
