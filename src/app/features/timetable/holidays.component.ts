import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { JalaliDateInputComponent } from '../../shared/jalali-date-input.component';
import { currentJalali, faDigits, jalaliToIso } from '../../shared/jalali';
import { HOLIDAY_KINDS, extractError, jalaliLabel } from './timetable.models';
import { TimetableService } from './timetable.service';

/** تقویم تعطیلات: رسمی، تعطیلی مدرسه و تعطیلی یک کلاس */
@Component({
  selector: 'app-holidays',
  standalone: true,
  imports: [FormsModule, JalaliDateInputComponent],
  template: `
    <div class="mx-auto max-w-3xl">
      <h1 class="mb-4 text-xl font-bold">تعطیلات</h1>

      @if (manager()) {
        <form class="card mb-4 grid gap-3 p-4 sm:grid-cols-2" (ngSubmit)="save()">
          <div>
            <span class="label">از تاریخ</span>
            <app-jalali-date-input name="h-from" [ngModel]="from()" (ngModelChange)="from.set($event)" [ngModelOptions]="{ standalone: true }" />
          </div>
          <div>
            <span class="label">تا تاریخ (خالی = یک روز)</span>
            <app-jalali-date-input name="h-to" [ngModel]="to()" (ngModelChange)="to.set($event)" [ngModelOptions]="{ standalone: true }" />
          </div>
          <div>
            <label class="label" for="h-title">عنوان</label>
            <input id="h-title" type="text" class="input" [ngModel]="title()" (ngModelChange)="title.set($event)" [ngModelOptions]="{ standalone: true }" />
          </div>
          <div>
            <label class="label" for="h-kind">نوع</label>
            <select id="h-kind" class="input" [ngModel]="kind()" (ngModelChange)="kind.set($event)" [ngModelOptions]="{ standalone: true }">
              @for (k of kindKeys; track k) { <option [value]="k">{{ kinds[k] }}</option> }
            </select>
          </div>
          @if (kind() === 'class') {
            <div class="sm:col-span-2">
              <label class="label" for="h-class">کلاس</label>
              <select id="h-class" class="input" [ngModel]="classroomId()" (ngModelChange)="classroomId.set($event)" [ngModelOptions]="{ standalone: true }">
                <option [ngValue]="null">انتخاب کنید</option>
                @for (c of classrooms(); track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
              </select>
            </div>
          }
          @if (error()) { <p class="field-error sm:col-span-2" role="alert">{{ error() }}</p> }
          <div class="flex flex-wrap gap-2 sm:col-span-2">
            <button type="submit" class="btn btn-primary" [disabled]="saving()">افزودن تعطیلی</button>
          </div>
        </form>

        <section class="card mb-6 p-4" aria-label="افزودن تعطیلات ثابت شمسی">
          <h2 class="mb-2 font-bold">افزودن تعطیلات رسمی ثابت شمسی</h2>
          <p class="mb-3 text-sm text-slate-600 dark:text-slate-400">نوروز، ۱۲ و ۱۳ فروردین، ۱۴ و ۱۵ خرداد، ۲۲ بهمن و ۲۹ اسفند. تعطیلات قمری (تاسوعا، عاشورا، عید فطر و …) هر سال تغییر می‌کند و باید دستی ثبت شوند.</p>
          <div class="flex flex-wrap items-end gap-2">
            <div>
              <label class="label" for="h-year">سال شمسی</label>
              <input id="h-year" type="number" class="input w-28" min="1300" max="1500" [ngModel]="year()" (ngModelChange)="year.set($event)" [ngModelOptions]="{ standalone: true }" />
            </div>
            <button type="button" class="btn btn-secondary" (click)="addFixed()">افزودن</button>
          </div>
        </section>
      }

      <ul class="space-y-2">
        @for (h of rows(); track h.id) {
          <li class="card flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
            <span>
              <strong>{{ h.title }}</strong>
              <span class="badge ms-2">{{ kinds[h.kind] }}</span>
              <span class="block text-slate-500">{{ label(h.date_from) }}@if (h.date_to !== h.date_from) { تا {{ label(h.date_to) }} }@if (className(h.classroom_id); as cn) { — {{ cn }} }</span>
            </span>
            @if (manager()) { <button type="button" class="btn btn-ghost px-2 py-1 text-red-600" (click)="remove(h)" [attr.aria-label]="'حذف ' + h.title">حذف</button> }
          </li>
        } @empty {
          <li class="card px-4 py-10 text-center text-slate-500">تعطیلی ثبت نشده است.</li>
        }
      </ul>
    </div>
  `,
})
export class HolidaysComponent implements OnInit {
  private api = inject(TimetableService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  kinds = HOLIDAY_KINDS;
  kindKeys = Object.keys(HOLIDAY_KINDS);
  fa = faDigits;
  label = (iso: string) => jalaliLabel(String(iso).slice(0, 10), true);

  manager = computed(() => this.auth.can('timetable.manage'));
  rows = signal<any[]>([]);
  classrooms = signal<{ id: number; name: string }[]>([]);
  from = signal<string | null>(null);
  to = signal<string | null>(null);
  title = signal('');
  kind = signal('school');
  classroomId = signal<number | null>(null);
  year = signal(currentJalali()[0]);
  saving = signal(false);
  error = signal('');

  ngOnInit(): void {
    if (this.manager()) this.api.meta().subscribe({ next: (m) => this.classrooms.set(m.classrooms), error: () => {} });
    this.load();
  }

  className(id: number | null): string {
    return id ? (this.classrooms().find((c) => c.id === id)?.name ?? '') : '';
  }

  load(): void {
    this.api.holidays().subscribe({ next: (r) => this.rows.set(r.data), error: () => this.toast.error('دریافت تعطیلات انجام نشد.') });
  }

  save(): void {
    this.error.set('');
    if (!this.from() || !this.title().trim()) {
      this.error.set('تاریخ و عنوان را وارد کنید.');
      return;
    }
    this.saving.set(true);
    this.api
      .createHoliday({ date_from: this.from(), date_to: this.to() || this.from(), title: this.title().trim(), kind: this.kind(), classroom_id: this.kind() === 'class' ? this.classroomId() : null })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.toast.success('تعطیلی ثبت شد.');
          this.title.set('');
          this.load();
        },
        error: (e) => {
          this.saving.set(false);
          this.error.set(extractError(e, 'ثبت انجام نشد.'));
        },
      });
  }

  addFixed(): void {
    const y = Number(this.year());
    if (!y || y < 1300 || y > 1500) {
      this.toast.error('سال شمسی معتبر وارد کنید.');
      return;
    }
    // [ماه، روز شروع، روز پایان، عنوان]
    const fixed: [number, number, number, string][] = [
      [1, 1, 4, 'نوروز'], [1, 12, 12, 'روز جمهوری اسلامی'], [1, 13, 13, 'سیزده‌بدر'],
      [3, 14, 14, 'رحلت امام خمینی'], [3, 15, 15, 'قیام ۱۵ خرداد'], [11, 22, 22, 'پیروزی انقلاب اسلامی'], [12, 29, 29, 'ملی شدن صنعت نفت'],
    ];
    const items = fixed.map(([m, d1, d2, t]) => ({ date_from: jalaliToIso(y, m, d1), date_to: jalaliToIso(y, m, d2), title: t, kind: 'official' }));
    this.api.bulkHolidays(items).subscribe({
      next: (r) => {
        this.toast.success(`${faDigits(r.added)} تعطیلی اضافه شد.`);
        this.load();
      },
      error: (e) => this.toast.error(extractError(e, 'افزودن انجام نشد.')),
    });
  }

  remove(h: any): void {
    if (!confirm(`«${h.title}» حذف شود؟`)) return;
    this.api.deleteHoliday(h.id).subscribe({
      next: () => {
        this.toast.success('حذف شد.');
        this.load();
      },
      error: (e) => this.toast.error(extractError(e, 'حذف انجام نشد.')),
    });
  }
}
