import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon.component';
import { CalendarComponent } from './calendar.component';
import { DayListComponent, WeekGridComponent } from './schedule-views.component';
import { DAY_NAMES, DayView, Period, addDays, extractError, jalaliLabel, toIso, weekStart, weekdayOf } from './timetable.models';
import { TimetableService } from './timetable.service';

type Tab = 'week' | 'day' | 'month';

/** برنامه شخصی دانش‌آموز یا معلم: هفتگی، روزانه و ماهانه */
@Component({
  selector: 'app-my-schedule',
  standalone: true,
  imports: [RouterLink, IconComponent, WeekGridComponent, DayListComponent, CalendarComponent],
  template: `
    <div class="mx-auto max-w-6xl">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 class="text-xl font-bold">برنامه من</h1>
          @if (who()) { <p class="text-sm text-slate-500">{{ who() }}</p> }
        </div>
        <div class="flex gap-2">
          @if (canStudy()) { <a routerLink="/my-study" class="btn btn-secondary">برنامه مطالعه</a> }
          <button type="button" class="btn btn-secondary" (click)="print()"><app-icon name="print" [size]="18" /> چاپ / PDF</button>
        </div>
      </div>

      <div class="mb-4 flex gap-1 border-b border-slate-200 print:hidden dark:border-slate-800" role="tablist" aria-label="نوع نمایش">
        @for (t of tabs; track t.key) {
          <button type="button" role="tab" class="-mb-px border-b-2 px-4 py-2 text-sm font-medium"
            [class.border-brand-600]="tab() === t.key" [class.text-brand-700]="tab() === t.key" [class.border-transparent]="tab() !== t.key"
            [attr.aria-selected]="tab() === t.key" (click)="setTab(t.key)">{{ t.label }}</button>
        }
      </div>

      @if (tab() !== 'month') {
        <div class="mb-3 flex items-center justify-between gap-2 print:hidden">
          <button type="button" class="btn btn-secondary" (click)="shift(-1)" [attr.aria-label]="tab() === 'week' ? 'هفته قبل' : 'روز قبل'">‹</button>
          <span class="text-sm font-medium" aria-live="polite">{{ label() }}</span>
          <span class="flex gap-1">
            <button type="button" class="btn btn-ghost" (click)="today()">{{ tab() === 'week' ? 'این هفته' : 'امروز' }}</button>
            <button type="button" class="btn btn-secondary" (click)="shift(1)" [attr.aria-label]="tab() === 'week' ? 'هفته بعد' : 'روز بعد'">›</button>
          </span>
        </div>

        @if (loading()) {
          <p class="py-12 text-center text-slate-500">در حال بارگذاری…</p>
        } @else if (tab() === 'week') {
          @if (periods().length) {
            <app-week-grid [days]="days()" [periods]="periods()" [mode]="isStudent() ? 'student' : 'staff'" />
          } @else {
            <p class="card px-4 py-12 text-center text-slate-500">هنوز برنامه‌ای برای شما ثبت نشده است.</p>
          }
        } @else {
          <app-day-list [day]="days()[0] ?? null" />
        }
      } @else {
        <app-calendar mode="my" />
      }
    </div>
  `,
})
export class MyScheduleComponent implements OnInit {
  private api = inject(TimetableService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  tabs: { key: Tab; label: string }[] = [
    { key: 'week', label: 'هفتگی' },
    { key: 'day', label: 'روزانه' },
    { key: 'month', label: 'ماهانه' },
  ];
  tab = signal<Tab>('week');
  anchor = signal(toIso(new Date()));
  days = signal<DayView[]>([]);
  periods = signal<Period[]>([]);
  who = signal('');
  isStudent = signal(true);
  loading = signal(false);

  canStudy = computed(() => this.auth.can('timetable.study'));

  label = computed(() => {
    const a = this.anchor();
    if (this.tab() === 'day') return `${DAY_NAMES[weekdayOf(a)]} ${jalaliLabel(a, true)}`;
    const s = weekStart(a);
    return `${jalaliLabel(s)} تا ${jalaliLabel(addDays(s, 5), true)}`;
  });

  ngOnInit(): void {
    this.load();
  }

  setTab(t: Tab): void {
    this.tab.set(t);
    if (t !== 'month') this.load();
  }

  shift(n: number): void {
    this.anchor.set(addDays(this.anchor(), this.tab() === 'week' ? n * 7 : n));
    this.load();
  }

  today(): void {
    this.anchor.set(toIso(new Date()));
    this.load();
  }

  load(): void {
    const a = this.anchor();
    const [from, to] = this.tab() === 'week' ? [weekStart(a), addDays(weekStart(a), 6)] : [a, a];
    this.loading.set(true);
    this.api.my(from, to).subscribe({
      next: (r) => {
        this.days.set(r.days);
        this.periods.set(r.periods);
        this.who.set(r.who?.name ?? '');
        this.isStudent.set(r.who?.type !== 'staff');
        this.loading.set(false);
      },
      error: (e) => {
        this.loading.set(false);
        this.toast.error(extractError(e, 'دریافت برنامه انجام نشد.'));
      },
    });
  }

  print(): void {
    window.print();
  }
}
