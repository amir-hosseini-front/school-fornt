import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { JalaliDateInputComponent } from '../../shared/jalali-date-input.component';
import { currentJalali, faDigits } from '../../shared/jalali';
import { ReportChartComponent } from './report-chart.component';
import { JALALI_MONTH_NAMES, Row, fmtValue, triggerDownload } from './reports.models';
import { ReportsService } from './reports.service';
import { ScheduleFormComponent } from './schedule-form.component';

/** فهرست گزارش‌ها، فیلتر، نمایش و خروجی (CSV / Excel / PDF) */
@Component({
  selector: 'app-reports-page',
  standalone: true,
  imports: [FormsModule, JalaliDateInputComponent, ReportChartComponent, ScheduleFormComponent],
  template: `
    <div class="mx-auto max-w-6xl">
      <div class="mb-4 print:hidden">
        <h1 class="text-xl font-bold">گزارش‌ها</h1>
        <p class="mt-1 text-sm text-slate-500">گزارش را انتخاب و فیلتر کنید؛ خروجی CSV، Excel و PDF (چاپ) در دسترس است.</p>
      </div>

      <div class="grid gap-4 lg:grid-cols-[17rem_1fr]">
        <aside class="card h-fit p-3 print:hidden">
          @for (g of groups(); track g.name) {
            <h2 class="mb-1 mt-2 px-2 text-xs font-bold text-slate-500 first:mt-0">{{ g.name }}</h2>
            <ul class="space-y-0.5">
              @for (r of g.items; track r['key']) {
                <li>
                  <button type="button" class="w-full rounded-lg px-3 py-2 text-start text-sm"
                    [class]="current()?.['key'] === r['key'] ? 'bg-brand-50 font-medium text-brand-800 dark:bg-brand-900/30 dark:text-brand-300' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'"
                    (click)="select(r)">{{ r['title'] }}</button>
                </li>
              }
            </ul>
          } @empty {
            <p class="p-3 text-sm text-slate-500">گزارشی در دسترس شما نیست.</p>
          }
        </aside>

        <section>
          @if (current(); as def) {
            <div class="card mb-4 p-4 print:hidden">
              <h2 class="font-bold">{{ def['title'] }}</h2>
              <p class="mt-1 text-xs text-slate-500">{{ def['description'] }}</p>
              <div class="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                @if (has('from')) { <div><label class="label">از تاریخ</label><app-jalali-date-input [(ngModel)]="filters['from']" name="fFrom" /></div> }
                @if (has('to')) { <div><label class="label">تا تاریخ</label><app-jalali-date-input [(ngModel)]="filters['to']" name="fTo" /></div> }
                @if (has('grade_id')) {
                  <div>
                    <label class="label">پایه</label>
                    <select class="input" [(ngModel)]="filters['grade_id']" (ngModelChange)="filters['classroom_id'] = null" name="fGrade">
                      <option [ngValue]="null">همه</option>@for (g of lookups()['grades']; track g['id']) { <option [ngValue]="g['id']">{{ g['name'] }}</option> }
                    </select>
                  </div>
                }
                @if (has('classroom_id')) {
                  <div>
                    <label class="label">کلاس</label>
                    <select class="input" [(ngModel)]="filters['classroom_id']" name="fClass">
                      <option [ngValue]="null">همه</option>@for (c of classrooms(); track c['id']) { <option [ngValue]="c['id']">{{ c['name'] }}</option> }
                    </select>
                  </div>
                }
                @if (has('subject_id')) {
                  <div>
                    <label class="label">درس</label>
                    <select class="input" [(ngModel)]="filters['subject_id']" name="fSubject">
                      <option [ngValue]="null">همه</option>@for (s of lookups()['subjects']; track s['id']) { <option [ngValue]="s['id']">{{ s['name'] }}</option> }
                    </select>
                  </div>
                }
                @if (has('staff_id')) {
                  <div>
                    <label class="label">معلم</label>
                    <select class="input" [(ngModel)]="filters['staff_id']" name="fStaff">
                      <option [ngValue]="null">همه</option>@for (t of lookups()['teachers']; track t['id']) { <option [ngValue]="t['id']">{{ t['full_name'] }}</option> }
                    </select>
                  </div>
                }
                @if (has('min_absences')) { <div><label class="label">حداقل تعداد غیبت</label><input class="input" type="number" min="1" [(ngModel)]="filters['min_absences']" name="fMin" /></div> }
                @if (has('level')) {
                  <div>
                    <label class="label">سطح ریسک</label>
                    <select class="input" [(ngModel)]="filters['level']" name="fLevel"><option [ngValue]="null">همه</option><option value="high">پرخطر</option><option value="medium">متوسط</option></select>
                  </div>
                }
                @if (has('window_days')) { <div><label class="label">بازهٔ تحلیل (روز)</label><input class="input" type="number" min="7" max="180" [(ngModel)]="filters['window_days']" name="fWin" /></div> }
                @if (has('jalali_year')) { <div><label class="label">سال شمسی</label><input class="input" type="number" min="1300" max="1600" [(ngModel)]="filters['jalali_year']" name="fJy" /></div> }
                @if (has('jalali_month')) {
                  <div>
                    <label class="label">ماه</label>
                    <select class="input" [(ngModel)]="filters['jalali_month']" name="fJm"><option [ngValue]="null">همهٔ ماه‌ها</option>@for (m of months; track m; let i = $index) { <option [ngValue]="i + 1">{{ m }}</option> }</select>
                  </div>
                }
              </div>
              <div class="mt-4 flex flex-wrap gap-2">
                <button type="button" class="btn btn-primary" [disabled]="loading()" (click)="run()">{{ loading() ? 'در حال اجرا…' : 'اجرای گزارش' }}</button>
                @if (result()) {
                  <button type="button" class="btn btn-secondary" (click)="exportAs('csv')">CSV</button>
                  <button type="button" class="btn btn-secondary" (click)="exportAs('xlsx')">Excel</button>
                  <button type="button" class="btn btn-secondary" (click)="print()">PDF / چاپ</button>
                  @if (canManage()) { <button type="button" class="btn btn-ghost" (click)="scheduleOpen.set(true)">زمان‌بندی ارسال</button> }
                }
              </div>
            </div>

            @if (result(); as r) {
              <h2 class="mb-2 text-lg font-bold">{{ r['title'] }}</h2>
              @if (r['summary']?.length) {
                <div class="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  @for (s of r['summary']; track s['label']) {
                    <div class="card p-3"><p class="text-xs text-slate-500">{{ s['label'] }}</p><p class="mt-1 text-lg font-bold">{{ fmt(s['type'], s['value']) }}</p></div>
                  }
                </div>
              }
              @if (r['chart']) { <div class="card mb-4 p-4"><app-report-chart [spec]="r['chart']" /></div> }

              <div class="card overflow-hidden">
                <table class="rtable w-full min-w-[40rem] text-sm">
                  <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
                    <tr>@for (c of r['columns']; track c['key']) { <th class="px-4 py-3 text-start font-medium">{{ c['label'] }}</th> }</tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                    @for (row of r['rows']; track $index) {
                      <tr>@for (c of r['columns']; track c['key']) { <td class="px-4 py-2" [attr.data-label]="c['label']">{{ fmt(c['type'], row[c['key']]) }}</td> }</tr>
                    } @empty {
                      <tr><td [attr.colspan]="r['columns'].length" class="px-4 py-10 text-center text-slate-500">دادهای برای این فیلترها پیدا نشد.</td></tr>
                    }
                  </tbody>
                </table>
              </div>
              <p class="mt-2 text-xs text-slate-500">{{ fa(r['rows'].length) }} ردیف</p>
            }
          } @else {
            <p class="card p-10 text-center text-slate-500">یک گزارش را از فهرست انتخاب کنید.</p>
          }
        </section>
      </div>
    </div>

    @if (scheduleOpen()) {
      <app-schedule-form [model]="{ name: current()?.['title'], report_key: current()?.['key'] }" [extraFilters]="extraFilters()" [reports]="defs()" [users]="lookups()['users'] ?? []"
        (saved)="scheduleOpen.set(false)" (closed)="scheduleOpen.set(false)" />
    }
  `,
})
export class ReportsPageComponent {
  private api = inject(ReportsService);
  private toast = inject(ToastService);
  private auth = inject(AuthService);

  fa = faDigits;
  fmt = fmtValue;
  months = JALALI_MONTH_NAMES;

  defs = signal<Row[]>([]);
  lookups = signal<Row>({ grades: [], classrooms: [], subjects: [], teachers: [], users: [] });
  current = signal<Row | null>(null);
  result = signal<Row | null>(null);
  loading = signal(false);
  scheduleOpen = signal(false);
  filters: Row = {};

  constructor() {
    this.api.catalog().subscribe({ next: (c) => { this.defs.set(c['reports']); this.lookups.set(c['lookups']); }, error: () => this.toast.error('دریافت فهرست گزارش‌ها انجام نشد.') });
  }

  canManage(): boolean { return this.auth.can('reports.manage'); }

  groups(): { name: string; items: Row[] }[] {
    const map = new Map<string, Row[]>();
    for (const d of this.defs()) map.set(d['group'], [...(map.get(d['group']) ?? []), d]);
    return [...map.entries()].map(([name, items]) => ({ name, items }));
  }

  classrooms(): Row[] {
    const g = this.filters['grade_id'];
    return (this.lookups()['classrooms'] as Row[]).filter((c) => !g || c['grade_id'] === g);
  }

  has(k: string): boolean { return !!this.current()?.['filters']?.includes(k); }

  select(def: Row): void {
    this.current.set(def);
    this.result.set(null);
    const today = new Date();
    const from = new Date(today.getTime() - 29 * 86400000);
    this.filters = { from: from.toISOString().slice(0, 10), to: today.toISOString().slice(0, 10), grade_id: null, classroom_id: null, subject_id: null, staff_id: null, min_absences: 3, level: null, window_days: 30, jalali_year: currentJalali()[0], jalali_month: null };
    this.run();
  }

  private active(): Row {
    const keys: string[] = this.current()?.['filters'] ?? [];
    const out: Row = {};
    for (const k of keys) if (this.filters[k] !== null && this.filters[k] !== undefined && this.filters[k] !== '') out[k] = this.filters[k];
    return out;
  }

  /** فیلترهای غیرتاریخی برای انتقال به زمان‌بندی */
  extraFilters(): Row {
    const f = this.active();
    delete f['from'];
    delete f['to'];
    return f;
  }

  run(): void {
    const def = this.current();
    if (!def) return;
    this.loading.set(true);
    this.api.run(def['key'], this.active()).subscribe({
      next: (r) => { this.result.set(r); this.loading.set(false); },
      error: (e) => { this.loading.set(false); this.toast.error(e?.error?.message ?? 'اجرای گزارش انجام نشد.'); },
    });
  }

  exportAs(format: 'csv' | 'xlsx'): void {
    const def = this.current();
    if (!def) return;
    this.api.export(def['key'], this.active(), format).subscribe({
      next: (blob) => triggerDownload(blob, `${def['title']}.${format}`),
      error: async (e) => {
        let msg = 'خروجی گرفته نشد.';
        try { msg = JSON.parse(await (e.error as Blob).text()).message ?? msg; } catch { /* پاسخ غیر JSON */ }
        this.toast.error(msg);
      },
    });
  }

  print(): void { window.print(); }
}
