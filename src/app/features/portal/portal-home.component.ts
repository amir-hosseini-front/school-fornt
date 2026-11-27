import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliPipe, JalaliTimePipe } from '../../shared/jalali.pipe';
import { ChildPickerComponent } from './child-picker.component';
import { Overview, PortalStudent } from './portal.models';
import { PortalService } from './portal.service';
import { PortalStore } from './portal.store';

/** داشبورد پنل دانش‌آموز و والدین: کارت‌های وضعیت، رویدادهای پیش‌رو و آخرین نمرات */
@Component({
  selector: 'app-portal-home',
  standalone: true,
  imports: [NgTemplateOutlet, RouterLink, JalaliPipe, JalaliTimePipe, ChildPickerComponent],
  template: `
    <div class="mx-auto max-w-5xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">{{ mode() === 'parent' ? 'پنل والدین' : 'پنل دانش‌آموز' }}</h1>
          <p class="mt-1 text-sm text-slate-500">
            {{ mode() === 'parent' ? 'وضعیت تحصیلی فرزند(ان) شما در یک نگاه' : 'خلاصه وضعیت تحصیلی شما' }}
          </p>
        </div>
        <app-child-picker />
      </div>

      @if (loading()) {
        <p class="card p-10 text-center text-slate-500">در حال بارگذاری…</p>
      } @else if (mode() === 'parent') {
        @for (ov of overviews(); track ov.student.id) {
          <section class="mb-5">
            <button type="button" class="mb-2 flex w-full items-center gap-3 text-start" (click)="store.select(ov.student.id)">
              <span class="flex size-10 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-800 dark:bg-brand-900/50 dark:text-brand-300">
                {{ ov.student.full_name.charAt(0) }}
              </span>
              <span>
                <span class="block font-bold">{{ ov.student.full_name }}</span>
                <span class="block text-xs text-slate-500">{{ ov.student.classroom }} · کد {{ fa(ov.student.student_code) }}</span>
              </span>
              @if (store.current()?.id === ov.student.id) { <span class="badge badge-ok ms-auto">انتخاب‌شده</span> }
            </button>
            <ng-container *ngTemplateOutlet="cards; context: { $implicit: ov }" />
          </section>
        } @empty {
          <p class="card p-10 text-center text-slate-500">دانش‌آموزی به حساب شما متصل نیست. از مدیر مدرسه بخواهید حساب شما را به پرونده فرزندتان متصل کند.</p>
        }
      } @else if (single(); as ov) {
        <ng-container *ngTemplateOutlet="cards; context: { $implicit: ov }" />
      } @else {
        <p class="card p-10 text-center text-slate-500">حساب شما به پرونده دانش‌آموزی متصل نیست.</p>
      }

      <ng-template #cards let-ov>
        <div class="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div class="card p-4">
            <p class="text-xs text-slate-500">درصد حضور (۳۰ روز)</p>
            <p class="mt-1 text-2xl font-bold">{{ ov.summary.attendance_rate !== null ? fa(ov.summary.attendance_rate) + '٪' : '—' }}</p>
          </div>
          <div class="card p-4">
            <p class="text-xs text-slate-500">غیبت و تأخیر ماه</p>
            <p class="mt-1 text-2xl font-bold">{{ fa(ov.summary.absences_month) }} <span class="text-sm font-normal text-slate-500">/ {{ fa(ov.summary.late_month) }} تأخیر</span></p>
          </div>
          <div class="card p-4">
            <p class="text-xs text-slate-500">تکالیف در انتظار</p>
            <p class="mt-1 text-2xl font-bold" [class.text-red-600]="ov.summary.overdue_homework > 0">{{ fa(ov.summary.pending_homework) }}
              @if (ov.summary.overdue_homework) { <span class="text-sm font-normal text-red-600">({{ fa(ov.summary.overdue_homework) }} عقب‌افتاده)</span> }
            </p>
          </div>
          <div class="card p-4">
            <p class="text-xs text-slate-500">معدل</p>
            <p class="mt-1 text-2xl font-bold">{{ ov.summary.gpa !== null ? fa(ov.summary.gpa) : '—' }}</p>
          </div>
        </div>

        @if (ov.summary.pending_consents > 0 || ov.summary.open_requests > 0 || ov.summary.unread_messages > 0) {
          <div class="mb-4 flex flex-wrap gap-2">
            @if (ov.summary.pending_consents > 0) {
              <a [routerLink]="mode() === 'parent' ? '/parent/camps' : '/student'" class="badge badge-warn px-3 py-1.5">
                {{ fa(ov.summary.pending_consents) }} رضایت‌نامه اردو در انتظار شماست
              </a>
            }
            @if (ov.summary.open_requests > 0) {
              <a [routerLink]="mode() === 'parent' ? '/parent/requests' : '/student'" class="badge px-3 py-1.5">{{ fa(ov.summary.open_requests) }} درخواست در حال بررسی</a>
            }
            @if (ov.summary.unread_messages > 0) {
              <a routerLink="/comms/inbox" class="badge px-3 py-1.5">{{ fa(ov.summary.unread_messages) }} پیام خوانده‌نشده</a>
            }
          </div>
        }

        <div class="grid gap-4 lg:grid-cols-2">
          <div class="card p-4">
            <h2 class="mb-3 font-bold">رویدادهای پیش‌رو</h2>
            <ul class="space-y-2">
              @for (u of ov.upcoming; track $index) {
                <li class="flex items-start justify-between gap-2 border-b border-slate-100 pb-2 last:border-0 last:pb-0 dark:border-slate-800">
                  <div class="min-w-0">
                    <p class="truncate text-sm font-medium">{{ u.title }}</p>
                    <p class="text-xs text-slate-500">
                      {{ u.kind === 'exam' ? 'آزمون' : u.kind === 'homework' ? 'تکلیف' : u.kind === 'camp' ? 'اردو' : 'رویداد' }}
                      @if (u.meta) { · {{ u.meta }} }
                    </p>
                  </div>
                  <span class="shrink-0 text-xs text-slate-500">{{ u.at | jalaliTime }}</span>
                </li>
              } @empty {
                <li class="text-sm text-slate-500">رویداد پیش‌رویی ثبت نشده است.</li>
              }
            </ul>
          </div>

          <div class="card p-4">
            <h2 class="mb-3 font-bold">آخرین نمرات</h2>
            <ul class="space-y-2">
              @for (g of ov.recent_grades; track $index) {
                <li class="flex items-center justify-between gap-2 border-b border-slate-100 pb-2 last:border-0 last:pb-0 dark:border-slate-800">
                  <div class="min-w-0">
                    <p class="truncate text-sm">{{ g.title }}</p>
                    <p class="text-xs text-slate-500">{{ g.subject }} @if (g.date) { · {{ g.date | jalali }} }</p>
                  </div>
                  <span class="shrink-0 text-sm font-bold">{{ g.score !== null ? fa(g.score) + ' از ' + fa(g.max_score) : '—' }}</span>
                </li>
              } @empty {
                <li class="text-sm text-slate-500">نمره‌ای ثبت نشده است.</li>
              }
            </ul>
            <a [routerLink]="mode() === 'parent' ? '/parent/grades' : '/student/grades'" class="btn btn-secondary mt-3 w-full">مشاهده همه نمرات</a>
          </div>
        </div>
      </ng-template>
    </div>
  `,
})
export class PortalHomeComponent {
  store = inject(PortalStore);
  private api = inject(PortalService);
  private toast = inject(ToastService);

  mode = input<'parent' | 'student'>('parent');

  fa = faDigits;

  overviews = signal<Overview[]>([]);
  single = signal<Overview | null>(null);
  loading = signal(true);

  constructor() {
    effect(() => {
      const list = this.store.students();
      if (!list.length) return;
      this.fetch(list);
    });
    this.store.load();
  }

  private fetch(list: PortalStudent[]): void {
    this.loading.set(true);
    if (this.mode() === 'student') {
      this.api.overview(list[0].id).subscribe({
        next: (ov) => {
          this.single.set(ov);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.toast.error('دریافت وضعیت انجام نشد.');
        },
      });
      return;
    }

    let done = 0;
    const rows: Overview[] = [];
    for (const s of list) {
      this.api.overview(s.id).subscribe({
        next: (ov) => {
          rows.push(ov);
          if (++done === list.length) {
            rows.sort((a, b) => a.student.id - b.student.id);
            this.overviews.set(rows);
            this.loading.set(false);
          }
        },
        error: () => {
          if (++done === list.length) this.loading.set(false);
        },
      });
    }
  }
}
