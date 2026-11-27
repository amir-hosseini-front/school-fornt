import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { ToastService } from '../core/toast.service';
import { ColumnDef, FieldDef, Option } from './crud.types';
import { DynamicFormComponent } from './dynamic-form.component';
import { faDigits, faMoney } from './jalali';
import { JalaliPipe, JalaliTimePipe } from './jalali.pipe';

export interface PanelAction {
  label: string;
  run: (row: any, panel: ResourcePanelComponent) => void;
  show?: (row: any) => boolean;
  danger?: boolean;
}

export interface PanelFilter {
  key: string;
  label: string;
  options: Option[];
}

export interface PanelConfig {
  endpoint: string;
  /** مفرد، برای دکمه‌ها: «خودرو» */
  singular: string;
  columns: ColumnDef[];
  fields: FieldDef[];
  searchable?: boolean;
  /** پارامترهای ثابت درخواست */
  params?: Record<string, string | number>;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  actions?: PanelAction[];
  filters?: PanelFilter[];
  /** تبدیل مقدار فرم پیش از ارسال */
  payload?: (value: Record<string, any>, editing: any | null) => Record<string, any>;
  /** مقدار اولیهٔ فرم جدید */
  defaults?: Record<string, any>;
}

/**
 * پنل عمومی فهرست + فرم (برای جاهایی که چند منبع در تب‌ها کنار هم‌اند).
 * نسخهٔ قابل‌جاسازی CrudPageComponent: تنظیمات از ورودی cfg می‌آید و عملیات اضافه‌ی هر ردیف با actions.
 */
@Component({
  selector: 'app-resource-panel',
  standalone: true,
  imports: [FormsModule, DynamicFormComponent, JalaliPipe, JalaliTimePipe],
  template: `
    <div class="card overflow-hidden">
      <div class="flex flex-wrap items-end gap-3 border-b border-slate-100 p-3 dark:border-slate-800">
        @if (cfg().searchable) {
          <div class="min-w-48 flex-1"><label class="label">جست‌وجو</label><input class="input" type="search" [ngModel]="query" (ngModelChange)="onSearch($event)" name="rpSearch" aria-label="جست‌وجو" /></div>
        }
        @for (f of cfg().filters ?? []; track f.key) {
          <div><label class="label">{{ f.label }}</label>
            <select class="input" [ngModel]="filterValues()[f.key] ?? ''" (ngModelChange)="setFilter(f.key, $event)" [name]="'rpf-' + f.key">
              <option value="">همه</option>@for (o of f.options; track o.value) { <option [value]="o.value">{{ o.label }}</option> }
            </select></div>
        }
        <span class="flex-1"></span>
        @if (cfg().canCreate !== false && !readonly()) { <button type="button" class="btn btn-primary" (click)="openCreate()">افزودن {{ cfg().singular }}</button> }
      </div>

      <div class="overflow-x-auto">
        <table class="rtable w-full text-sm">
          <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
            <tr>
              @for (c of cfg().columns; track c.key) { <th class="px-4 py-3 text-start font-medium">{{ c.label }}</th> }
              <th class="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            @for (r of rows(); track r.id) {
              <tr>
                @for (c of cfg().columns; track c.key) {
                  <td class="px-4 py-2.5" [attr.data-label]="c.label">
                    @switch (c.type) {
                      @case ('date') { {{ val(r, c) | jalali }} }
                      @case ('datetime') { {{ val(r, c) | jalaliTime }} }
                      @case ('money') { {{ money(val(r, c)) }} }
                      @case ('bool') { <span [class]="val(r, c) ? 'badge badge-ok' : 'badge'">{{ val(r, c) ? 'بله' : 'خیر' }}</span> }
                      @case ('badge') { <span class="badge">{{ badge(r, c) }}</span> }
                      @default { {{ show(val(r, c)) }} }
                    }
                  </td>
                }
                <td class="px-4 py-2" data-label="">
                  <div class="flex flex-wrap justify-end gap-1">
                    @for (a of cfg().actions ?? []; track a.label) {
                      @if (!a.show || a.show(r)) { <button type="button" class="btn btn-ghost px-2 py-1" [class.text-red-600]="a.danger" (click)="a.run(r, this)">{{ a.label }}</button> }
                    }
                    @if (cfg().canEdit !== false && !readonly()) { <button type="button" class="btn btn-ghost px-2 py-1" (click)="openEdit(r)">ویرایش</button> }
                    @if (cfg().canDelete !== false && !readonly()) { <button type="button" class="btn btn-ghost px-2 py-1 text-red-600" (click)="remove(r)">حذف</button> }
                  </div>
                </td>
              </tr>
            } @empty {
              <tr><td [attr.colspan]="cfg().columns.length + 1" class="px-4 py-10 text-center text-slate-500">{{ loading() ? 'در حال بارگذاری…' : 'موردی ثبت نشده است.' }}</td></tr>
            }
          </tbody>
        </table>
      </div>

      @if (lastPage() > 1) {
        <div class="flex items-center justify-between border-t border-slate-100 p-3 text-sm dark:border-slate-800">
          <button type="button" class="btn btn-secondary" [disabled]="page() <= 1" (click)="go(page() - 1)">قبلی</button>
          <span class="text-slate-500">صفحهٔ {{ fa(page()) }} از {{ fa(lastPage()) }} — {{ fa(total()) }} مورد</span>
          <button type="button" class="btn btn-secondary" [disabled]="page() >= lastPage()" (click)="go(page() + 1)">بعدی</button>
        </div>
      }
    </div>

    @if (modalOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" (keydown.escape)="modalOpen.set(false)">
        <div class="card max-h-[90vh] w-full max-w-2xl overflow-auto p-5">
          <h2 class="mb-3 font-bold">{{ editing() ? 'ویرایش' : 'افزودن' }} {{ cfg().singular }}</h2>
          <app-dynamic-form [fields]="cfg().fields" [value]="formValue()" [errors]="errors()" [generalError]="formError()" [saving]="saving()" [showCancel]="true" (submitted)="save($event)" (cancelled)="modalOpen.set(false)" />
        </div>
      </div>
    }
  `,
})
export class ResourcePanelComponent {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  cfg = input.required<PanelConfig>();
  /** با تغییر این عدد، فهرست دوباره بارگذاری می‌شود */
  reloadKey = input(0);
  /** فقط‌خواندنی: دکمه‌های افزودن/ویرایش/حذف نمایش داده نمی‌شود */
  readonly = input(false);

  fa = faDigits;
  rows = signal<any[]>([]);
  loading = signal(false);
  page = signal(1);
  lastPage = signal(1);
  total = signal(0);
  query = '';
  filterValues = signal<Record<string, string>>({});

  modalOpen = signal(false);
  editing = signal<any | null>(null);
  formValue = signal<Record<string, any> | null>(null);
  saving = signal(false);
  errors = signal<Record<string, string[]>>({});
  formError = signal('');
  private timer: any;

  constructor() {
    effect(() => {
      this.reloadKey();
      this.cfg();
      untracked(() => this.load());
    });
  }

  load(): void {
    this.loading.set(true);
    const params: Record<string, string | number> = { ...(this.cfg().params ?? {}), page: this.page() };
    if (this.query) params['search'] = this.query;
    for (const [k, v] of Object.entries(this.filterValues())) if (v !== '') params[k] = v;
    this.api.list(this.cfg().endpoint, params).subscribe({
      next: (res) => { this.rows.set(res.data); this.lastPage.set(res.last_page ?? 1); this.total.set(res.total ?? res.data.length); this.loading.set(false); },
      error: () => { this.loading.set(false); this.toast.error('دریافت اطلاعات انجام نشد.'); },
    });
  }

  onSearch(v: string): void {
    this.query = v.trim();
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { this.page.set(1); this.load(); }, 300);
  }

  setFilter(k: string, v: string): void { this.filterValues.update((f) => ({ ...f, [k]: v })); this.page.set(1); this.load(); }
  go(p: number): void { this.page.set(p); this.load(); }

  val(row: any, c: ColumnDef): any { return (c.path ?? c.key).split('.').reduce((o: any, k: string) => (o == null ? o : o[k]), row); }
  show(v: any): string { return v === null || v === undefined || v === '' ? '—' : String(v); }
  badge(row: any, c: ColumnDef): string { const v = this.val(row, c); return c.map?.[v] ?? this.show(v); }
  money(v: any): string { return v === null || v === undefined || v === '' ? '—' : faMoney(v); }

  openCreate(): void { this.editing.set(null); this.errors.set({}); this.formError.set(''); this.formValue.set({ ...(this.cfg().defaults ?? {}) }); this.modalOpen.set(true); }
  openEdit(row: any): void { this.editing.set(row); this.errors.set({}); this.formError.set(''); this.formValue.set({ ...row }); this.modalOpen.set(true); }

  save(value: Record<string, any>): void {
    const body = this.cfg().payload ? this.cfg().payload!(value, this.editing()) : value;
    this.saving.set(true);
    this.errors.set({});
    const req = this.editing() ? this.api.update(this.cfg().endpoint, this.editing().id, body) : this.api.create(this.cfg().endpoint, body);
    req.subscribe({
      next: () => { this.saving.set(false); this.modalOpen.set(false); this.toast.success('ذخیره شد.'); this.load(); },
      error: (e) => { this.saving.set(false); this.errors.set(e?.error?.errors ?? {}); this.formError.set(e?.error?.message ?? 'ذخیره انجام نشد.'); },
    });
  }

  remove(row: any): void {
    if (!confirm('این مورد حذف شود؟')) return;
    this.api.remove(this.cfg().endpoint, row.id).subscribe({
      next: () => { this.toast.success('حذف شد.'); this.load(); },
      error: (e) => this.toast.error(e?.error?.message ?? 'حذف انجام نشد.'),
    });
  }
}
