import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { ToastService } from '../../core/toast.service';
import { JalaliDateInputComponent } from '../../shared/jalali-date-input.component';
import { faDigits } from '../../shared/jalali';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { ClassbookService } from './classbook.service';

type Report = any;

@Component({
  selector: 'app-classbook-reports',
  standalone: true,
  imports: [FormsModule, JalaliDateInputComponent, JalaliPipe],
  template: `
    <div class="mx-auto max-w-5xl">
      <h1 class="mb-4 text-xl font-bold">گزارش‌های دفتر کلاسی</h1>

      <div class="mb-5 flex gap-1 border-b border-slate-200 dark:border-slate-800" role="tablist">
        @for (t of tabs; track t.id) {
          <button
            type="button" role="tab" [attr.aria-selected]="tab() === t.id"
            class="-mb-px border-b-2 px-4 py-2.5 text-sm font-medium"
            [class]="tab() === t.id ? 'border-brand-600 text-brand-800 dark:border-brand-400 dark:text-brand-300' : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'"
            (click)="tab.set(t.id)"
          >{{ t.label }}</button>
        }
      </div>

      @if (tab() === 'sessions') {
        <section>
          <div class="card mb-4 grid gap-4 p-4 sm:grid-cols-3">
            <div><span class="label">از تاریخ</span><app-jalali-date-input name="from" [ngModel]="from()" (ngModelChange)="from.set($event)" /></div>
            <div><span class="label">تا تاریخ</span><app-jalali-date-input name="to" [ngModel]="to()" (ngModelChange)="to.set($event)" /></div>
            <div>
              <label class="label" for="rp-class">کلاس</label>
              <select id="rp-class" class="input" [ngModel]="classroomId()" (ngModelChange)="classroomId.set($event)">
                <option [ngValue]="null">همه کلاس‌ها</option>
                @for (c of classrooms(); track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
              </select>
            </div>
            <div class="sm:col-span-3"><button type="button" class="btn btn-primary" [disabled]="loading()" (click)="loadSessions()">نمایش گزارش</button></div>
          </div>

          @if (report(); as r) {
            <div class="mb-4 grid grid-cols-2 gap-3">
              <div class="card p-4"><p class="text-xs text-slate-500">جلسات برگزارشده</p><p class="text-2xl font-bold text-brand-700 dark:text-brand-400">{{ fa(r.totals.held) }}</p></div>
              <div class="card p-4"><p class="text-xs text-slate-500">جلسات برگزارنشده</p><p class="text-2xl font-bold text-red-700 dark:text-red-400">{{ fa(r.totals.not_held) }}</p></div>
            </div>

            <div class="card mb-4 overflow-hidden">
              <table class="rtable w-full text-sm">
                <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                  <tr><th class="px-4 py-3 text-start font-medium">معلم</th><th class="px-4 py-3 text-start font-medium">برگزارشده</th><th class="px-4 py-3 text-start font-medium">برگزارنشده</th></tr>
                </thead>
                <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                  @for (s of r.by_staff; track s.staff_id) {
                    <tr><td data-label="معلم" class="px-4 py-3">{{ s.staff_name }}</td><td data-label="برگزارشده" class="px-4 py-3">{{ fa(s.held) }}</td><td data-label="برگزارنشده" class="px-4 py-3">{{ fa(s.not_held) }}</td></tr>
                  } @empty {
                    <tr><td colspan="3" class="px-4 py-8 text-center text-slate-500">در این بازه جلسه‌ای ثبت نشده است.</td></tr>
                  }
                </tbody>
              </table>
            </div>

            @if (r.not_held.length) {
              <h2 class="mb-2 font-bold">جلسات برگزارنشده</h2>
              <div class="card overflow-x-auto">
                <table class="rtable w-full min-w-[32rem] text-sm">
                  <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                    @for (n of r.not_held; track n.id) {
                      <tr>
                        <td data-label="تاریخ" class="px-4 py-3">{{ n.date | jalali }}</td>
                        <td data-label="کلاس و درس" class="px-4 py-3">{{ n.classroom }} — {{ n.subject }}</td>
                        <td data-label="معلم" class="px-4 py-3">{{ n.staff_name }}</td>
                        <td data-label="دلیل" class="px-4 py-3 text-slate-500">{{ n.reason }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          }
        </section>
      } @else {
        <section>
          <div class="card mb-4 grid gap-4 p-4 sm:grid-cols-3">
            <div>
              <label class="label" for="pg-class">کلاس</label>
              <select id="pg-class" class="input" [ngModel]="pgClass()" (ngModelChange)="pgClass.set($event)">
                <option [ngValue]="null">انتخاب کنید</option>
                @for (c of classrooms(); track c.id) { <option [ngValue]="c.id">{{ c.name }}{{ c.grade ? ' — ' + c.grade.name : '' }}</option> }
              </select>
            </div>
            <div>
              <label class="label" for="pg-subject">درس</label>
              <select id="pg-subject" class="input" [ngModel]="pgSubject()" (ngModelChange)="pgSubject.set($event)">
                <option [ngValue]="null">انتخاب کنید</option>
                @for (s of subjects(); track s.id) { <option [ngValue]="s.id">{{ s.name }}</option> }
              </select>
            </div>
            <div class="flex items-end"><button type="button" class="btn btn-primary" [disabled]="!pgClass() || !pgSubject() || loading()" (click)="loadProgress()">نمایش پیشرفت</button></div>
          </div>

          @if (error()) { <p class="field-error mb-3" role="alert">{{ error() }}</p> }

          @if (progress(); as p) {
            <div class="card mb-4 p-5">
              <div class="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                <strong>{{ fa(p.covered) }} از {{ fa(p.planned) }} سرفصل مصوب تدریس شده</strong>
                <span class="text-slate-500">جلسات برگزارشده {{ fa(p.sessions_held) }} · برگزارنشده {{ fa(p.sessions_not_held) }} · خارج از برنامه {{ fa(p.off_plan) }}</span>
              </div>
              <div class="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" role="progressbar" [attr.aria-valuenow]="percent()" aria-valuemin="0" aria-valuemax="100" aria-label="پیشرفت برنامه مصوب">
                <div class="h-full rounded-full bg-brand-600 dark:bg-brand-400" [style.width.%]="percent()"></div>
              </div>
              @if (!p.planned) { <p class="mt-3 text-sm text-slate-500">برای این پایه و درس سرفصل مصوبی تعریف نشده است. مدیر می‌تواند از «برنامه درسی مصوب» اضافه کند.</p> }
            </div>

            @if (p.items.length) {
              <ol class="card divide-y divide-slate-100 dark:divide-slate-800">
                @for (i of p.items; track i.id; let n = $index) {
                  <li class="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                    <span><span class="me-2 text-slate-400">{{ fa(n + 1) }}.</span>{{ i.title }}</span>
                    @if (i.covered) { <span class="badge badge-ok">تدریس شد — {{ i.covered_on | jalali }}</span> } @else { <span class="badge">هنوز تدریس نشده</span> }
                  </li>
                }
              </ol>
            }
          }
        </section>
      }
    </div>
  `,
})
export class ReportsPageComponent implements OnInit {
  private api = inject(ClassbookService);
  private lookups = inject(ApiService);
  private toast = inject(ToastService);

  fa = faDigits;
  tabs = [
    { id: 'sessions', label: 'جلسات برگزارشده و نشده' },
    { id: 'progress', label: 'پیشرفت برنامه مصوب' },
  ];
  tab = signal<'sessions' | 'progress'>('sessions');

  classrooms = signal<any[]>([]);
  subjects = signal<any[]>([]);
  loading = signal(false);
  error = signal('');

  from = signal<string | null>(null);
  to = signal<string | null>(null);
  classroomId = signal<number | null>(null);
  report = signal<Report | null>(null);

  pgClass = signal<number | null>(null);
  pgSubject = signal<number | null>(null);
  progress = signal<any | null>(null);

  ngOnInit(): void {
    this.lookups.all('structure/classrooms').subscribe({ next: (r) => this.classrooms.set(r.data), error: () => {} });
    this.lookups.all('structure/subjects').subscribe({ next: (r) => this.subjects.set(r.data), error: () => {} });
    this.loadSessions();
  }

  loadSessions(): void {
    this.loading.set(true);
    this.api.sessionsReport({ from: this.from(), to: this.to(), classroom_id: this.classroomId() }).subscribe({
      next: (r) => {
        this.report.set(r);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت گزارش انجام نشد.');
      },
    });
  }

  loadProgress(): void {
    this.error.set('');
    this.loading.set(true);
    this.api.progress(this.pgClass()!, this.pgSubject()!).subscribe({
      next: (r) => {
        this.progress.set(r);
        this.loading.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.loading.set(false);
        this.progress.set(null);
        this.error.set(e.error?.message ?? 'دریافت گزارش انجام نشد.');
      },
    });
  }

  percent(): number {
    const p = this.progress();
    return p && p.planned ? Math.round((p.covered / p.planned) * 100) : 0;
  }
}
