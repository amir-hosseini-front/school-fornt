import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards';
import { securityGateGuard } from './features/security/security.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'forgot-password',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/security/forgot-password.component').then((m) => m.ForgotPasswordComponent),
  },
  {
    // مشاهده عمومی کارنامه با لینک امن (بدون ورود)
    path: 'r/:token',
    loadComponent: () => import('./features/grades/report-card-pages.component').then((m) => m.PublicReportCardComponent),
  },
  {
    // تأیید دومرحله‌ای پس از ورود (بیرون از قالب اصلی)
    path: 'security-verify',
    canActivate: [authGuard],
    loadComponent: () => import('./features/security/verify-page.component').then((m) => m.VerifyPageComponent),
  },
  {
    path: '',
    canActivate: [authGuard, securityGateGuard],
    loadComponent: () => import('./layout/shell.component').then((m) => m.ShellComponent),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'students',
        loadChildren: () => import('./features/students/students.routes').then((m) => m.STUDENTS_ROUTES),
      },
      {
        path: 'staff',
        loadChildren: () => import('./features/staff/staff.routes').then((m) => m.STAFF_ROUTES),
      },
      {
        path: 'hr',
        loadChildren: () => import('./features/staff/staff.routes').then((m) => m.HR_ROUTES),
      },
      {
        path: 'payroll',
        loadChildren: () => import('./features/payroll/payroll.routes').then((m) => m.PAYROLL_ROUTES),
      },
      {
        path: 'classbook',
        loadChildren: () => import('./features/classbook/classbook.routes').then((m) => m.CLASSBOOK_ROUTES),
      },
      {
        path: 'attendance',
        loadChildren: () => import('./features/attendance/attendance.routes').then((m) => m.ATTENDANCE_ROUTES),
      },
      {
        path: 'grades',
        loadChildren: () => import('./features/grades/grades.routes').then((m) => m.GRADES_ROUTES),
      },
      {
        path: 'homework',
        loadChildren: () => import('./features/homework/homework.routes').then((m) => m.HOMEWORK_ROUTES),
      },
      {
        path: 'my',
        loadChildren: () => import('./features/homework/homework.routes').then((m) => m.MY_ROUTES),
      },
      {
        path: 'exams',
        loadChildren: () => import('./features/exams/exams.routes').then((m) => m.EXAMS_ROUTES),
      },
      {
        path: 'my-exams',
        loadChildren: () => import('./features/exams/exams.routes').then((m) => m.MY_EXAMS_ROUTES),
      },
      {
        path: 'timetable',
        loadChildren: () => import('./features/timetable/timetable.routes').then((m) => m.TIMETABLE_ROUTES),
      },
      {
        path: 'my-schedule',
        loadChildren: () => import('./features/timetable/timetable.routes').then((m) => m.MY_SCHEDULE_ROUTES),
      },
      {
        path: 'my-study',
        loadChildren: () => import('./features/timetable/timetable.routes').then((m) => m.MY_STUDY_ROUTES),
      },
      {
        path: 'comms',
        loadChildren: () => import('./features/comms/comms.routes').then((m) => m.COMMS_ROUTES),
      },
      {
        path: 'vc',
        loadChildren: () => import('./features/vc/vc.routes').then((m) => m.VC_ROUTES),
      },
      {
        path: 'student',
        loadChildren: () => import('./features/portal/portal.routes').then((m) => m.STUDENT_ROUTES),
      },
      {
        path: 'parent',
        loadChildren: () => import('./features/portal/portal.routes').then((m) => m.PARENT_ROUTES),
      },
      {
        path: 'behavior',
        loadChildren: () => import('./features/behavior/behavior.routes').then((m) => m.BEHAVIOR_ROUTES),
      },
      {
        path: 'reports',
        loadChildren: () => import('./features/reports/reports.routes').then((m) => m.REPORTS_ROUTES),
      },
      {
        path: 'platform',
        loadChildren: () => import('./features/platform/platform.routes').then((m) => m.PLATFORM_ROUTES),
      },
      {
        path: 'security',
        loadChildren: () => import('./features/security/security.routes').then((m) => m.SECURITY_ROUTES),
      },
      {
        path: 'workflow',
        loadChildren: () => import('./features/workflow/workflow.routes').then((m) => m.WORKFLOW_ROUTES),
      },
      {
        path: 'inventory',
        loadChildren: () => import('./features/inventory/inventory.routes').then((m) => m.INVENTORY_ROUTES),
      },
      {
        path: 'services',
        loadChildren: () => import('./features/services/services.routes').then((m) => m.SERVICES_ROUTES),
      },
      {
        path: 'content',
        loadChildren: () => import('./features/content/content.routes').then((m) => m.CONTENT_ROUTES),
      },
      {
        path: 'finance',
        loadChildren: () => import('./features/finance/finance.routes').then((m) => m.FINANCE_ROUTES),
      },
      {
        path: 'portal',
        loadChildren: () => import('./features/portal/portal.routes').then((m) => m.PORTAL_ROUTES),
      },
      {
        // هر ماژول جدید یک loadChildren مستقل (Lazy) اینجا اضافه می‌کند
        path: 'structure',
        loadChildren: () => import('./features/structure/structure.routes').then((m) => m.STRUCTURE_ROUTES),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
