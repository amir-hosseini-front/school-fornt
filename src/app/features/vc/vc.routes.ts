import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards';

const ANY = 'vc.manage|vc.teach|vc.join';
const TEACH = 'vc.manage|vc.teach';
const r = (path: string, permission: string, load: () => Promise<any>, pathMatch?: 'full') => ({
  path, canActivate: [permissionGuard], data: { permission }, loadComponent: load, ...(pathMatch ? { pathMatch } : {}),
});

export const VC_ROUTES: Routes = [
  r('', ANY, () => import('./vc-pages.component').then((m) => m.VcListComponent), 'full'),
  r('new', TEACH, () => import('./vc-pages.component').then((m) => m.VcFormComponent)),
  r('recordings', ANY, () => import('./vc-pages.component').then((m) => m.VcRecordingsComponent)),
  r(':id', ANY, () => import('./vc-room.component').then((m) => m.VcRoomComponent)),
];
