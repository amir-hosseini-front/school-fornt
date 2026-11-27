import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards';

const VIEW = 'inventory.view|inventory.manage';
const ANY = 'inventory.request|inventory.view|inventory.manage';

export const INVENTORY_ROUTES: Routes = [
  { path: '', pathMatch: 'full', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./inventory-overview.component').then((m) => m.InventoryOverviewComponent) },
  { path: 'reports', canActivate: [permissionGuard], data: { permission: VIEW, report: true }, loadComponent: () => import('./inventory-overview.component').then((m) => m.InventoryOverviewComponent) },
  { path: 'assets', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./assets-page.component').then((m) => m.AssetsPageComponent) },
  { path: 'my', canActivate: [permissionGuard], data: { permission: ANY }, loadComponent: () => import('./my-assets-page.component').then((m) => m.MyAssetsPageComponent) },
  { path: 'maintenance', canActivate: [permissionGuard], data: { permission: ANY }, loadComponent: () => import('./maintenance-page.component').then((m) => m.MaintenancePageComponent) },
  { path: 'stock', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./stock-page.component').then((m) => m.StockPageComponent) },
  { path: 'purchases', canActivate: [permissionGuard], data: { permission: ANY }, loadComponent: () => import('./purchases-page.component').then((m) => m.PurchasesPageComponent) },
  { path: 'locations', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./locations-page.component').then((m) => m.LocationsPageComponent) },
];
