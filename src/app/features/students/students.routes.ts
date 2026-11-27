import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards';

const VIEW = 'students.view|students.manage';

export const STUDENTS_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    canActivate: [permissionGuard],
    data: { permission: VIEW },
    loadComponent: () => import('./student-list.component').then((m) => m.StudentListComponent),
  },
  {
    path: 'new',
    canActivate: [permissionGuard],
    data: { permission: 'students.manage' },
    loadComponent: () => import('./student-create.component').then((m) => m.StudentCreateComponent),
  },
  {
    path: ':id',
    canActivate: [permissionGuard],
    data: { permission: VIEW },
    loadComponent: () => import('./student-detail.component').then((m) => m.StudentDetailComponent),
  },
];
