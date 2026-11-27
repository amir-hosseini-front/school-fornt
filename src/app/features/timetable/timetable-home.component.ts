import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon.component';
import { WeekGridComponent } from './schedule-views.component';
import { DayView, Period, addDays, extractError, jalaliLabel, toIso, weekStart } from './timetable.models';
import { TimetableService } from './timetable.service';

/** برنامه هفتگی واقعی یک کلاس یا معلم (با تغییرات اضطراری، تعطیلی‌ها و رویدادها) */
@Component({
  selector: 'app-timetable-home',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent, WeekGridComponent],
  template: `
    <div class="mx-auto max-w-6xl">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <h1 class="text-xl font-bold">برنامه هفتگی</h1>
        <div class="flex gap-2">
          <button type="button" class="btn btn-secondary" (click)="print()"><app-icon name="print" [size]="18" /> چاپ / PDF</button>
          @if (manager()) { <a routerLink="/timetable/editor" class="btn btn-primary">ویرایش برنامه</a> }
        </div>
      </div>

      <div class="mb-3 flex flex-wrap items-center gap-2 print:hidden">
        <select class="input w-auto" aria-label="نوع برنامه" [ngModel]="scope()" (ngModelChange)="onScope($event)">
          <option value="classroom">برنامه یک کلاس</option>
          <option value="staff">برنامه یک معلم</option>
        </select>
        @if (scope() === 'classroom') {
          <select class="input w-auto" aria-label="کلاس" [ngModel]="scopeId()" (ngModelChange)="scopeId.set($event); load()">
            <option [ngValue]="null">انتخاب کلاس</option>
            @for (c of classrooms(); track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
          </select>
        } @else {
          <select class="input w-auto" aria-label="معلم" [ngModel]="scopeId()" (ngModelChange)="scopeId.set($event); load()">
            <option [ngValue]="null">انتخاب معلم</option>
            @for (s of staff(); track s.id) { <option [ngValue]="s.id">{{ s.full_name }}</option> }
          </select>
        }
        <span class="ms-auto flex items-center gap-1">
          <button type="button" class="btn btn-secondary" (click)="shift(-1)" aria-label="هفته قبل">‹</button>
          <span class="min-w-40 text-center text-sm" aria-live="polite">{{ rangeLabel() }}</span>
          <button type="button" class="btn btn-secondary" (click)="shift(1)" aria-label="هفته بعد">›</button>
          <button type="button" class="btn btn-ghost" (click)="today()">این هفته</button>
        </span>
      </div>

      @if (!scopeId()) {
        <p class="card px-4 py-12 text-center text-slate-500">{{ scope() === 'classroom' ? 'یک کلاس' : 'یک معلم' }} را انتخاب کنید.</p>
      } @else if (loading()) {
        <p class="py-12 text-center text-slate-500">در حال بارگذاری…</p>
      } @else if (!periods().length) {
        <p class="card px-4 py-12 text-center text-slate-500">هنوز زنگی تعریف نشده است. @if (manager()) { <a routerLink="/timetable/periods" class="text-brand-700 underline">تعریف زنگ‌ها</a> }</p>
      } @else {
        <h2 class="mb-2 hidden font-bold print:block">{{ title() }} — {{ rangeLabel() }}</h2>
        <app-week-grid [days]="days()" [periods]="periods()" [mode]="scope() === 'classroom' ? 'class' : 'staff'" />
        <p class="mt-2 text-xs text-slate-500 print:hidden">رنگ قرمز: لغو شده · زرد: تغییر کرده · سبز: کلاس اضافه · آبی: رویداد.</p>
      }
    </div>
  `,
})
export class TimetableHomeComponent implements OnInit {
  private api = inject(TimetableService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  scope = signal<'classroom' | 'staff'>('classroom');
  scopeId = signal<number | null>(null);
  classrooms = signal<{ id: number; name: string }[]>([]);
  staff = signal<{ id: number; full_name: string }[]>([]);
  start = signal(weekStart(toIso(new Date())));
  days = signal<DayView[]>([]);
  periods = signal<Period[]>([]);
  loading = signal(false);

  manager = computed(() => this.auth.can('timetable.manage'));
  rangeLabel = computed(() => `${jalaliLabel(this.start())} تا ${jalaliLabel(addDays(this.start(), 5), true)}`);
  title = computed(() => {
    const id = this.scopeId();
    return this.scope() === 'classroom' ? (this.classrooms().find((c) => c.id === id)?.name ?? '') : (this.staff().find((s) => s.id === id)?.full_name ?? '');
  });

  ngOnInit(): void {
    this.api.meta().subscribe({
      next: (m) => {
        this.classrooms.set(m.classrooms);
        this.staff.set(m.staff);
        if (m.own_staff_id) {
          this.scope.set('staff');
          this.scopeId.set(m.own_staff_id);
          this.load();
        }
      },
      error: () => this.toast.error('دریافت اطلاعات انجام نشد.'),
    });
  }

  onScope(v: 'classroom' | 'staff'): void {
    this.scope.set(v);
    this.scopeId.set(null);
    this.days.set([]);
  }

  shift(weeks: number): void {
    this.start.set(addDays(this.start(), weeks * 7));
    this.load();
  }

  today(): void {
    this.start.set(weekStart(toIso(new Date())));
    this.load();
  }

  load(): void {
    const id = this.scopeId();
    if (!id) return;
    this.loading.set(true);
    this.api.view(this.scope(), id, this.start(), addDays(this.start(), 6)).subscribe({
      next: (r) => {
        this.days.set(r.days);
        this.periods.set(r.periods);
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
