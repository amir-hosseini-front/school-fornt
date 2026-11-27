import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards';

const USE = 'workflow.use|workflow.view|workflow.manage';
const VIEW = 'workflow.view|workflow.manage';

export const WORKFLOW_ROUTES: Routes = [
  { path: '', pathMatch: 'full', canActivate: [permissionGuard], data: { permission: USE }, loadComponent: () => import('./workflow-home.component').then((m) => m.WorkflowHomeComponent) },
  { path: 'requests', canActivate: [permissionGuard], data: { permission: USE }, loadComponent: () => import('./requests-page.component').then((m) => m.RequestsPageComponent) },
  { path: 'tasks', canActivate: [permissionGuard], data: { permission: USE }, loadComponent: () => import('./tasks-page.component').then((m) => m.TasksPageComponent) },
  { path: 'meetings', canActivate: [permissionGuard], data: { permission: USE }, loadComponent: () => import('./meetings-page.component').then((m) => m.MeetingsPageComponent) },
  { path: 'letters', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./letters-page.component').then((m) => m.LettersPageComponent) },
  { path: 'archive', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./archive-page.component').then((m) => m.ArchivePageComponent) },
  { path: 'permits', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./permits-page.component').then((m) => m.PermitsPageComponent) },
  { path: 'forms', canActivate: [permissionGuard], data: { permission: 'workflow.manage' }, loadComponent: () => import('./forms-page.component').then((m) => m.FormsPageComponent) },
];
