import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { faDigits, faMoney } from '../../shared/jalali';
import { JalaliTimePipe } from '../../shared/jalali.pipe';
import { METHOD_LABELS, PaymentRow, ReceiptPayload, financeBadgeClass } from './finance.models';
import { FinanceService } from './finance.service';
import { saveBlob } from './download.util';

/** فهرست پرداخت‌ها، رسید قابل چاپ و برگشت پرداخت */
@Component({
  selector: 'app-finance-payments',
  standalone: true,
  imports: [FormsModule, JalaliTimePipe],
  template: `
    <div class="mx-auto max-w-6xl print:hidden">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">پرداخت‌ها</h1>
          <p class="mt-1 text-sm text-slate-500">رسیدها، روش پرداخت و برگشت وجه</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" class="btn btn-secondary" (click)="exportCsv()">خروجی Excel</button>
          <input class="input w-44" placeholder="رسید / دانش‌آموز…" [ngModel]="search()" (ngModelChange)="setSearch($event)" name="search" />
          <select class="input w-32" [ngModel]="method()" (ngModelChange)="setMethod($event)" name="method">
            <option value="">همه روش‌ها</option>
            @for (m of methods; track m) { <option [value]="m">{{ labels[m] }}</option> }
          </select>
          <select class="input w-32" [ngModel]="status()" (ngModelChange)="setStatus($event)" name="status">
            <option value="">همه</option>
            <option value="completed">ثبت‌شده</option>
            <option value="refunded">برگشت‌خورده</option>
          </select>
        </div>
      </div>

      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[48rem] text-sm">
            <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">رسید</th>
                <th class="px-4 py-3 text-start font-medium">دانش‌آموز</th>
                <th class="px-4 py-3 text-start font-medium">مبلغ</th>
                <th class="px-4 py-3 text-start font-medium">روش</th>
                <th class="px-4 py-3 text-start font-medium">تاریخ</th>
                <th class="px-4 py-3 text-start font-medium">وضعیت</th>
                <th class="px-4 py-3"><span class="sr-only">عملیات</span></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (p of rows(); track p.id) {
                <tr>
                  <td class="px-4 py-3 font-mono text-xs" data-label="رسید">{{ p.receipt_no }}</td>
                  <td class="px-4 py-3" data-label="دانش‌آموز">
                    {{ p.student?.first_name }} {{ p.student?.last_name }}
                    <span class="block text-xs text-slate-500">{{ p.fee?.title }}</span>
                  </td>
                  <td class="px-4 py-3 font-bold" data-label="مبلغ">{{ money(p.amount) }}</td>
                  <td class="px-4 py-3" data-label="روش"><span class="badge">{{ labels[p.method] }}</span></td>
                  <td class="px-4 py-3 text-slate-500" data-label="تاریخ">{{ p.paid_at | jalaliTime }}</td>
                  <td class="px-4 py-3" data-label="وضعیت">
                    <span [class]="badge(p.status)">{{ p.status === 'refunded' ? 'برگشت‌خورده' : 'ثبت‌شده' }}</span>
                  </td>
                  <td class="px-4 py-2" data-label="">
                    <div class="flex flex-wrap justify-end gap-1">
                      <button type="button" class="btn btn-secondary px-2 py-1" (click)="openReceipt(p.id)">رسید</button>
                      @if (p.status === 'completed') {
                        <button type="button" class="btn btn-danger px-2 py-1" (click)="refund(p)">برگشت</button>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="7" class="px-4 py-10 text-center text-slate-500">@if (loading()) { در حال بارگذاری… } @else { پرداختی با این فیلتر نیست. }</td></tr>
              }
            </tbody>
          </table>
        </div>
        @if (lastPage() > 1) {
          <div class="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm dark:border-slate-800">
            <span class="text-slate-500">صفحه {{ fa(page()) }} از {{ fa(lastPage()) }}</span>
            <div class="flex gap-2">
              <button type="button" class="btn btn-secondary" [disabled]="page() <= 1" (click)="go(page() - 1)">قبلی</button>
              <button type="button" class="btn btn-secondary" [disabled]="page() >= lastPage()" (click)="go(page() + 1)">بعدی</button>
            </div>
          </div>
        }
      </div>
    </div>

    @if (receipt(); as r) {
      <div class="fixed inset-0 z-50 overflow-auto bg-slate-950/50 p-4 print:static print:bg-white print:p-0" role="dialog" aria-modal="true">
        <div class="mx-auto my-6 w-full max-w-md print:my-0 print:max-w-none">
          <div class="card p-6 print:border-0 print:shadow-none" id="receipt-card">
            <div class="mb-4 text-center">
              <p class="text-lg font-bold">{{ r.school?.name || 'مدرسه' }}</p>
              <p class="text-xs text-slate-500">رسید پرداخت شهریه</p>
            </div>
            <dl class="space-y-2 text-sm">
              <div class="flex justify-between border-b border-dashed border-slate-200 pb-1 dark:border-slate-700">
                <dt class="text-slate-500">شماره رسید</dt>
                <dd class="font-mono font-bold">{{ r.receipt_no }}</dd>
              </div>
              <div class="flex justify-between border-b border-dashed border-slate-200 pb-1 dark:border-slate-700">
                <dt class="text-slate-500">دانش‌آموز</dt>
                <dd class="font-medium">{{ r.student.full_name }} ({{ r.student.student_code }})</dd>
              </div>
              <div class="flex justify-between border-b border-dashed border-slate-200 pb-1 dark:border-slate-700">
                <dt class="text-slate-500">بابت</dt>
                <dd>{{ r.fee || '—' }}</dd>
              </div>
              <div class="flex justify-between border-b border-dashed border-slate-200 pb-1 dark:border-slate-700">
                <dt class="text-slate-500">مبلغ</dt>
                <dd class="text-base font-bold">{{ money(r.amount) }} ریال</dd>
              </div>
              <div class="flex justify-between border-b border-dashed border-slate-200 pb-1 dark:border-slate-700">
                <dt class="text-slate-500">روش پرداخت</dt>
                <dd>{{ labels[r.method] }} @if (r.reference) { <span class="text-xs text-slate-500">({{ r.reference }})</span> }</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-slate-500">تاریخ</dt>
                <dd>{{ r.paid_at | jalaliTime }}</dd>
              </div>
            </dl>
            @if (r.status === 'refunded') {
              <p class="mt-3 rounded bg-red-50 p-2 text-center text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">این پرداخت برگشت خورده است.</p>
            }
            <p class="mt-4 text-center text-[10px] text-slate-400">این رسید به‌صورت الکترونیکی صادر شده است.</p>
          </div>

          <div class="mt-3 flex justify-center gap-2 print:hidden">
            <button type="button" class="btn btn-secondary" (click)="receipt.set(null)">بستن</button>
            <button type="button" class="btn btn-primary" (click)="print()">چاپ / PDF</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class FinancePaymentsComponent {
  private api = inject(FinanceService);
  private toast = inject(ToastService);

  fa = faDigits;
  money = faMoney;
  badge = financeBadgeClass;
  labels = METHOD_LABELS;
  methods = ['cash', 'pos', 'online', 'other'];

  rows = signal<PaymentRow[]>([]);
  loading = signal(true);
  page = signal(1);
  lastPage = signal(1);
  search = signal('');
  method = signal('');
  status = signal('');
  receipt = signal<ReceiptPayload | null>(null);

  constructor() {
    this.load();
  }

  setSearch(v: string): void { this.search.set(v); this.page.set(1); this.load(); }
  setMethod(v: string): void { this.method.set(v); this.page.set(1); this.load(); }
  setStatus(v: string): void { this.status.set(v); this.page.set(1); this.load(); }
  go(p: number): void { this.page.set(p); this.load(); }

  openReceipt(id: number): void {
    this.api.receipt(id).subscribe({ next: (r) => this.receipt.set(r), error: () => this.toast.error('دریافت رسید انجام نشد.') });
  }

  print(): void {
    window.print();
  }

  refund(p: PaymentRow): void {
    if (!confirm(`پرداخت ${p.receipt_no} به مبلغ ${p.amount} برگشت خورده شود؟`)) return;

    this.api.refundPayment(p.id, 'برگشت دستی توسط مدیر').subscribe({
      next: () => { this.toast.success('پرداخت برگشت خورد.'); this.load(); },
      error: (e) => this.toast.error(e?.error?.message ?? 'برگشت انجام نشد.'),
    });
  }

  exportCsv(): void {
    const params: Record<string, string | number> = {};
    if (this.search()) params['search'] = this.search();
    if (this.method()) params['method'] = this.method();
    if (this.status()) params['status'] = this.status();

    this.api.download('export/payments', params).subscribe({
      next: (blob) => saveBlob(blob, 'finance-payments.csv'),
      error: () => this.toast.error('دریافت خروجی انجام نشد.'),
    });
  }

  private load(): void {
    this.loading.set(true);
    const params: Record<string, string | number> = { page: this.page(), per_page: 20 };
    if (this.search()) params['search'] = this.search();
    if (this.method()) params['method'] = this.method();
    if (this.status()) params['status'] = this.status();

    this.api.payments(params).subscribe({
      next: (r) => { this.rows.set(r.data); this.lastPage.set(r.last_page); this.loading.set(false); },
      error: () => { this.loading.set(false); this.toast.error('دریافت پرداخت‌ها انجام نشد.'); },
    });
  }
}
