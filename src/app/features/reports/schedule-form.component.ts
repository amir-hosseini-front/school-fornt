import { Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { FREQ_LABELS, Row, WEEKDAY_LABELS } from './reports.models';
import { ReportsService } from './reports.service';

/** فرم ایجاد/ویرایش گزارش زمان‌بندی‌شده (نمایش مودال) */
@Component({
  selector: 'app-schedule-form',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="fixed inset-0 z-50 overflow-auto bg-slate-950/50 p-4" role="dialog" aria-modal="true">
      <div class="card mx-auto my-8 w-full max-w-xl p-5">
        <h2 class="mb-4 font-bold">{{ model()['id'] ? 'ویرایش زمان‌بندی' : 'زمان‌بندی ارسال گزارش' }}</h2>

        <label class="label">عنوان</label>
        <input class="input" [(ngModel)]="form['name']" name="sName" />

        <label class="label mt-3">گزارش</label>
        <select class="input" [(ngModel)]="form['report_key']" name="sKey" [disabled]="!!model()['id']" (ngModelChange)="onKey()">
          <option value="">انتخاب…</option>
          @for (r of reports(); track r['key']) { <option [value]="r['key']">{{ r['title'] }}</option> }
        </select>

        <div class="mt-3 grid gap-3 sm:grid-cols-3">
          <div>
            <label class="label">تکرار</label>
            <select class="input" [(ngModel)]="form['frequency']" name="sFreq">@for (k of freqKeys; track k) { <option [value]="k">{{ freqs[k] }}</option> }</select>
          </div>
          @if (form['frequency'] === 'weekly') {
            <div>
              <label class="label">روز هفته</label>
              <select class="input" [(ngModel)]="form['weekday']" name="sWeekday">@for (d of weekdays; track d) { <option [ngValue]="d">{{ weekdayLabels[d] }}</option> }</select>
            </div>
          }
          @if (form['frequency'] === 'monthly') {
            <div><label class="label">روز ماه (میلادی)</label><input class="input" type="number" min="1" max="31" [(ngModel)]="form['month_day']" name="sMonthDay" /></div>
          }
          <div><label class="label">ساعت ارسال</label><input class="input" type="number" min="0" max="23" [(ngModel)]="form['send_hour']" name="sHour" /></div>
        </div>

        @if (hasPeriod()) {
          <div class="mt-3">
            <label class="label">بازهٔ گزارش (چند روز اخیر)</label>
            <input class="input" type="number" min="1" max="366" [(ngModel)]="form['period_days']" name="sPeriod" />
            <p class="mt-1 text-xs text-slate-500">هر بار اجرا، بازه نسبت به همان روز محاسبه می‌شود.</p>
          </div>
        }

        <p class="label mt-3">گیرندگان</p>
        <div class="grid max-h-40 gap-1 overflow-auto rounded-lg border border-slate-100 p-2 text-sm dark:border-slate-800 sm:grid-cols-2">
          @for (u of users(); track u['id']) {
            <label class="flex items-center gap-2"><input type="checkbox" [checked]="hasUser(u['id'])" (change)="toggleUser(u['id'])" /> {{ u['name'] }}</label>
          }
        </div>
        <label class="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" [(ngModel)]="form['is_active']" name="sActive" /> فعال است</label>
        <p class="mt-2 text-xs text-slate-500">گیرندگان اعلان درون‌برنامه‌ای می‌گیرند (در صورت داشتن پروندهٔ کارمندی) و فایل را از «گزارش‌های ارسالی» دریافت می‌کنند.</p>

        <div class="mt-4 flex justify-end gap-2">
          <button type="button" class="btn btn-secondary" (click)="closed.emit()">انصراف</button>
          <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="save()">ذخیره</button>
        </div>
      </div>
    </div>
  `,
})
export class ScheduleFormComponent {
  private api = inject(ReportsService);
  private toast = inject(ToastService);

  model = input.required<Row>();
  extraFilters = input<Row>({});
  reports = input<Row[]>([]);
  users = input<Row[]>([]);
  saved = output<void>();
  closed = output<void>();

  freqs = FREQ_LABELS;
  freqKeys = Object.keys(FREQ_LABELS);
  weekdayLabels = WEEKDAY_LABELS;
  weekdays = [6, 7, 1, 2, 3, 4, 5];
  saving = signal(false);
  form: Row = {};

  ngOnInit(): void {
    const m = this.model();
    const f = { ...(m['filters'] ?? this.extraFilters()) };
    this.form = {
      name: m['name'] ?? '', report_key: m['report_key'] ?? '', frequency: m['frequency'] ?? 'weekly', weekday: m['weekday'] ?? 6, month_day: m['month_day'] ?? 1,
      send_hour: m['send_hour'] ?? 7, period_days: f['period_days'] ?? 30, recipient_user_ids: [...(m['recipient_user_ids'] ?? [])], is_active: m['is_active'] ?? true,
    };
    delete f['period_days'];
    delete f['from'];
    delete f['to'];
    this.extra = f;
  }

  private extra: Row = {};

  def(): Row | undefined { return this.reports().find((r) => r['key'] === this.form['report_key']); }
  hasPeriod(): boolean { return !!this.def()?.['filters']?.includes('from'); }
  onKey(): void { this.extra = {}; if (!this.form['name']) this.form['name'] = this.def()?.['title'] ?? ''; }

  hasUser(id: number): boolean { return this.form['recipient_user_ids'].includes(id); }

  toggleUser(id: number): void {
    const cur: number[] = this.form['recipient_user_ids'];
    this.form['recipient_user_ids'] = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
  }

  save(): void {
    if (!this.form['name']?.trim()) return this.toast.error('عنوان را بنویسید.');
    if (!this.form['report_key']) return this.toast.error('گزارش را انتخاب کنید.');
    if (this.form['recipient_user_ids'].length === 0) return this.toast.error('حداقل یک گیرنده انتخاب کنید.');

    const filters: Row = { ...this.extra };
    if (this.hasPeriod()) filters['period_days'] = this.form['period_days'] || 30;

    const body = {
      name: this.form['name'], report_key: this.form['report_key'], frequency: this.form['frequency'],
      weekday: this.form['frequency'] === 'weekly' ? this.form['weekday'] : null, month_day: this.form['frequency'] === 'monthly' ? this.form['month_day'] : null,
      send_hour: this.form['send_hour'], recipient_user_ids: this.form['recipient_user_ids'], is_active: this.form['is_active'], filters,
    };

    this.saving.set(true);
    const id = this.model()['id'];
    (id ? this.api.updateSchedule(id, body) : this.api.createSchedule(body)).subscribe({
      next: () => { this.saving.set(false); this.toast.success('زمان‌بندی ذخیره شد.'); this.saved.emit(); },
      error: (e) => { this.saving.set(false); this.toast.error(e?.error?.message ?? 'ذخیره انجام نشد.'); },
    });
  }
}
