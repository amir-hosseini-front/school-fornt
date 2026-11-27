import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { FieldDef } from '../../shared/crud.types';
import { DynamicFormComponent } from '../../shared/dynamic-form.component';
import { IconComponent } from '../../shared/icon.component';
import { JALALI_MONTHS, faDigits, faMoney } from '../../shared/jalali';
import { PAYSLIP_STATUS_LABELS, PAY_TYPE_LABELS, Payslip, payslipStatusClass } from './payroll.models';
import { PayrollService } from './payroll.service';

@Component({
  selector: 'app-payslip-detail',
  standalone: true,
  imports: [RouterLink, IconComponent, DynamicFormComponent],
  template: `
    <div class="mx-auto max-w-3xl">
      <a routerLink="/payroll" class="text-sm text-brand-700 hover:underline dark:text-brand-400 print:hidden">← بازگشت به فهرست</a>

      @if (slip(); as p) {
        <div class="mb-4 mt-3 flex flex-wrap items-center justify-between gap-2 print:hidden">
          <span [class]="badge(p.status)">{{ statusLabels[p.status] }}</span>
          <div class="flex flex-wrap gap-2">
            <button type="button" class="btn btn-secondary" (click)="print()"><app-icon name="print" [size]="18" /> چاپ فیش</button>
            @if (canManage && p.status === 'draft') {
              <button type="button" class="btn btn-primary" (click)="finalize()">ثبت نهایی</button>
              <button type="button" class="btn btn-danger" (click)="remove()">حذف</button>
            }
            @if (canManage && p.status === 'final') {
              <button type="button" class="btn btn-primary" (click)="pay()">ثبت پرداخت</button>
            }
          </div>
        </div>

        <article class="print-area card w-full p-6">
          <header class="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <h1 class="text-lg font-bold">{{ schoolName() }}</h1>
              <p class="text-sm text-slate-500">فیش حقوقی {{ monthName() }} {{ fa(p.jalali_year) }}</p>
            </div>
            <div class="text-sm">
              <p class="font-bold">{{ p.staff?.full_name }}</p>
              <p class="text-slate-500">کد پرسنلی {{ p.staff?.personnel_code }}{{ p.staff?.job_title ? ' · ' + p.staff?.job_title : '' }}</p>
              <p class="text-slate-500">{{ payTypes[p.pay_type] }}</p>
            </div>
          </header>

          <div class="mt-4 grid gap-6 sm:grid-cols-2">
            <section>
              <h2 class="mb-2 text-sm font-bold text-brand-800 dark:text-brand-300">دریافتی‌ها</h2>
              <dl class="space-y-1.5 text-sm">
                <div class="flex justify-between gap-3">
                  <dt>{{ p.pay_type === 'hourly' ? 'حق‌التدریس (' + fa(p.worked_hours) + ' ساعت)' : 'حقوق پایه' }}</dt>
                  <dd>{{ money(p.base_amount) }}</dd>
                </div>
                @for (i of allowances(); track $index) {
                  <div class="flex justify-between gap-3"><dt>{{ i.title }}</dt><dd>{{ money(i.amount) }}</dd></div>
                }
                @if (p.overtime_amount) {
                  <div class="flex justify-between gap-3"><dt>اضافه‌کاری ({{ fa(p.overtime_hours) }} ساعت)</dt><dd>{{ money(p.overtime_amount) }}</dd></div>
                }
                @if (p.extra_allowance) {
                  <div class="flex justify-between gap-3"><dt>مزایای دستی</dt><dd>{{ money(p.extra_allowance) }}</dd></div>
                }
                @if (p.unpaid_deduction) {
                  <div class="flex justify-between gap-3 text-red-700 dark:text-red-300"><dt>کسر مرخصی بدون حقوق ({{ fa(p.unpaid_leave_days) }} روز)</dt><dd>− {{ money(p.unpaid_deduction) }}</dd></div>
                }
                <div class="flex justify-between gap-3 border-t border-slate-200 pt-1.5 font-bold dark:border-slate-800"><dt>جمع ناخالص</dt><dd>{{ money(p.gross) }}</dd></div>
              </dl>
            </section>

            <section>
              <h2 class="mb-2 text-sm font-bold text-brand-800 dark:text-brand-300">کسورات</h2>
              <dl class="space-y-1.5 text-sm">
                <div class="flex justify-between gap-3"><dt>بیمه ({{ fa(p.insurance_percent) }}٪)</dt><dd>{{ money(p.insurance) }}</dd></div>
                <div class="flex justify-between gap-3"><dt>مالیات ({{ fa(p.tax_percent) }}٪)</dt><dd>{{ money(p.tax) }}</dd></div>
                @for (i of deductions(); track $index) {
                  <div class="flex justify-between gap-3"><dt>{{ i.title }}</dt><dd>{{ money(i.amount) }}</dd></div>
                }
                @if (p.extra_deduction) {
                  <div class="flex justify-between gap-3"><dt>کسورات دستی</dt><dd>{{ money(p.extra_deduction) }}</dd></div>
                }
                <div class="flex justify-between gap-3 border-t border-slate-200 pt-1.5 font-bold dark:border-slate-800">
                  <dt>جمع کسورات</dt><dd>{{ money(p.insurance + p.tax + p.deductions_total + p.extra_deduction) }}</dd>
                </div>
              </dl>
            </section>
          </div>

          <div class="mt-6 flex items-center justify-between rounded-lg bg-brand-50 px-4 py-3 dark:bg-brand-900/30" style="print-color-adjust: exact; -webkit-print-color-adjust: exact">
            <span class="font-bold">خالص قابل پرداخت</span>
            <span class="text-lg font-bold">{{ money(p.net) }} ریال</span>
          </div>

          @if (p.notes) { <p class="mt-4 text-sm text-slate-600 dark:text-slate-400">توضیحات: {{ p.notes }}</p> }
        </article>

        @if (canManage && p.status === 'draft') {
          <section class="card mt-6 p-5 print:hidden">
            <h2 class="mb-1 font-bold">ویرایش پیش‌نویس</h2>
            <p class="mb-4 text-sm text-slate-500">ساعت کارکرد، اضافه‌کاری و مزایا/کسورات دستی را اصلاح کنید؛ مبالغ دوباره محاسبه می‌شود.</p>
            <app-dynamic-form
              [fields]="fields()" [value]="p" [errors]="errors()" [generalError]="generalError()" [saving]="saving()"
              submitLabel="ذخیره و محاسبه مجدد" (submitted)="save($event)"
            />
          </section>
        }
      } @else if (loadError()) {
        <p class="card mt-4 p-6 text-center text-slate-500">{{ loadError() }}</p>
      } @else {
        <p class="mt-6 text-center text-slate-500">در حال بارگذاری…</p>
      }
    </div>
  `,
})
export class PayslipDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private svc = inject(PayrollService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  fa = faDigits;
  money = faMoney;
  badge = payslipStatusClass;
  payTypes = PAY_TYPE_LABELS;
  statusLabels = PAYSLIP_STATUS_LABELS;

  slip = signal<Payslip | null>(null);
  loadError = signal('');
  saving = signal(false);
  errors = signal<Record<string, string[]>>({});
  generalError = signal('');

  allowances = computed(() => (this.slip()?.items ?? []).filter((i) => i.type === 'allowance'));
  deductions = computed(() => (this.slip()?.items ?? []).filter((i) => i.type === 'deduction'));

  fields = computed<FieldDef[]>(() => {
    const list: FieldDef[] = [];
    if (this.slip()?.pay_type === 'hourly') {
      list.push({ key: 'worked_hours', label: 'ساعت کارکرد در ماه', type: 'number', required: true });
    } else {
      list.push({ key: 'worked_hours', label: 'ساعت کارکرد (برای حقوق ماهانه بی‌اثر است)', type: 'number', required: true });
    }
    list.push(
      { key: 'overtime_hours', label: 'ساعت اضافه‌کاری', type: 'number', required: true, hint: 'مبلغ = ساعت × نرخ اضافه‌کاری قرارداد' },
      { key: 'extra_allowance', label: 'مزایای دستی (ریال)', type: 'number', required: true },
      { key: 'extra_deduction', label: 'کسورات دستی (ریال)', type: 'number', required: true },
      { key: 'notes', label: 'توضیحات', type: 'textarea' },
    );
    return list;
  });

  get canManage(): boolean {
    return this.auth.can('payroll.manage');
  }

  private get id(): number {
    return Number(this.route.snapshot.paramMap.get('id'));
  }

  schoolName(): string {
    return this.auth.user()?.school?.name ?? 'مدرسه';
  }

  monthName(): string {
    const m = this.slip()?.jalali_month ?? 1;
    return JALALI_MONTHS[m - 1];
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.svc.payslip(this.id).subscribe({
      next: (p) => this.slip.set(p),
      error: (e: HttpErrorResponse) => this.loadError.set(e.status === 404 ? 'این فیش پیدا نشد.' : 'دریافت اطلاعات انجام نشد.'),
    });
  }

  save(value: Record<string, any>): void {
    this.errors.set({});
    this.generalError.set('');
    this.saving.set(true);
    // فیلدهای عددی خالی صفر در نظر گرفته می‌شوند
    const body = {
      worked_hours: value['worked_hours'] ?? 0,
      overtime_hours: value['overtime_hours'] ?? 0,
      extra_allowance: value['extra_allowance'] ?? 0,
      extra_deduction: value['extra_deduction'] ?? 0,
      notes: value['notes'],
    };
    this.svc.updatePayslip(this.id, body).subscribe({
      next: (p) => {
        this.saving.set(false);
        this.slip.set(p);
        this.toast.success('فیش دوباره محاسبه شد.');
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        if (e.status === 422 && e.error?.errors) this.errors.set(e.error.errors);
        else this.generalError.set(e.error?.message ?? 'ذخیره انجام نشد.');
      },
    });
  }

  finalize(): void {
    if (!confirm('فیش نهایی شود؟ بعد از نهایی‌شدن قابل ویرایش نیست.')) return;
    this.svc.finalize(this.id).subscribe({
      next: (p) => {
        this.slip.set(p);
        this.toast.success('فیش نهایی شد.');
      },
      error: (e: HttpErrorResponse) => this.toast.error(e.error?.message ?? 'عملیات انجام نشد.'),
    });
  }

  pay(): void {
    this.svc.markPaid(this.id).subscribe({
      next: (p) => {
        this.slip.set(p);
        this.toast.success('پرداخت ثبت شد.');
      },
      error: (e: HttpErrorResponse) => this.toast.error(e.error?.message ?? 'عملیات انجام نشد.'),
    });
  }

  remove(): void {
    if (!confirm('این پیش‌نویس حذف شود؟')) return;
    this.svc.deletePayslip(this.id).subscribe({
      next: () => {
        this.toast.success('حذف شد.');
        this.router.navigateByUrl('/payroll');
      },
      error: (e: HttpErrorResponse) => this.toast.error(e.error?.message ?? 'حذف انجام نشد.'),
    });
  }

  print(): void {
    window.print();
  }
}
