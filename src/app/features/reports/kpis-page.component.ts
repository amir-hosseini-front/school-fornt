import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { KPI_STATUS_LABELS, Row, fmtValue, kpiBadge } from './reports.models';
import { ReportsService } from './reports.service';

/** تعریف شاخص‌های عملکرد (KPI) با هدف و آستانهٔ هشدار */
@Component({
  selector: 'app-kpis-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-5xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">شاخص‌های عملکرد (KPI)</h1>
          <p class="mt-1 text-sm text-slate-500">برای هر شاخص هدف تعیین کنید؛ وضعیت آن در داشبورد با رنگ نمایش داده می‌شود.</p>
        </div>
        <button type="button" class="btn btn-primary" (click)="open()">شاخص جدید</button>
      </div>

      <div class="card overflow-hidden">
        <table class="rtable w-full text-sm">
          <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
            <tr>
              <th class="px-4 py-3 text-start font-medium">شاخص</th><th class="px-4 py-3 text-start font-medium">معیار</th><th class="px-4 py-3 text-start font-medium">هدف</th>
              <th class="px-4 py-3 text-start font-medium">هشدار</th><th class="px-4 py-3 text-start font-medium">مقدار فعلی</th><th class="px-4 py-3 text-start font-medium">وضعیت</th><th class="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            @for (k of rows(); track k['id']) {
              <tr>
                <td class="px-4 py-3 font-medium" data-label="شاخص">{{ k['name'] }} @if (!k['is_active']) { <span class="badge">غیرفعال</span> }<br /><span class="text-xs font-normal text-slate-500">{{ k['description'] }}</span></td>
                <td class="px-4 py-3 text-xs" data-label="معیار">{{ k['metric_label'] }}</td>
                <td class="px-4 py-3" data-label="هدف">{{ k['comparator'] === 'gte' ? '≥' : '≤' }} {{ fa(k['target']) }}</td>
                <td class="px-4 py-3" data-label="هشدار">{{ k['warn_threshold'] !== null ? fa(k['warn_threshold']) : '—' }}</td>
                <td class="px-4 py-3 font-bold" data-label="مقدار فعلی">{{ k['unit'] === '%' ? fmt('percent', k['value']) : fmt('number', k['value']) }}</td>
                <td class="px-4 py-3" data-label="وضعیت"><span [class]="badge(k['status'])">{{ statuses[k['status']] }}</span></td>
                <td class="px-4 py-2" data-label="">
                  <div class="flex justify-end gap-1">
                    <button type="button" class="btn btn-ghost px-2 py-1" (click)="open(k)">ویرایش</button>
                    <button type="button" class="btn btn-danger px-2 py-1" (click)="remove(k)">حذف</button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr><td colspan="7" class="px-4 py-10 text-center text-slate-500">شاخصی تعریف نشده است.</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    @if (formOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
        <div class="card w-full max-w-lg p-5">
          <h2 class="mb-4 font-bold">{{ editing() ? 'ویرایش شاخص' : 'شاخص جدید' }}</h2>
          <label class="label">نام</label>
          <input class="input" [(ngModel)]="form['name']" name="kName" />
          <label class="label mt-3">توضیحات</label>
          <input class="input" [(ngModel)]="form['description']" name="kDesc" />
          <label class="label mt-3">معیار سنجش</label>
          <select class="input" [(ngModel)]="form['metric']" name="kMetric">
            @for (m of metrics(); track m['key']) { <option [value]="m['key']">{{ m['label'] }}</option> }
          </select>
          <div class="mt-3 grid gap-3 sm:grid-cols-3">
            <div>
              <label class="label">جهت مطلوب</label>
              <select class="input" [(ngModel)]="form['comparator']" name="kCmp"><option value="gte">بیشتر بهتر (≥ هدف)</option><option value="lte">کمتر بهتر (≤ هدف)</option></select>
            </div>
            <div><label class="label">هدف</label><input class="input" type="number" [(ngModel)]="form['target']" name="kTarget" /></div>
            <div><label class="label">آستانهٔ هشدار</label><input class="input" type="number" [(ngModel)]="form['warn_threshold']" name="kWarn" /></div>
          </div>
          <p class="mt-1 text-xs text-slate-500">مقدار بین هدف و آستانهٔ هشدار «هشدار» و فراتر از آن «نامطلوب» است.</p>
          <label class="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" [(ngModel)]="form['is_active']" name="kActive" /> فعال (نمایش در داشبورد)</label>
          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="btn btn-secondary" (click)="formOpen.set(false)">انصراف</button>
            <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="save()">ذخیره</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class KpisPageComponent {
  private api = inject(ReportsService);
  private toast = inject(ToastService);

  fa = faDigits;
  fmt = fmtValue;
  badge = kpiBadge;
  statuses = KPI_STATUS_LABELS;

  rows = signal<Row[]>([]);
  metrics = signal<Row[]>([]);
  saving = signal(false);
  formOpen = signal(false);
  editing = signal<number | null>(null);
  form: Row = {};

  constructor() {
    this.load();
  }

  load(): void {
    this.api.kpis().subscribe({ next: (r) => { this.rows.set(r['data']); this.metrics.set(r['metrics']); } });
  }

  open(k?: Row): void {
    this.editing.set(k?.['id'] ?? null);
    this.form = k
      ? { name: k['name'], description: k['description'] ?? '', metric: k['metric'], comparator: k['comparator'], target: k['target'], warn_threshold: k['warn_threshold'], is_active: k['is_active'] }
      : { name: '', description: '', metric: this.metrics()[0]?.['key'] ?? '', comparator: 'gte', target: null, warn_threshold: null, is_active: true };
    this.formOpen.set(true);
  }

  save(): void {
    if (!this.form['name']?.trim()) return this.toast.error('نام را بنویسید.');
    if (this.form['target'] === null || this.form['target'] === '') return this.toast.error('هدف را وارد کنید.');
    this.saving.set(true);
    const id = this.editing();
    const body = { ...this.form, warn_threshold: this.form['warn_threshold'] === '' ? null : this.form['warn_threshold'] };
    (id ? this.api.updateKpi(id, body) : this.api.createKpi(body)).subscribe({
      next: () => { this.toast.success('ذخیره شد.'); this.saving.set(false); this.formOpen.set(false); this.load(); },
      error: (e) => { this.saving.set(false); this.toast.error(e?.error?.message ?? 'ذخیره انجام نشد.'); },
    });
  }

  remove(k: Row): void {
    if (!confirm('این شاخص حذف شود؟')) return;
    this.api.deleteKpi(k['id']).subscribe({ next: () => { this.toast.success('حذف شد.'); this.load(); }, error: () => this.toast.error('حذف انجام نشد.') });
  }
}
