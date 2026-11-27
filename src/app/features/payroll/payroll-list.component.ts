import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { JALALI_MONTHS, currentJalali, faDigits, faMoney } from '../../shared/jalali';
import { PAYSLIP_STATUS_LABELS, PAY_TYPE_LABELS, Payslip, payslipStatusClass } from './payroll.models';
import { PayrollService } from './payroll.service';

@Component({
  selector: 'app-payroll-list',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="mx-auto max-w-6xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">فیش‌های حقوقی</h1>
          <p class="mt-1 text-sm text-slate-500">قراردادها را از «پرونده کارمند ← قرارداد و حقوق» تعریف کنید، سپس فیش ماه را بسازید.</p>
        </div>
        <div class="flex flex-wrap items-end gap-2">
          <div>
            <label class="label" for="py-month">ماه</label>
            <select id="py-month" class="input w-auto" [ngModel]="month()" (ngModelChange)="month.set(+$event); load()">
              @for (m of months; track $index) { <option [ngValue]="$index + 1">{{ m }}</option> }
            </select>
          </div>
          <div>
            <label class="label" for="py-year">سال</label>
            <select id="py-year" class="input w-auto" [ngModel]="year()" (ngModelChange)="year.set(+$event); load()">
              @for (y of years; track y) { <option [ngValue]="y">{{ fa(y) }}</option> }
            </select>
          </div>
          @if (canManage) {
            <button type="button" class="btn btn-primary" [disabled]="generating()" (click)="generate()">
              {{ generating() ? 'در حال محاسبه…' : 'محاسبه حقوق این ماه' }}
            </button>
          }
        </div>
      </div>

      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[44rem] text-sm">
            <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">کارمند</th>
                <th class="px-4 py-3 text-start font-medium">نوع</th>
                <th class="px-4 py-3 text-start font-medium">ناخالص (ریال)</th>
                <th class="px-4 py-3 text-start font-medium">کسورات (ریال)</th>
                <th class="px-4 py-3 text-start font-medium">خالص پرداختی (ریال)</th>
                <th class="px-4 py-3 text-start font-medium">وضعیت</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (p of rows(); track p.id) {
                <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td data-label="کارمند" class="px-4 py-3">
                    <a [routerLink]="['/payroll/slips', p.id]" class="font-medium hover:text-brand-700 dark:hover:text-brand-400">{{ p.staff?.full_name }}</a>
                  </td>
                  <td data-label="نوع" class="px-4 py-3">{{ payTypes[p.pay_type] }}</td>
                  <td data-label="ناخالص (ریال)" class="px-4 py-3">{{ money(p.gross) }}</td>
                  <td data-label="کسورات (ریال)" class="px-4 py-3">{{ money(p.gross - p.net) }}</td>
                  <td data-label="خالص پرداختی (ریال)" class="px-4 py-3 font-bold">{{ money(p.net) }}</td>
                  <td data-label="وضعیت" class="px-4 py-3"><span [class]="badge(p.status)">{{ statusLabels[p.status] }}</span></td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="px-4 py-12 text-center text-slate-500">
                    @if (loading()) { در حال بارگذاری… }
                    @else if (canManage) { برای این ماه فیشی نیست. با «محاسبه حقوق این ماه» پیش‌نویس فیش همه کارکنان دارای قرارداد ساخته می‌شود. }
                    @else { برای این ماه فیشی ثبت نشده است. }
                  </td>
                </tr>
              }
            </tbody>
            @if (rows().length) {
              <tfoot class="border-t border-slate-200 bg-slate-50 font-bold dark:border-slate-800 dark:bg-slate-900/60">
                <tr>
                  <td data-label="" class="px-4 py-3" colspan="2">جمع ({{ fa(totals().count) }} نفر)</td>
                  <td data-label="ناخالص" class="px-4 py-3">{{ money(totals().gross) }}</td>
                  <td data-label="کسورات" class="px-4 py-3">{{ money(totals().gross - totals().net) }}</td>
                  <td data-label="خالص" class="px-4 py-3">{{ money(totals().net) }}</td>
                  <td data-label=""></td>
                </tr>
              </tfoot>
            }
          </table>
        </div>
      </div>
    </div>
  `,
})
export class PayrollListComponent implements OnInit {
  private svc = inject(PayrollService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  fa = faDigits;
  money = faMoney;
  months = JALALI_MONTHS;
  payTypes = PAY_TYPE_LABELS;
  statusLabels = PAYSLIP_STATUS_LABELS;
  badge = payslipStatusClass;

  year = signal(currentJalali()[0]);
  month = signal(currentJalali()[1]);
  years = Array.from({ length: 6 }, (_, i) => currentJalali()[0] - 4 + i);

  rows = signal<Payslip[]>([]);
  totals = signal({ count: 0, gross: 0, net: 0 });
  loading = signal(false);
  generating = signal(false);

  get canManage(): boolean {
    return this.auth.can('payroll.manage');
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.svc.payslips(this.year(), this.month()).subscribe({
      next: (r) => {
        this.rows.set(r.data);
        this.totals.set(r.totals);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت فیش‌ها انجام نشد.');
      },
    });
  }

  generate(): void {
    this.generating.set(true);
    this.svc.generate(this.year(), this.month()).subscribe({
      next: (r) => {
        this.generating.set(false);
        const parts = [`${faDigits(r.created)} فیش ساخته شد`];
        if (r.skipped.no_contract) parts.push(`${faDigits(r.skipped.no_contract)} نفر قرارداد فعال نداشتند`);
        if (r.skipped.exists) parts.push(`${faDigits(r.skipped.exists)} فیش از قبل وجود داشت`);
        this.toast.success(parts.join('، ') + '.');
        this.load();
      },
      error: (e: HttpErrorResponse) => {
        this.generating.set(false);
        this.toast.error(e.error?.message ?? 'محاسبه انجام نشد.');
      },
    });
  }
}
