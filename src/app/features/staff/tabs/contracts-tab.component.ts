import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { AuthService } from '../../../core/auth.service';
import { ToastService } from '../../../core/toast.service';
import { FieldDef } from '../../../shared/crud.types';
import { DynamicFormComponent } from '../../../shared/dynamic-form.component';
import { faMoney } from '../../../shared/jalali';
import { JalaliPipe } from '../../../shared/jalali.pipe';
import { Contract } from '../../payroll/payroll.models';
import { PAY_TYPE_LABELS } from '../../payroll/payroll.models';
import { PayrollService } from '../../payroll/payroll.service';
import { Staff } from '../staff.models';

const CONTRACT_FIELDS: FieldDef[] = [
  { key: 'pay_type', label: 'نوع حقوق', type: 'select', required: true, default: 'monthly', options: [
    { value: 'monthly', label: 'حقوق ماهانه' },
    { value: 'hourly', label: 'حق‌التدریس (ساعتی)' },
  ] },
  { key: 'base_salary', label: 'حقوق ماهانه (ریال)', type: 'number', hint: 'برای نوع «ماهانه»' },
  { key: 'hourly_rate', label: 'نرخ هر ساعت تدریس (ریال)', type: 'number', hint: 'برای نوع «ساعتی»' },
  { key: 'overtime_rate', label: 'نرخ هر ساعت اضافه‌کاری (ریال)', type: 'number', hint: 'اگر خالی باشد، اضافه‌کاری محاسبه نمی‌شود' },
  { key: 'insurance_percent', label: 'درصد بیمه سهم کارمند', type: 'number', default: 0 },
  { key: 'tax_percent', label: 'درصد مالیات', type: 'number', default: 0, hint: 'طبق قوانین روز و نظر حسابدار تنظیم شود' },
  { key: 'starts_on', label: 'شروع قرارداد', type: 'date', required: true },
  { key: 'ends_on', label: 'پایان قرارداد', type: 'date' },
  { key: 'is_active', label: 'قرارداد فعال است', type: 'checkbox', default: true },
  { key: 'notes', label: 'توضیحات', type: 'textarea' },
];

const ITEM_FIELDS: FieldDef[] = [
  { key: 'type', label: 'نوع', type: 'select', required: true, default: 'allowance', options: [
    { value: 'allowance', label: 'مزایا' },
    { value: 'deduction', label: 'کسورات' },
  ] },
  { key: 'title', label: 'عنوان (مثلاً حق مسکن)', type: 'text', required: true },
  { key: 'amount', label: 'مبلغ ماهانه (ریال)', type: 'number', required: true },
];

@Component({
  selector: 'app-contracts-tab',
  standalone: true,
  imports: [DynamicFormComponent, JalaliPipe],
  template: `
    <div class="space-y-4">
      <p class="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
        اطلاعات حقوق فقط برای کاربران دارای دسترسی «حقوق و دستمزد» نمایش داده می‌شود و در تاریخچه عمومی پرونده ثبت نمی‌شود.
      </p>

      @for (c of contracts(); track c.id) {
        <article class="card p-4">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 class="font-bold">
                {{ payTypes[c.pay_type] }}
                <span [class]="c.is_active ? 'badge badge-ok ms-2' : 'badge ms-2'">{{ c.is_active ? 'فعال' : 'غیرفعال' }}</span>
              </h3>
              <p class="mt-1 text-sm text-slate-500">
                از {{ c.starts_on | jalali }}@if (c.ends_on) { تا {{ c.ends_on | jalali }} } @else { — بدون تاریخ پایان }
              </p>
            </div>
            @if (canManage) {
              <div class="flex gap-1">
                <button type="button" class="btn btn-ghost px-2 py-1" (click)="openEdit(c)">ویرایش</button>
                <button type="button" class="btn btn-danger px-2 py-1" (click)="removeContract(c)">حذف</button>
              </div>
            }
          </div>

          <dl class="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            @if (c.pay_type === 'monthly') { <div><dt class="text-xs text-slate-500">حقوق ماهانه</dt><dd>{{ money(c.base_salary) }} ریال</dd></div> }
            @else { <div><dt class="text-xs text-slate-500">نرخ هر ساعت تدریس</dt><dd>{{ money(c.hourly_rate) }} ریال</dd></div> }
            <div><dt class="text-xs text-slate-500">نرخ اضافه‌کاری (ساعتی)</dt><dd>{{ c.overtime_rate === null ? '—' : money(c.overtime_rate) + ' ریال' }}</dd></div>
            <div><dt class="text-xs text-slate-500">بیمه / مالیات</dt><dd>{{ money(c.insurance_percent) }}٪ / {{ money(c.tax_percent) }}٪</dd></div>
          </dl>

          <h4 class="mb-2 mt-4 text-sm font-bold">مزایا و کسورات ثابت ماهانه</h4>
          <ul class="divide-y divide-slate-100 text-sm dark:divide-slate-800">
            @for (i of c.items; track i.id) {
              <li class="flex items-center justify-between gap-3 py-2">
                <span>
                  <span [class]="i.type === 'allowance' ? 'badge badge-ok me-2' : 'badge me-2 bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300'">{{ i.type === 'allowance' ? 'مزایا' : 'کسر' }}</span>{{ i.title }}
                </span>
                <span class="flex items-center gap-2">
                  {{ money(i.amount) }} ریال
                  @if (canManage) { <button type="button" class="btn btn-ghost px-2 py-1" (click)="removeItem(c, i.id)" [attr.aria-label]="'حذف ' + i.title">حذف</button> }
                </span>
              </li>
            } @empty {
              <li class="py-2 text-slate-500">موردی ثبت نشده است.</li>
            }
          </ul>

          @if (canManage) {
            @if (itemFor() === c.id) {
              <div class="mt-3 rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                <app-dynamic-form
                  [fields]="itemFields" [errors]="errors()" [generalError]="generalError()" [saving]="saving()"
                  [showCancel]="true" submitLabel="افزودن" (submitted)="addItem(c, $event)" (cancelled)="itemFor.set(null)"
                />
              </div>
            } @else {
              <button type="button" class="btn btn-secondary mt-3" (click)="itemFor.set(c.id)">افزودن مزایا یا کسر</button>
            }
          }
        </article>
      } @empty {
        <p class="card p-6 text-center text-sm text-slate-500">
          @if (loading()) { در حال بارگذاری… } @else { هنوز قراردادی ثبت نشده است. بدون قرارداد فعال، فیش حقوقی ساخته نمی‌شود. }
        </p>
      }

      @if (canManage) {
        @if (formOpen()) {
          <div class="card p-5">
            <h3 class="mb-3 font-bold">{{ editing() ? 'ویرایش' : 'ثبت' }} قرارداد</h3>
            <app-dynamic-form
              [fields]="contractFields" [value]="editing()" [errors]="errors()" [generalError]="generalError()" [saving]="saving()"
              [showCancel]="true" submitLabel="ذخیره" (submitted)="saveContract($event)" (cancelled)="closeForm()"
            />
          </div>
        } @else {
          <button type="button" class="btn btn-secondary" (click)="openNew()">ثبت قرارداد جدید</button>
        }
      }
    </div>
  `,
})
export class ContractsTabComponent implements OnInit {
  private svc = inject(PayrollService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  staff = input.required<Staff>();

  money = faMoney;
  payTypes = PAY_TYPE_LABELS;
  contractFields = CONTRACT_FIELDS;
  itemFields = ITEM_FIELDS;

  contracts = signal<Contract[]>([]);
  loading = signal(true);
  formOpen = signal(false);
  editing = signal<Contract | null>(null);
  itemFor = signal<number | null>(null);
  saving = signal(false);
  errors = signal<Record<string, string[]>>({});
  generalError = signal('');

  get canManage(): boolean {
    return this.auth.can('payroll.manage');
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.svc.contracts(this.staff().id).subscribe({
      next: (r) => {
        this.contracts.set(r.data);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت قراردادها انجام نشد.');
      },
    });
  }

  openNew(): void {
    this.editing.set(null);
    this.formOpen.set(true);
  }

  openEdit(c: Contract): void {
    this.editing.set(c);
    this.formOpen.set(true);
  }

  closeForm(): void {
    this.formOpen.set(false);
    this.editing.set(null);
    this.errors.set({});
    this.generalError.set('');
  }

  saveContract(value: Record<string, any>): void {
    const body = { ...value, staff_id: this.staff().id };
    const current = this.editing();
    this.run(current ? this.svc.updateContract(current.id, body) : this.svc.createContract(body), () => {
      this.closeForm();
      this.toast.success('قرارداد ذخیره شد.');
    });
  }

  addItem(c: Contract, value: Record<string, any>): void {
    this.run(this.svc.addItem(c.id, value), () => {
      this.itemFor.set(null);
      this.toast.success('اضافه شد.');
    });
  }

  removeItem(c: Contract, itemId: number): void {
    this.svc.deleteItem(c.id, itemId).subscribe({
      next: () => this.load(),
      error: () => this.toast.error('حذف انجام نشد.'),
    });
  }

  removeContract(c: Contract): void {
    if (!confirm('این قرارداد حذف شود؟ فیش‌های ساخته‌شده قبلی تغییر نمی‌کنند.')) return;
    this.svc.deleteContract(c.id).subscribe({
      next: () => {
        this.toast.success('حذف شد.');
        this.load();
      },
      error: () => this.toast.error('حذف انجام نشد.'),
    });
  }

  private run(req: any, done: () => void): void {
    this.errors.set({});
    this.generalError.set('');
    this.saving.set(true);
    req.subscribe({
      next: () => {
        this.saving.set(false);
        done();
        this.load();
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        if (e.status === 422 && e.error?.errors) this.errors.set(e.error.errors);
        else this.generalError.set(e.error?.message ?? 'ذخیره انجام نشد.');
      },
    });
  }
}
