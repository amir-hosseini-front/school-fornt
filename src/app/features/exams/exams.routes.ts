import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards';

const VIEW = 'exams.view|exams.record|exams.manage';
const RECORD = 'exams.record|exams.manage';

/** مسیرهای /exams (معلم و مدیر): آزمون آنلاین و بانک سؤال */
export const EXAMS_ROUTES: Routes = [
  { path: '', pathMatch: 'full', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./exam-list.component').then((m) => m.ExamListComponent) },
  { path: 'new', canActivate: [permissionGuard], data: { permission: RECORD }, loadComponent: () => import('./exam-form.component').then((m) => m.ExamFormComponent) },
  { path: 'bank', pathMatch: 'full', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./question-bank.component').then((m) => m.QuestionBankComponent) },
  { path: 'bank/new', canActivate: [permissionGuard], data: { permission: RECORD }, loadComponent: () => import('./question-form.component').then((m) => m.QuestionFormComponent) },
  { path: 'bank/:id/edit', canActivate: [permissionGuard], data: { permission: RECORD }, loadComponent: () => import('./question-form.component').then((m) => m.QuestionFormComponent) },
  { path: 'attempts/:attemptId', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./attempt-review.component').then((m) => m.AttemptReviewComponent) },
  { path: ':id/edit', canActivate: [permissionGuard], data: { permission: RECORD }, loadComponent: () => import('./exam-form.component').then((m) => m.ExamFormComponent) },
  { path: ':id', canActivate: [permissionGuard], data: { permission: VIEW }, loadComponent: () => import('./exam-detail.component').then((m) => m.ExamDetailComponent) },
];

/** مسیرهای /my-exams (پنل دانش‌آموز) */
export const MY_EXAMS_ROUTES: Routes = [
  { path: '', pathMatch: 'full', canActivate: [permissionGuard], data: { permission: 'exams.take' }, loadComponent: () => import('./my-exams.component').then((m) => m.MyExamsComponent) },
  { path: 'attempt/:attemptId', canActivate: [permissionGuard], data: { permission: 'exams.take' }, loadComponent: () => import('./take-exam.component').then((m) => m.TakeExamComponent) },
  { path: 'result/:attemptId', canActivate: [permissionGuard], data: { permission: 'exams.take' }, loadComponent: () => import('./exam-result.component').then((m) => m.ExamResultComponent) },
  { path: ':id', canActivate: [permissionGuard], data: { permission: 'exams.take' }, loadComponent: () => import('./my-exam-info.component').then((m) => m.MyExamInfoComponent) },
];
