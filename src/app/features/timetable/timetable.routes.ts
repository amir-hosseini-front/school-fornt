import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards';

const VIEW = 'timetable.view|timetable.manage';
const MANAGE = 'timetable.manage';

/** مسیرهای /timetable (معلم و مدیر) */
export const TIMETABLE_ROUTES: Routes = [
  { path: '', pathMatch: 'full', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./timetable-home.component').then((m) => m.TimetableHomeComponent) },
  { path: 'editor', canActivate: [permissionGuard], data: { permission: MANAGE }, loadComponent: () => import('./schedule-editor.component').then((m) => m.ScheduleEditorComponent) },
  { path: 'periods', canActivate: [permissionGuard], data: { permission: MANAGE }, loadComponent: () => import('./periods.component').then((m) => m.PeriodsComponent) },
  { path: 'changes', canActivate: [permissionGuard], data: { permission: MANAGE }, loadComponent: () => import('./changes.component').then((m) => m.ChangesComponent) },
  { path: 'events', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./events.component').then((m) => m.EventsComponent) },
  { path: 'holidays', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./holidays.component').then((m) => m.HolidaysComponent) },
  { path: 'calendar', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./calendar-page.component').then((m) => m.CalendarPageComponent) },
];

/** مسیرهای شخصی: /my-schedule و /my-study */
export const MY_SCHEDULE_ROUTES: Routes = [
  { path: '', pathMatch: 'full', canActivate: [permissionGuard], data: { permission: 'timetable.own' }, loadComponent: () => import('./my-schedule.component').then((m) => m.MyScheduleComponent) },
];

export const MY_STUDY_ROUTES: Routes = [
  { path: '', pathMatch: 'full', canActivate: [permissionGuard], data: { permission: 'timetable.study' }, loadComponent: () => import('./study-plan.component').then((m) => m.StudyPlanComponent) },
];
