import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliDateInputComponent } from '../../shared/jalali-date-input.component';
import { DAY_NAMES, addDays, extractError, jalaliLabel, timeFa, toIso, weekdayOf } from './timetable.models';
import { TimetableService } from './timetable.service';

/** برنامه مطالعه فردی: افزودن دستی + پیشنهاد خودکار بر اساس تکالیف و امتحان‌های پیش‌رو */
@Component({
  selector: 'app-study-plan',
  standalone: true,
  imports: [FormsModule, RouterLink, JalaliDateInputComponent],
  template: `
    <div class="mx-auto max-w-3xl">
      <a routerLink="/my-schedule" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← برنامه من</a>
      <h1 class="mb-4 mt-2 text-xl font-bold">برنامه مطالعه من</h1>

      <section class="card mb-5 p-4" aria-labelledby="sg-h">
        <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 id="sg-h" class="font-bold">پیشنهاد برای ۷ روز آینده</h2>
          <button type="button" class="btn btn-secondary" [disabled]="loadingSug()" (click)="loadSuggestions()">{{ loadingSug() ? 'در حال محاسبه…' : suggestions() ? 'محاسبه دوباره' : 'پیشنهاد بده' }}</button>
        </div>
        <p class="text-xs text-slate-500">بر اساس تکالیف انجام‌نشده و امتحان‌های پیش‌رو، در ساعت‌های آزاد بعد از مدرسه (بدون هم‌پوشانی با کلاس و برنامه‌های ثبت‌شده).</p>

        @if (suggestions(); as list) {
          @if (list.length) {
            <ul class="mt-3 space-y-2">
              @for (s of list; track $index) {
                <li class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700">
                  <span>
                    <strong>{{ s.title }}</strong>
                    <span class="block text-xs text-slate-500">{{ dayName(s.date) }} {{ label(s.date) }} · {{ time(s.start_time) }}–{{ time(s.end_time) }} · {{ s.reason }}</span>
                  </span>
                  <button type="button" class="btn btn-primary px-3 py-1" (click)="addSuggestion(s)">افزودن</button>
                </li>
              }
            </ul>
            <button type="button" class="btn btn-secondary mt-3" (click)="addAll()">افزودن همه</button>
          } @else {
            <p class="mt-3 text-sm text-slate-500">فعلاً چیز تازه‌ای برای پیشنهاد نیست.</p>
          }
          @for (u of unplaced(); track $index) {
            <p class="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200" role="status">برای «{{ u.title }}» ({{ u.reason }}) جای خالی کافی پیدا نشد.</p>
          }
        }
      </section>

      <form class="card mb-5 grid gap-3 p-4 sm:grid-cols-4" (ngSubmit)="add()">
        <h2 class="font-bold sm:col-span-4">افزودن برنامه مطالعه</h2>
        <div class="sm:col-span-2">
          <label class="label" for="st-title">عنوان</label>
          <input id="st-title" type="text" class="input" placeholder="مثلاً مرور فصل ۳ ریاضی" [ngModel]="title()" (ngModelChange)="title.set($event)" [ngModelOptions]="{ standalone: true }" />
        </div>
        <div class="sm:col-span-2">
          <label class="label" for="st-subj">درس (اختیاری)</label>
          <select id="st-subj" class="input" [ngModel]="subjectId()" (ngModelChange)="subjectId.set($event)" [ngModelOptions]="{ standalone: true }">
            <option [ngValue]="null">—</option>
            @for (s of subjects(); track s.id) { <option [ngValue]="s.id">{{ s.name }}</option> }
          </select>
        </div>
        <div class="sm:col-span-2">
          <span class="label">تاریخ</span>
          <app-jalali-date-input name="st-date" [ngModel]="date()" (ngModelChange)="date.set($event)" [ngModelOptions]="{ standalone: true }" />
        </div>
        <div>
          <label class="label" for="st-from">از ساعت</label>
          <input id="st-from" type="time" dir="ltr" class="input" [ngModel]="from()" (ngModelChange)="from.set($event)" [ngModelOptions]="{ standalone: true }" />
        </div>
        <div>
          <label class="label" for="st-to">تا ساعت</label>
          <input id="st-to" type="time" dir="ltr" class="input" [ngModel]="to()" (ngModelChange)="to.set($event)" [ngModelOptions]="{ standalone: true }" />
        </div>
        @if (error()) { <p class="field-error sm:col-span-4" role="alert">{{ error() }}</p> }
        <div class="sm:col-span-4"><button type="submit" class="btn btn-primary" [disabled]="saving()">افزودن</button></div>
      </form>

      @for (g of groups(); track g.date) {
        <h2 class="mb-1 mt-4 text-sm font-bold text-slate-600 dark:text-slate-400">{{ dayName(g.date) }} {{ label(g.date) }}</h2>
        <ul class="space-y-1">
          @for (i of g.items; track i.id) {
            <li class="card flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
              <label class="flex items-center gap-2">
                <input type="checkbox" class="size-4 accent-brand-600" [checked]="i.is_done" (change)="toggle(i)" [attr.aria-label]="'انجام شد: ' + i.title" />
                <span [class.line-through]="i.is_done" [class.text-slate-400]="i.is_done">{{ i.title }}@if (i.subject_name) { <span class="text-slate-500"> — {{ i.subject_name }}</span> }</span>
              </label>
              <span class="flex items-center gap-2">
                <span class="text-xs text-slate-500">{{ time(i.start_time) }}–{{ time(i.end_time) }}</span>
                <button type="button" class="btn btn-ghost px-2 py-1 text-red-600" (click)="remove(i)" [attr.aria-label]="'حذف ' + i.title">حذف</button>
              </span>
            </li>
          }
        </ul>
      } @empty {
        <p class="card px-4 py-10 text-center text-slate-500">برنامه مطالعه‌ای برای ۲ هفته آینده ثبت نشده است.</p>
      }
    </div>
  `,
})
export class StudyPlanComponent implements OnInit {
  private api = inject(TimetableService);
  private lookups = inject(ApiService);
  private toast = inject(ToastService);

  fa = faDigits;
  time = (t: string) => timeFa(t);
  label = (iso: string) => jalaliLabel(String(iso).slice(0, 10));
  dayName = (iso: string) => DAY_NAMES[weekdayOf(String(iso).slice(0, 10))];

  items = signal<any[]>([]);
  subjects = signal<{ id: number; name: string }[]>([]);
  suggestions = signal<any[] | null>(null);
  unplaced = signal<{ title: string; reason: string }[]>([]);
  loadingSug = signal(false);

  title = signal('');
  subjectId = signal<number | null>(null);
  date = signal<string | null>(toIso(new Date()));
  from = signal('17:00');
  to = signal('17:45');
  saving = signal(false);
  error = signal('');

  groups = computed(() => {
    const map = new Map<string, any[]>();
    for (const i of this.items()) {
      const d = String(i.date).slice(0, 10);
      map.set(d, [...(map.get(d) ?? []), i]);
    }
    return [...map].map(([date, items]) => ({ date, items }));
  });

  ngOnInit(): void {
    this.lookups.all('structure/subjects').subscribe({ next: (r) => this.subjects.set(r.data), error: () => {} });
    this.load();
  }

  load(): void {
    const today = toIso(new Date());
    this.api.studyItems(today, addDays(today, 13)).subscribe({
      next: (r) => this.items.set(r.data),
      error: () => this.toast.error('دریافت برنامه مطالعه انجام نشد.'),
    });
  }

  loadSuggestions(): void {
    this.loadingSug.set(true);
    this.api.suggestions().subscribe({
      next: (r) => {
        this.suggestions.set(r.suggestions);
        this.unplaced.set(r.unplaced);
        this.loadingSug.set(false);
      },
      error: (e) => {
        this.loadingSug.set(false);
        this.toast.error(extractError(e, 'دریافت پیشنهادها انجام نشد.'));
      },
    });
  }

  private payload(s: any): any {
    return { date: s.date, start_time: s.start_time, end_time: s.end_time, subject_id: s.subject_id, title: s.title, source: s.source, source_id: s.source_id };
  }

  addSuggestion(s: any): void {
    this.api.createStudy(this.payload(s)).subscribe({
      next: () => {
        this.suggestions.update((l) => (l ?? []).filter((x) => x !== s));
        this.load();
      },
      error: (e) => this.toast.error(extractError(e, 'افزودن انجام نشد.')),
    });
  }

  addAll(): void {
    const list = [...(this.suggestions() ?? [])];
    let done = 0;
    const next = (): void => {
      const s = list.shift();
      if (!s) {
        this.toast.success(`${faDigits(done)} برنامه مطالعه اضافه شد.`);
        this.suggestions.set([]);
        this.load();
        return;
      }
      this.api.createStudy(this.payload(s)).subscribe({
        next: () => {
          done++;
          next();
        },
        error: () => next(), // تداخل احتمالی را رد می‌کند و ادامه می‌دهد
      });
    };
    next();
  }

  add(): void {
    this.error.set('');
    if (!this.title().trim() || !this.date() || !this.from() || !this.to()) {
      this.error.set('عنوان، تاریخ و ساعت‌ها را وارد کنید.');
      return;
    }
    this.saving.set(true);
    this.api.createStudy({ date: this.date(), start_time: this.from(), end_time: this.to(), subject_id: this.subjectId(), title: this.title().trim() }).subscribe({
      next: () => {
        this.saving.set(false);
        this.title.set('');
        this.load();
      },
      error: (e) => {
        this.saving.set(false);
        this.error.set(extractError(e, 'افزودن انجام نشد.'));
      },
    });
  }

  toggle(i: any): void {
    this.api.updateStudy(i.id, { is_done: !i.is_done }).subscribe({
      next: () => this.load(),
      error: (e) => this.toast.error(extractError(e, 'تغییر وضعیت انجام نشد.')),
    });
  }

  remove(i: any): void {
    this.api.deleteStudy(i.id).subscribe({ next: () => this.load(), error: (e) => this.toast.error(extractError(e, 'حذف انجام نشد.')) });
  }
}
