import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { Period, extractError } from './timetable.models';
import { TimetableService } from './timetable.service';

/** تعریف زنگ‌ها و زنگ تفریح */
@Component({
  selector: 'app-periods',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="mx-auto max-w-3xl">
      <a routerLink="/timetable/editor" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← ویرایش برنامه هفتگی</a>
      <h1 class="mb-4 mt-2 text-xl font-bold">زنگ‌ها</h1>

      <form class="card mb-5 grid gap-3 p-4 sm:grid-cols-5" (ngSubmit)="save()">
        <div class="sm:col-span-2">
          <label class="label" for="p-name">عنوان</label>
          <input id="p-name" class="input" type="text" placeholder="مثلاً زنگ اول" [ngModel]="name()" (ngModelChange)="name.set($event)" [ngModelOptions]="{ standalone: true }" />
        </div>
        <div>
          <label class="label" for="p-kind">نوع</label>
          <select id="p-kind" class="input" [ngModel]="kind()" (ngModelChange)="kind.set($event)" [ngModelOptions]="{ standalone: true }">
            <option value="lesson">زنگ درس</option>
            <option value="break">تفریح / استراحت</option>
          </select>
        </div>
        <div>
          <label class="label" for="p-from">شروع</label>
          <input id="p-from" class="input" type="time" dir="ltr" [ngModel]="start()" (ngModelChange)="start.set($event)" [ngModelOptions]="{ standalone: true }" />
        </div>
        <div>
          <label class="label" for="p-to">پایان</label>
          <input id="p-to" class="input" type="time" dir="ltr" [ngModel]="end()" (ngModelChange)="end.set($event)" [ngModelOptions]="{ standalone: true }" />
        </div>
        @if (error()) { <p class="field-error sm:col-span-5" role="alert">{{ error() }}</p> }
        <div class="flex gap-2 sm:col-span-5">
          <button type="submit" class="btn btn-primary" [disabled]="saving()">{{ editId() ? 'ذخیره تغییر' : 'افزودن زنگ' }}</button>
          @if (editId()) { <button type="button" class="btn btn-secondary" (click)="reset()">انصراف</button> }
        </div>
      </form>

      <div class="card overflow-hidden">
        <table class="w-full text-sm">
          <caption class="sr-only">فهرست زنگ‌ها</caption>
          <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
            <tr><th scope="col" class="px-4 py-3 text-start font-medium">عنوان</th><th scope="col" class="px-4 py-3 text-start font-medium">ساعت</th><th scope="col" class="px-4 py-3 text-start font-medium">نوع</th><th scope="col" class="px-4 py-3"><span class="sr-only">عملیات</span></th></tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            @for (p of rows(); track p.id) {
              <tr>
                <td class="px-4 py-3">{{ p.name }}</td>
                <td class="px-4 py-3" dir="ltr">{{ fa(p.start_time) }} – {{ fa(p.end_time) }}</td>
                <td class="px-4 py-3">{{ p.kind === 'lesson' ? 'درس' : 'استراحت' }}</td>
                <td class="px-4 py-3 text-end">
                  <button type="button" class="btn btn-ghost px-2 py-1" (click)="edit(p)" [attr.aria-label]="'ویرایش ' + p.name">ویرایش</button>
                  <button type="button" class="btn btn-ghost px-2 py-1 text-red-600" (click)="remove(p)" [attr.aria-label]="'حذف ' + p.name">حذف</button>
                </td>
              </tr>
            } @empty {
              <tr><td colspan="4" class="px-4 py-10 text-center text-slate-500">هنوز زنگی تعریف نشده است.</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class PeriodsComponent implements OnInit {
  private api = inject(TimetableService);
  private toast = inject(ToastService);

  fa = faDigits;
  rows = signal<Period[]>([]);
  editId = signal<number | null>(null);
  name = signal('');
  kind = signal<'lesson' | 'break'>('lesson');
  start = signal('08:00');
  end = signal('08:45');
  saving = signal(false);
  error = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.periods().subscribe({ next: (r) => this.rows.set(r.data), error: () => this.toast.error('دریافت زنگ‌ها انجام نشد.') });
  }

  edit(p: Period): void {
    this.editId.set(p.id);
    this.name.set(p.name);
    this.kind.set(p.kind);
    this.start.set(p.start_time);
    this.end.set(p.end_time);
    this.error.set('');
  }

  reset(): void {
    this.editId.set(null);
    this.name.set('');
    this.error.set('');
    // پیشنهاد: زنگ بعدی از پایان آخرین زنگ شروع شود
    const last = this.rows().at(-1);
    if (last) {
      this.start.set(last.end_time);
      this.end.set(last.end_time);
    }
  }

  save(): void {
    this.error.set('');
    if (!this.name().trim() || !this.start() || !this.end()) {
      this.error.set('عنوان و ساعت‌های شروع و پایان را وارد کنید.');
      return;
    }
    const body = { name: this.name().trim(), kind: this.kind(), start_time: this.start(), end_time: this.end() };
    this.saving.set(true);
    const id = this.editId();
    (id ? this.api.updatePeriod(id, body) : this.api.createPeriod(body)).subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.success('زنگ ذخیره شد.');
        this.editId.set(null);
        this.name.set('');
        this.load();
      },
      error: (e) => {
        this.saving.set(false);
        this.error.set(extractError(e, 'ذخیره انجام نشد.'));
      },
    });
  }

  remove(p: Period): void {
    if (!confirm(`زنگ «${p.name}» حذف شود؟`)) return;
    this.api.deletePeriod(p.id).subscribe({
      next: () => {
        this.toast.success('زنگ حذف شد.');
        this.load();
      },
      error: (e) => this.toast.error(extractError(e, 'حذف انجام نشد.')),
    });
  }
}
