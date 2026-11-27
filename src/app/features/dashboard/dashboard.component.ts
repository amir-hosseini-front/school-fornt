import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { faDigits } from '../../shared/jalali';

interface Step {
  label: string;
  hint: string;
  path: string;
}

const SETUP_STEPS: Step[] = [
  { label: 'سال تحصیلی', hint: 'بازه سال جاری و ترم‌ها را تعریف کنید.', path: '/structure/academic-years' },
  { label: 'مقطع و پایه', hint: 'مثلاً ابتدایی ← پایه اول.', path: '/structure/stages' },
  { label: 'کلاس‌ها', hint: 'کلاس‌ها را به پایه و سال تحصیلی وصل کنید.', path: '/structure/classrooms' },
  { label: 'دروس', hint: 'فهرست دروس مدرسه را ثبت کنید.', path: '/structure/subjects' },
  { label: 'دانش‌آموزان', hint: 'یکی‌یکی ثبت کنید یا از فایل CSV وارد کنید.', path: '/students' },
  { label: 'معلمان و کارکنان', hint: 'پرونده پرسنلی بسازید و کلاس و درس را به معلم‌ها تخصیص دهید.', path: '/staff' },
];

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="mx-auto max-w-4xl">
      <h1 class="text-xl font-bold">سلام، {{ auth.user()?.name }}</h1>
      <p class="mt-1 text-sm text-slate-500">به سامانه مدیریت مدرسه خوش آمدید.</p>

      @if (canSetup()) {
        <section class="card mt-6 p-5" aria-labelledby="setup-title">
          <h2 id="setup-title" class="font-bold">راه‌اندازی مدرسه</h2>
          <p class="mt-1 text-sm text-slate-500">این مراحل را به ترتیب انجام دهید تا ساختار مدرسه آماده شود.</p>

          <ol class="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            @for (s of steps; track s.path; let i = $index) {
              <li>
                <a [routerLink]="s.path" class="flex items-center gap-4 rounded-lg px-2 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <span class="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-800 dark:bg-brand-900/50 dark:text-brand-300">
                    {{ fa(i + 1) }}
                  </span>
                  <span>
                    <span class="block text-sm font-medium">{{ s.label }}</span>
                    <span class="block text-xs text-slate-500">{{ s.hint }}</span>
                  </span>
                </a>
              </li>
            }
          </ol>
        </section>
      } @else {
        @if (isStudent()) {
          <a routerLink="/my/homework" class="card mt-6 block p-5 hover:bg-slate-50 dark:hover:bg-slate-800/50">
            <span class="block font-bold">تکالیف من</span>
            <span class="block text-sm text-slate-500">تکالیف پیش‌رو را ببینید و پاسخ یا عکس تکلیف را ارسال کنید.</span>
          </a>
        }
        @if (canVc()) {
          <a routerLink="/vc" class="card mt-6 block p-5 hover:bg-slate-50 dark:hover:bg-slate-800/50">
            <span class="block font-bold">کلاس‌های آنلاین</span>
            <span class="block text-sm text-slate-500">ورود به جلسه زنده، چت و پرسش، تخته سفید و آرشیو ضبط‌ها.</span>
          </a>
        }
        @if (canStudentPanel()) {
          <a routerLink="/student" class="card mt-6 block p-5 hover:bg-slate-50 dark:hover:bg-slate-800/50">
            <span class="block font-bold">پنل دانش‌آموز</span>
            <span class="block text-sm text-slate-500">نمرات، کارنامه، حضور و غیاب، تکالیف، منابع و فوق‌برنامه.</span>
          </a>
        }
        @if (canParentPanel()) {
          <a routerLink="/parent" class="card mt-6 block p-5 hover:bg-slate-50 dark:hover:bg-slate-800/50">
            <span class="block font-bold">پنل والدین</span>
            <span class="block text-sm text-slate-500">وضعیت تحصیلی فرزندان، نمرات، غیبت و تأخیر، گزارش‌های معلم و پیام به معلم.</span>
          </a>
        }
        @if (canInbox()) {
          <a routerLink="/comms/inbox" class="card mt-6 block p-5 hover:bg-slate-50 dark:hover:bg-slate-800/50">
            <span class="block font-bold">صندوق پیام</span>
            <span class="block text-sm text-slate-500">اطلاعیه‌ها، گفتگوها، نظرسنجی‌ها و تیکت‌های شما.</span>
          </a>
        }
        @if (canMySchedule()) {
          <a routerLink="/my-schedule" class="card mt-6 block p-5 hover:bg-slate-50 dark:hover:bg-slate-800/50">
            <span class="block font-bold">برنامه هفتگی من</span>
            <span class="block text-sm text-slate-500">کلاس‌ها، تغییرات، امتحان‌ها و تعطیلی‌ها در یک نگاه.</span>
          </a>
        }
        @if (canManageTimetable()) {
          <a routerLink="/timetable" class="card mt-6 block p-5 hover:bg-slate-50 dark:hover:bg-slate-800/50">
            <span class="block font-bold">برنامه هفتگی و زمان‌بندی</span>
            <span class="block text-sm text-slate-500">برنامه کلاس‌ها و معلمان، تغییرات اضطراری، تعطیلات و امتحانات.</span>
          </a>
        }
        @if (canTakeExams()) {
          <a routerLink="/my-exams" class="card mt-6 block p-5 hover:bg-slate-50 dark:hover:bg-slate-800/50">
            <span class="block font-bold">آزمون‌های من</span>
            <span class="block text-sm text-slate-500">در آزمون‌های آنلاین شرکت کنید و نتیجه را ببینید.</span>
          </a>
        }
        @if (canExams()) {
          <a routerLink="/exams" class="card mt-6 block p-5 hover:bg-slate-50 dark:hover:bg-slate-800/50">
            <span class="block font-bold">آزمون آنلاین و بانک سؤال</span>
            <span class="block text-sm text-slate-500">سؤال بسازید، آزمون زمان‌دار یا تمرینی برگزار کنید و نتایج را تحلیل کنید.</span>
          </a>
        }
        @if (canHomework()) {
          <a routerLink="/homework" class="card mt-6 block p-5 hover:bg-slate-50 dark:hover:bg-slate-800/50">
            <span class="block font-bold">تکالیف</span>
            <span class="block text-sm text-slate-500">تکلیف تعریف کنید، پاسخ‌ها را بررسی کنید و بازخورد بدهید.</span>
          </a>
        }
        @if (canGrade()) {
          <a routerLink="/grades/exams" class="card mt-6 block p-5 hover:bg-slate-50 dark:hover:bg-slate-800/50">
            <span class="block font-bold">آزمون‌ها و نمرات</span>
            <span class="block text-sm text-slate-500">آزمون بسازید، نمره ثبت کنید و برای تأیید ارسال کنید.</span>
          </a>
        }
        @if (canAttend()) {
          <a routerLink="/attendance/students" class="card mt-6 block p-5 hover:bg-slate-50 dark:hover:bg-slate-800/50">
            <span class="block font-bold">حضور و غیاب امروز</span>
            <span class="block text-sm text-slate-500">حضور کل کلاس را با چند لمس ثبت کنید.</span>
          </a>
        }
        @if (canRecord()) {
          <a routerLink="/classbook/sessions/new" class="card mt-6 block p-5 hover:bg-slate-50 dark:hover:bg-slate-800/50">
            <span class="block font-bold">ثبت جلسه درس</span>
            <span class="block text-sm text-slate-500">موضوع جلسه، حضور و غیاب و مشارکت دانش‌آموزان را ثبت کنید؛ بدون اینترنت هم کار می‌کند.</span>
          </a>
        } @else {
          <p class="card mt-6 p-5 text-sm text-slate-500">بخش‌های قابل دسترس شما از منوی کناری در دسترس است.</p>
        }
      }
    </div>
  `,
})
export class DashboardComponent {
  auth = inject(AuthService);
  fa = faDigits;
  steps = SETUP_STEPS;
  canSetup = computed(() => this.auth.can('structure.manage'));
  canRecord = computed(() => this.auth.can('classbook.record|classbook.manage'));
  isStudent = computed(() => this.auth.can('homework.submit') && !this.auth.can('homework.view|homework.record|homework.manage'));
  canVc = computed(() => this.auth.can('vc.manage|vc.teach|vc.join'));
  canStudentPanel = computed(() => this.auth.can('portal.student'));
  canParentPanel = computed(() => this.auth.can('portal.guardian'));
  canInbox = computed(() => this.auth.can('comms.inbox|comms.manage'));
  canMySchedule = computed(() => this.auth.can('timetable.own'));
  canManageTimetable = computed(() => this.auth.can('timetable.view|timetable.manage'));
  canTakeExams = computed(() => this.auth.can('exams.take'));
  canExams = computed(() => this.auth.can('exams.view|exams.record|exams.manage'));
  canHomework = computed(() => this.auth.can('homework.record|homework.manage'));
  canGrade = computed(() => this.auth.can('grades.record|grades.approve'));
  canAttend = computed(() => this.auth.can('attendance.record|attendance.manage'));
}
