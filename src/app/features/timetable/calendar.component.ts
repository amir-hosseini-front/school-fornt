import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { JALALI_MONTHS, currentJalali, faDigits, jalaliMonthLength, jalaliToIso } from '../../shared/jalali';
import { DayListComponent } from './schedule-views.component';
import { DAY_NAMES, DaySummary, DayView, EVENT_LABELS, extractError, jalaliLabel, weekdayOf } from './timetable.models';
import { TimetableService } from './timetable.service';

/** تقویم ماهانه شمسی: تعطیلی‌ها، تعداد درس، تغییرات و رویدادها + جزئیات روز انتخابی */
@Component({
  selector: 'app-calendar',
  standalone: true,
  imports: [FormsModule, DayListComponent],
  template: `
    @if (mode() === 'view') {
      <div class="mb-3 flex flex-wrap gap-2 print:hidden">
        <select class="input w-auto" aria-label="محدوده تقویم" [ngModel]="scope()" (ngModelChange)="onScope($event)">
          <option value="school">کل مدرسه</option>
          <option value="classroom">یک کلاس</option>
          <option value="staff">یک معلم</option>
        </select>
        @if (scope() === 'classroom') {
          <select class="input w-auto" aria-label="کلاس" [ngModel]="scopeId()" (ngModelChange)="scopeId.set($event); load()">
            <option [ngValue]="null">انتخاب کلاس</option>
            @for (c of classrooms(); track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
          </select>
        }
        @if (scope() === 'staff') {
          <select class="input w-auto" aria-label="معلم" [ngModel]="scopeId()" (ngModelChange)="scopeId.set($event); load()">
            <option [ngValue]="null">انتخاب معلم</option>
            @for (s of staff(); track s.id) { <option [ngValue]="s.id">{{ s.full_name }}</option> }
          </select>
        }
      </div>
    }

    <div class="mb-3 flex items-center justify-between gap-2 print:hidden">
      <button type="button" class="btn btn-secondary" (click)="shift(-1)" aria-label="ماه قبل">‹ ماه قبل</button>
      <h2 class="text-lg font-bold" aria-live="polite">{{ monthName() }} {{ fa(jy()) }}</h2>
      <button type="button" class="btn btn-secondary" (click)="shift(1)" aria-label="ماه بعد">ماه بعد ›</button>
    </div>

    <div class="print-area grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 text-xs dark:border-slate-800 dark:bg-slate-800" role="grid" [attr.aria-label]="'تقویم ' + monthName()">
      @for (n of dayNames; track n; let i = $index) {
        <div class="bg-slate-50 px-1 py-2 text-center font-medium dark:bg-slate-900" role="columnheader" [class.text-red-600]="i === 6">{{ n }}</div>
      }
      @for (c of cells(); track $index) {
        @if (c === null) {
          <div class="min-h-20 bg-slate-50/50 dark:bg-slate-950/40"></div>
        } @else {
          <button type="button" class="min-h-20 bg-white p-1 text-start align-top hover:bg-slate-50 focus-visible:z-10 dark:bg-slate-900 dark:hover:bg-slate-800"
            [class.ring-2]="selected() === c.iso" [class.ring-brand-500]="selected() === c.iso" [class.bg-red-50]="!!c.sum?.holiday || c.weekday === 6"
            [attr.aria-label]="c.jd + ' ' + monthName() + (c.sum?.holiday ? '، تعطیل: ' + c.sum?.holiday?.title : '') + (c.sum?.lessons ? '، ' + c.sum?.lessons + ' درس' : '')"
            (click)="select(c.iso)">
            <span class="block font-bold" [class.text-red-600]="c.weekday === 6 || !!c.sum?.holiday">{{ fa(c.jd) }}</span>
            @if (c.sum; as s) {
              @if (s.holiday) { <span class="block truncate text-red-700 dark:text-red-400">{{ s.holiday.title }}</span> }
              @else if (s.lessons) { <span class="block text-slate-500">{{ fa(s.lessons) }} درس</span> }
              @if (s.changes) { <span class="block text-amber-700 dark:text-amber-400">{{ fa(s.changes) }} تغییر</span> }
              @for (e of s.events.slice(0, 2); track $index) { <span class="block truncate text-sky-700 dark:text-sky-400">{{ labels[e.type] }}: {{ e.title }}</span> }
              @if (s.events.length > 2) { <span class="block text-slate-400">+{{ fa(s.events.length - 2) }}</span> }
            }
          </button>
        }
      }
    </div>
    @if (loading()) { <p class="mt-2 text-center text-sm text-slate-500">در حال بارگذاری…</p> }

    @if (selected()) {
      <section class="mt-5" aria-live="polite">
        <h3 class="mb-2 font-bold">{{ dayTitle() }}</h3>
        <app-day-list [day]="detail()" />
      </section>
    }
  `,
})
export class CalendarComponent implements OnInit {
  private api = inject(TimetableService);
  private toast = inject(ToastService);

  mode = input<'my' | 'view'>('view');

  fa = faDigits;
  dayNames = DAY_NAMES;
  labels = EVENT_LABELS;

  jy = signal(currentJalali()[0]);
  jm = signal(currentJalali()[1]);
  scope = signal<'school' | 'classroom' | 'staff'>('school');
  scopeId = signal<number | null>(null);
  classrooms = signal<{ id: number; name: string }[]>([]);
  staff = signal<{ id: number; full_name: string }[]>([]);

  summaries = signal<Map<string, DaySummary>>(new Map());
  loading = signal(false);
  selected = signal<string | null>(null);
  detail = signal<DayView | null>(null);

  monthName = computed(() => JALALI_MONTHS[this.jm() - 1]);

  cells = computed(() => {
    const jy = this.jy();
    const jm = this.jm();
    const len = jalaliMonthLength(jy, jm);
    const first = jalaliToIso(jy, jm, 1);
    const out: ({ iso: string; jd: string; weekday: number; sum: DaySummary | undefined } | null)[] = Array.from({ length: weekdayOf(first) }, () => null);
    const map = this.summaries();
    for (let d = 1; d <= len; d++) {
      const iso = jalaliToIso(jy, jm, d);
      out.push({ iso, jd: faDigits(d), weekday: weekdayOf(iso), sum: map.get(iso) });
    }
    return out;
  });

  ngOnInit(): void {
    if (this.mode() === 'view') {
      this.api.meta().subscribe({
        next: (m) => {
          this.classrooms.set(m.classrooms);
          this.staff.set(m.staff);
        },
        error: () => {},
      });
    }
    this.load();
  }

  onScope(v: 'school' | 'classroom' | 'staff'): void {
    this.scope.set(v);
    this.scopeId.set(null);
    this.selected.set(null);
    this.detail.set(null);
    if (v === 'school') this.load();
    else this.summaries.set(new Map());
  }

  shift(delta: number): void {
    let y = this.jy();
    let m = this.jm() + delta;
    if (m > 12) {
      m = 1;
      y++;
    } else if (m < 1) {
      m = 12;
      y--;
    }
    this.jy.set(y);
    this.jm.set(m);
    this.selected.set(null);
    this.detail.set(null);
    this.load();
  }

  private range(): [string, string] {
    return [jalaliToIso(this.jy(), this.jm(), 1), jalaliToIso(this.jy(), this.jm(), jalaliMonthLength(this.jy(), this.jm()))];
  }

  load(): void {
    const [from, to] = this.range();
    const needsId = this.mode() === 'view' && this.scope() !== 'school';
    if (needsId && !this.scopeId()) {
      this.summaries.set(new Map());
      return;
    }
    this.loading.set(true);
    const req =
      this.mode() === 'my'
        ? this.api.mySummary(from, to)
        : this.api.viewSummary(this.scope(), this.scope() === 'school' ? null : this.scopeId(), from, to);
    req.subscribe({
      next: (r) => {
        this.summaries.set(new Map(r.days.map((d) => [d.date, d])));
        this.loading.set(false);
      },
      error: (e) => {
        this.loading.set(false);
        this.toast.error(extractError(e, 'دریافت تقویم انجام نشد.'));
      },
    });
  }

  select(iso: string): void {
    this.selected.set(iso);
    this.detail.set(null);
    const req =
      this.mode() === 'my'
        ? this.api.my(iso, iso)
        : this.api.view(this.scope(), this.scope() === 'school' ? null : this.scopeId(), iso, iso);
    req.subscribe({
      next: (r) => this.detail.set(r.days[0] ?? null),
      error: (e) => this.toast.error(extractError(e, 'دریافت برنامه روز انجام نشد.')),
    });
  }

  dayTitle(): string {
    const iso = this.selected();
    return iso ? `${DAY_NAMES[weekdayOf(iso)]} ${jalaliLabel(iso, true)}` : '';
  }
}
