import { HttpErrorResponse } from '@angular/common/http';
import { Component, HostListener, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';
import { CrudConfig, ColumnDef, FieldDef, Option } from './crud.types';
import { IconComponent } from './icon.component';
import { JalaliDateInputComponent } from './jalali-date-input.component';
import { JalaliPipe } from './jalali.pipe';
import { faDigits } from './jalali';

/**
 * صفحه عمومی فهرست + فرم افزودن/ویرایش.
 * تنظیمات هر منبع از route.data['crud'] خوانده می‌شود (CrudConfig).
 */
@Component({
  selector: 'app-crud-page',
  standalone: true,
  imports: [ReactiveFormsModule, IconComponent, JalaliPipe, JalaliDateInputComponent],
  template: `
    <div class="mx-auto max-w-6xl">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-xl font-bold">{{ cfg.title }}</h1>
        @if (canManage) {
          <button type="button" class="btn btn-primary" (click)="openCreate()">
            <app-icon name="plus" [size]="18" /> افزودن {{ cfg.singular }}
          </button>
        }
      </div>

      @if (cfg.searchable !== false) {
        <div class="relative mb-4 max-w-sm">
          <span class="pointer-events-none absolute inset-y-0 start-3 flex items-center text-slate-400">
            <app-icon name="search" [size]="18" />
          </span>
          <input
            type="search"
            class="input ps-10"
            placeholder="جست‌وجو"
            aria-label="جست‌وجو"
            (input)="onSearch($any($event.target).value)"
          />
        </div>
      }

      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[32rem] text-sm">
            <thead class="border-b border-slate-200 bg-slate-50 text-start text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                @for (col of cfg.columns; track col.key) {
                  <th scope="col" class="px-4 py-3 text-start font-medium">{{ col.label }}</th>
                }
                @if (canManage) {
                  <th scope="col" class="w-28 px-4 py-3 text-start font-medium"><span class="sr-only">عملیات</span></th>
                }
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (row of rows(); track row.id) {
                <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  @for (col of cfg.columns; track col.key) {
                    <td [attr.data-label]="col.label" class="px-4 py-3">
                      @switch (col.type) {
                        @case ('date') { {{ val(row, col) | jalali }} }
                        @case ('bool') {
                          @if (val(row, col)) { <span class="badge badge-ok">بله</span> } @else { <span class="badge">خیر</span> }
                        }
                        @case ('badge') { <span class="badge">{{ badge(row, col) }}</span> }
                        @default { {{ show(val(row, col)) }} }
                      }
                    </td>
                  }
                  @if (canManage) {
                    <td data-label="" class="px-4 py-2">
                      <div class="flex justify-end gap-1">
                        <button type="button" class="btn-icon btn-ghost" (click)="openEdit(row)" [attr.aria-label]="'ویرایش ' + cfg.singular">
                          <app-icon name="edit" [size]="18" />
                        </button>
                        <button type="button" class="btn-icon btn-danger" (click)="remove(row)" [attr.aria-label]="'حذف ' + cfg.singular">
                          <app-icon name="trash" [size]="18" />
                        </button>
                      </div>
                    </td>
                  }
                </tr>
              } @empty {
                <tr>
                  <td [attr.colspan]="cfg.columns.length + (canManage ? 1 : 0)" class="px-4 py-12 text-center text-slate-500">
                    @if (loading()) {
                      در حال بارگذاری…
                    } @else if (query) {
                      موردی با این جست‌وجو پیدا نشد.
                    } @else if (canManage) {
                      هنوز {{ cfg.singular }}ی ثبت نشده است. با دکمه «افزودن {{ cfg.singular }}» شروع کنید.
                    } @else {
                      هنوز {{ cfg.singular }}ی ثبت نشده است.
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        @if (lastPage() > 1) {
          <div class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-sm dark:border-slate-800">
            <span class="text-slate-500">صفحه {{ fa(page()) }} از {{ fa(lastPage()) }} — {{ fa(total()) }} مورد</span>
            <div class="flex gap-2">
              <button type="button" class="btn btn-secondary" [disabled]="page() <= 1" (click)="go(page() - 1)">قبلی</button>
              <button type="button" class="btn btn-secondary" [disabled]="page() >= lastPage()" (click)="go(page() + 1)">بعدی</button>
            </div>
          </div>
        }
      </div>
    </div>

    @if (modalOpen()) {
      <div class="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 sm:items-center sm:p-4" (click)="closeModal()">
        <div
          class="card max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-b-none p-5 shadow-xl sm:rounded-b-xl"
          role="dialog"
          aria-modal="true" style="padding-bottom:max(1.25rem,env(safe-area-inset-bottom))"
          [attr.aria-label]="(editing() ? 'ویرایش ' : 'افزودن ') + cfg.singular"
          (click)="$event.stopPropagation()"
        >
          <div class="mb-4 flex items-center justify-between">
            <h2 class="text-lg font-bold">{{ editing() ? 'ویرایش' : 'افزودن' }} {{ cfg.singular }}</h2>
            <button type="button" class="btn-icon btn-ghost" (click)="closeModal()" aria-label="بستن">
              <app-icon name="x" [size]="18" />
            </button>
          </div>

          <form [formGroup]="form" (ngSubmit)="save()" class="grid gap-4 sm:grid-cols-2">
            @for (f of cfg.fields; track f.key) {
              <div [class.sm:col-span-2]="f.type === 'checkbox' || f.type === 'date' || f.type === 'text' || f.type === 'textarea'">
                @if (f.type === 'checkbox') {
                  <label class="flex items-center gap-2 text-sm">
                    <input type="checkbox" class="size-4 rounded accent-brand-600" [formControlName]="f.key" />
                    {{ f.label }}
                  </label>
                } @else {
                  <label class="label" [attr.for]="'f-' + f.key">
                    {{ f.label }} @if (f.required) { <span class="text-red-600 dark:text-red-400">*</span> }
                  </label>
                  @switch (f.type) {
                    @case ('select') {
                      <select class="input" [id]="'f-' + f.key" [formControlName]="f.key">
                        <option [ngValue]="null">انتخاب کنید</option>
                        @for (o of optionsFor(f); track o.value) {
                          <option [ngValue]="o.value">{{ o.label }}</option>
                        }
                      </select>
                    }
                    @case ('date') { <app-jalali-date-input [formControlName]="f.key" /> }
                    @case ('textarea') { <textarea rows="3" class="input" [id]="'f-' + f.key" [formControlName]="f.key"></textarea> }
                    @case ('number') { <input type="number" class="input" [id]="'f-' + f.key" [formControlName]="f.key" /> }
                    @default { <input type="text" class="input" [id]="'f-' + f.key" [formControlName]="f.key" /> }
                  }
                }
                @if (err(f.key); as e) { <p class="field-error">{{ e }}</p> }
              </div>
            }

            @if (formError()) {
              <p class="field-error sm:col-span-2">{{ formError() }}</p>
            }

            <div class="mt-2 flex justify-end gap-2 sm:col-span-2">
              <button type="button" class="btn btn-secondary" (click)="closeModal()">انصراف</button>
              <button type="submit" class="btn btn-primary" [disabled]="saving()">
                {{ saving() ? 'در حال ذخیره…' : 'ذخیره' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
})
export class CrudPageComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  private toast = inject(ToastService);
  private auth = inject(AuthService);

  cfg!: CrudConfig;
  form!: FormGroup;
  fa = faDigits;

  rows = signal<any[]>([]);
  loading = signal(false);
  page = signal(1);
  lastPage = signal(1);
  total = signal(0);
  query = '';

  modalOpen = signal(false);
  editing = signal<any | null>(null);
  saving = signal(false);
  errors = signal<Record<string, string[]>>({});
  formError = signal('');
  remoteOptions = signal<Record<string, Option[]>>({});

  private searchTimer: any;

  get canManage(): boolean {
    return this.auth.can(this.cfg.managePermission);
  }

  ngOnInit(): void {
    this.cfg = this.route.snapshot.data['crud'] as CrudConfig;
    this.buildForm();
    this.loadRemoteOptions();
    this.load();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeModal();
  }

  // ---------- فهرست ----------
  load(): void {
    this.loading.set(true);
    const params: Record<string, string | number> = { page: this.page() };
    if (this.query) params['search'] = this.query;

    this.api.list(this.cfg.endpoint, params).subscribe({
      next: (res) => {
        this.rows.set(res.data);
        this.lastPage.set(res.last_page);
        this.total.set(res.total);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت اطلاعات انجام نشد. دوباره تلاش کنید.');
      },
    });
  }

  onSearch(value: string): void {
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.query = value.trim();
      this.page.set(1);
      this.load();
    }, 300);
  }

  go(p: number): void {
    this.page.set(p);
    this.load();
  }

  val(row: any, col: ColumnDef): any {
    return (col.path ?? col.key).split('.').reduce((o, k) => (o == null ? o : o[k]), row);
  }

  badge(row: any, col: ColumnDef): string {
    const v = this.val(row, col);
    return col.map?.[v] ?? this.show(v);
  }

  show(v: any): string {
    return v === null || v === undefined || v === '' ? '—' : String(v);
  }

  // ---------- فرم ----------
  private buildForm(): void {
    const controls: Record<string, any> = {};
    for (const f of this.cfg.fields) {
      controls[f.key] = [this.defaultFor(f), f.required ? [Validators.required] : []];
    }
    this.form = this.fb.group(controls);
  }

  private defaultFor(f: FieldDef): any {
    if (f.default !== undefined) return f.default;
    return f.type === 'checkbox' ? false : null;
  }

  private loadRemoteOptions(): void {
    for (const f of this.cfg.fields) {
      if (f.optionsFrom) {
        const { endpoint, labelKey, labelFn } = f.optionsFrom;
        this.api.all(endpoint).subscribe((res) => {
          this.remoteOptions.update((o) => ({
            ...o,
            [f.key]: res.data.map((x: any) => ({ value: x.id, label: labelFn ? labelFn(x) : x[labelKey] })),
          }));
        });
      }
    }
  }

  optionsFor(f: FieldDef): Option[] {
    return this.remoteOptions()[f.key] ?? f.options ?? [];
  }

  err(key: string): string | null {
    return this.errors()[key]?.[0] ?? null;
  }

  openCreate(): void {
    this.editing.set(null);
    this.resetForm();
    this.modalOpen.set(true);
  }

  openEdit(row: any): void {
    this.editing.set(row);
    this.resetForm(row);
    this.modalOpen.set(true);
  }

  private resetForm(row?: any): void {
    this.errors.set({});
    this.formError.set('');
    const value: Record<string, any> = {};
    for (const f of this.cfg.fields) {
      value[f.key] = row ? (row[f.key] ?? this.defaultFor(f)) : this.defaultFor(f);
    }
    this.form.reset(value);
  }

  closeModal(): void {
    this.modalOpen.set(false);
  }

  save(): void {
    this.errors.set({});
    this.formError.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      const missing: Record<string, string[]> = {};
      for (const f of this.cfg.fields) {
        if (this.form.get(f.key)?.errors?.['required']) missing[f.key] = ['این فیلد الزامی است.'];
      }
      this.errors.set(missing);
      return;
    }

    const body = this.form.getRawValue();
    const editing = this.editing();
    this.saving.set(true);

    const request = editing
      ? this.api.update(this.cfg.endpoint, editing.id, body)
      : this.api.create(this.cfg.endpoint, body);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.modalOpen.set(false);
        this.toast.success(editing ? 'تغییرات ذخیره شد.' : `${this.cfg.singular} افزوده شد.`);
        this.load();
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        if (e.status === 422) {
          this.errors.set(e.error?.errors ?? {});
          if (!e.error?.errors) this.formError.set(e.error?.message ?? 'اطلاعات واردشده معتبر نیست.');
        } else {
          this.formError.set(e.error?.message ?? 'ذخیره انجام نشد. دوباره تلاش کنید.');
        }
      },
    });
  }

  remove(row: any): void {
    const label = this.show(this.val(row, this.cfg.columns[0]));
    if (!confirm(`«${label}» حذف شود؟`)) return;

    this.api.remove(this.cfg.endpoint, row.id).subscribe({
      next: () => {
        this.toast.success('حذف شد.');
        if (this.rows().length === 1 && this.page() > 1) this.page.update((p) => p - 1);
        this.load();
      },
      error: (e: HttpErrorResponse) => this.toast.error(e.error?.message ?? 'حذف انجام نشد.'),
    });
  }
}
