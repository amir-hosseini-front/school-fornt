import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards';

const VIEW = 'services.view|services.manage';
const TRANSPORT = 'services.transport|services.manage';

export const SERVICES_ROUTES: Routes = [
  { path: '', pathMatch: 'full', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./services-overview.component').then((m) => m.ServicesOverviewComponent) },
  { path: 'transport', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./transport-page.component').then((m) => m.TransportPageComponent) },
  { path: 'boarding', canActivate: [permissionGuard], data: { permission: TRANSPORT }, loadComponent: () => import('./boarding-page.component').then((m) => m.BoardingPageComponent) },
  { path: 'food', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./food-page.component').then((m) => m.FoodPageComponent) },
  { path: 'allergies', canActivate: [permissionGuard], data: { permission: 'services.allergies' }, loadComponent: () => import('./allergies-page.component').then((m) => m.AllergiesPageComponent) },
  { path: 'buffet', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./buffet-page.component').then((m) => m.BuffetPageComponent) },
  { path: 'camps', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./camps-page.component').then((m) => m.CampsPageComponent) },
  { path: 'classes', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./classes-page.component').then((m) => m.ClassesPageComponent) },
];
