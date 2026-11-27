import { Component, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { FREQ_LABELS, Row, WEEKDAY_LABELS, fmtDateTime, triggerDownload } from './reports.models';
import { ReportsService } from './reports.service';
import { ScheduleFormComponent } from './schedule-form.component';

/** گزارش‌های ارسالی (برای همه) و تعریف زمان‌بندی (مدیریت) */
@Component({
  selector: 'app-schedules-page',
  standalone: true,
  imports: [ScheduleFormComponent],
  template: `
    <div class="mx-auto max-w-6xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">گزارش‌های ارسالی و زمان‌بندی</h1>
          <p class="mt-1 text-sm text-slate-500">گزارش‌هایی که به‌صورت خودکار برای مسئولان تولید می‌شوند</p>
        </div>
        @if (canManage() && tab() === 'schedules') { <button type="button" class="btn btn-primary" (click)="open()">زمان‌بندی جدید</button> }
      </div>

      @if (canManage()) {
        <div class="mb-4 flex gap-1 border-b border-slate-200 dark:border-slate-800">
          @for (t of tabs; track t.id) {
            <button type="button" class="border-b-2 px-4 py-2 text-sm"
              [class]="tab() === t.id ? 'border-brand-600 font-medium text-brand-800 dark:border-brand-400 dark:text-brand-300' : 'border-transparent text-slate-500'"
              (click)="tab.set(t.id)">{{ t.label }}</button>
          }
        </div>
      }

      @if (tab() === 'runs') {
        <div class="card overflow-hidden">
          <table class="rtable w-full text-sm">
            <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
              <tr><th class="px-4 py-3 text-start font-medium">گزارش</th><th class="px-4 py-3 text-start font-medium">زمان تولید</th><th class="px-4 py-3 text-start font-medium">ردیف</th><th class="px-4 py-3 text-start font-medium">خلاصه</th><th class="px-4 py-3"></th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (r of runs(); track r['id']) {
                <tr>
                  <td class="px-4 py-3 font-medium" data-label="گزارش">{{ r['title'] }}</td>
                  <td class="px-4 py-3 text-slate-500" data-label="زمان تولید">{{ dt(r['generated_at']) }}</td>
                  <td class="px-4 py-3" data-label="ردیف">{{ fa(r['row_count']) }}</td>
                  <td class="px-4 py-3 text-xs text-slate-500" data-label="خلاصه">@for (s of (r['summary'] ?? []).slice(0, 2); track s['label']) { <span class="me-3">{{ s['label'] }}: {{ s['value'] }}</span> }</td>
                  <td class="px-4 py-2" data-label=""><div class="flex justify-end"><button type="button" class="btn btn-secondary px-2 py-1" (click)="download(r)">دریافت CSV</button></div></td>
                </tr>
              } @empty {
                <tr><td colspan="5" class="px-4 py-10 text-center text-slate-500">گزارشی برای شما ارسال نشده است.</td></tr>
              }
            </tbody>
          </table>
        </div>
      } @else {
        <div class="card overflow-hidden">
          <table class="rtable w-full text-sm">
            <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
              <tr><th class="px-4 py-3 text-start font-medium">عنوان</th><th class="px-4 py-3 text-start font-medium">گزارش</th><th class="px-4 py-3 text-start font-medium">زمان‌بندی</th><th class="px-4 py-3 text-start font-medium">گیرندگان</th><th class="px-4 py-3 text-start font-medium">آخرین اجرا</th><th class="px-4 py-3"></th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (s of schedules(); track s['id']) {
                <tr>
                  <td class="px-4 py-3 font-medium" data-label="عنوان">{{ s['name'] }} @if (!s['is_active']) { <span class="badge">غیرفعال</span> }</td>
                  <td class="px-4 py-3" data-label="گزارش">{{ s['report_title'] }}</td>
                  <td class="px-4 py-3" data-label="زمان‌بندی">{{ when(s) }}</td>
                  <td class="px-4 py-3 text-xs" data-label="گیرندگان">{{ s['recipients'].join('، ') }}</td>
                  <td class="px-4 py-3 text-xs" data-label="آخرین اجرا">{{ s['last_run_at'] ? dt(s['last_run_at']) : '—' }}
                    @if (s['last_status'] === 'failed') { <span class="badge badge-danger ms-1" [title]="s['last_error']">ناموفق</span> }</td>
                  <td class="px-4 py-2" data-label="">
                    <div class="flex justify-end gap-1">
                      <button type="button" class="btn btn-secondary px-2 py-1" [disabled]="busy()" (click)="runNow(s)">اجرای فوری</button>
                      <button type="button" class="btn btn-ghost px-2 py-1" (click)="open(s)">ویرایش</button>
                      <button type="button" class="btn btn-danger px-2 py-1" (click)="remove(s)">حذف</button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="px-4 py-10 text-center text-slate-500">زمان‌بندی‌ای تعریف نشده است.</td></tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>

    @if (formModel(); as m) {
      <app-schedule-form [model]="m" [reports]="defs()" [users]="users()" (saved)="formModel.set(null); load()" (closed)="formModel.set(null)" />
    }
  `,
})
export class SchedulesPageComponent {
  private api = inject(ReportsService);
  private toast = inject(ToastService);
  private auth = inject(AuthService);

  fa = faDigits;
  dt = fmtDateTime;
  tabs = [{ id: 'runs', label: 'گزارش‌های ارسالی' }, { id: 'schedules', label: 'زمان‌بندی‌ها' }];
  tab = signal('runs');

  runs = signal<Row[]>([]);
  schedules = signal<Row[]>([]);
  defs = signal<Row[]>([]);
  users = signal<Row[]>([]);
  formModel = signal<Row | null>(null);
  busy = signal(false);

  constructor() {
    this.load();
    if (this.canManage()) {
      this.api.catalog().subscribe({ next: (c) => { this.defs.set(c['reports']); this.users.set(c['lookups']['users']); } });
    }
  }

  canManage(): boolean { return this.auth.can('reports.manage'); }

  load(): void {
    this.api.runs().subscribe({ next: (r) => this.runs.set(r.data) });
    if (this.canManage()) this.api.schedules().subscribe({ next: (r) => this.schedules.set(r.data) });
  }

  when(s: Row): string {
    const h = `ساعت ${faDigits(s['send_hour'])}`;
    if (s['frequency'] === 'weekly') return `هفتگی، ${WEEKDAY_LABELS[s['weekday']]}، ${h}`;
    if (s['frequency'] === 'monthly') return `ماهانه، روز ${faDigits(s['month_day'])}، ${h}`;
    return `${FREQ_LABELS[s['frequency']]}، ${h}`;
  }

  open(s?: Row): void { this.formModel.set(s ?? {}); }

  runNow(s: Row): void {
    this.busy.set(true);
    this.api.runSchedule(s['id']).subscribe({
      next: () => { this.busy.set(false); this.toast.success('گزارش تولید و ارسال شد.'); this.load(); },
      error: (e) => { this.busy.set(false); this.toast.error(e?.error?.message ?? 'اجرا انجام نشد.'); },
    });
  }

  remove(s: Row): void {
    if (!confirm('این زمان‌بندی حذف شود؟')) return;
    this.api.deleteSchedule(s['id']).subscribe({ next: () => { this.toast.success('حذف شد.'); this.load(); }, error: () => this.toast.error('حذف انجام نشد.') });
  }

  download(r: Row): void {
    this.api.downloadRun(r['id']).subscribe({ next: (b) => triggerDownload(b, `${r['title']}.csv`), error: () => this.toast.error('دریافت فایل انجام نشد.') });
  }
}
