import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { faDigits, faMoney } from '../../shared/jalali';
import { JalaliPipe, JalaliTimePipe } from '../../shared/jalali.pipe';
import {
  FEE_STATUS_LABELS, FeeRow, INSTALLMENT_STATUS_LABELS, METHOD_LABELS, financeBadgeClass,
} from './finance.models';
import { FinanceService } from './finance.service';
import { saveBlob } from './download.util';

/** شهریه دانش‌آموزان: بدهی، اقساط، ثبت پرداخت و تخفیف */
@Component({
  selector: 'app-finance-fees',
  standalone: true,
  imports: [FormsModule, JalaliPipe, JalaliTimePipe],
  template: `
    <div class="mx-auto max-w-6xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">شهریه دانش‌آموزان</h1>
          <p class="mt-1 text-sm text-slate-500">بدهی، اقساط و سابقه پرداخت هر شهریه</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" class="btn btn-secondary" (click)="exportCsv()">خروجی Excel</button>
          <input class="input w-48" placeholder="جست‌وجوی دانش‌آموز…" [ngModel]="search()" (ngModelChange)="setSearch($event)" name="search" />
          <select class="input w-36" [ngModel]="status()" (ngModelChange)="setStatus($event)" name="status">
            <option value="">همه</option>
            <option value="open">بدهکار</option>
            <option value="settled">تسویه‌شده</option>
            <option value="canceled">لغو‌شده</option>
          </select>
        </div>
      </div>

      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[50rem] text-sm">
            <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">دانش‌آموز</th>
                <th class="px-4 py-3 text-start font-medium">عنوان</th>
                <th class="px-4 py-3 text-start font-medium">قابل پرداخت</th>
                <th class="px-4 py-3 text-start font-medium">پرداخت‌شده</th>
                <th class="px-4 py-3 text-start font-medium">مانده</th>
                <th class="px-4 py-3 text-start font-medium">وضعیت</th>
                <th class="px-4 py-3"><span class="sr-only">عملیات</span></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (f of rows(); track f.id) {
                <tr>
                  <td class="px-4 py-3" data-label="دانش‌آموز">
                    <p class="font-medium">{{ f.student?.full_name }}</p>
                    <p class="text-xs text-slate-500">{{ f.student?.student_code }}</p>
                  </td>
                  <td class="px-4 py-3" data-label="عنوان">{{ f.title }}</td>
                  <td class="px-4 py-3" data-label="قابل پرداخت">{{ money(f.payable) }}</td>
                  <td class="px-4 py-3 text-brand-700 dark:text-brand-400" data-label="پرداخت">{{ money(f.paid) }}</td>
                  <td class="px-4 py-3 font-bold" [class.text-red-600]="f.balance > 0" data-label="مانده">{{ money(f.balance) }}</td>
                  <td class="px-4 py-3" data-label="وضعیت"><span [class]="badge(f.status)">{{ statusLabels[f.status] }}</span></td>
                  <td class="px-4 py-2" data-label="">
                    <div class="flex justify-end"><button type="button" class="btn btn-secondary px-2 py-1" (click)="open(f.id)">جزئیات</button></div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="7" class="px-4 py-10 text-center text-slate-500">@if (loading()) { در حال بارگذاری… } @else { شهریه‌ای با این فیلتر نیست. }</td></tr>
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

    @if (detail(); as d) {
      <div class="fixed inset-0 z-50 overflow-auto bg-slate-950/50 p-4" role="dialog" aria-modal="true">
        <div class="card mx-auto my-6 w-full max-w-3xl p-5">
          <div class="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 class="font-bold">{{ d.title }}</h2>
              <p class="text-xs text-slate-500">{{ d.student?.full_name }} — {{ d.student?.student_code }}</p>
            </div>
            <button type="button" class="btn btn-ghost" (click)="detail.set(null)">بستن</button>
          </div>

          <div class="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div class="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
              <p class="text-xs text-slate-500">قابل پرداخت</p>
              <p class="font-bold">{{ money(d.payable) }}</p>
            </div>
            <div class="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
              <p class="text-xs text-slate-500">پرداخت‌شده</p>
              <p class="font-bold">{{ money(d.paid) }}</p>
            </div>
            <div class="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
              <p class="text-xs text-slate-500">مانده</p>
              <p class="font-bold" [class.text-red-600]="d.balance > 0">{{ money(d.balance) }}</p>
            </div>
            <div class="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
              <p class="text-xs text-slate-500">تخفیف</p>
              <p class="font-bold">{{ money(d.discount_amount) }}</p>
            </div>
          </div>

          <h3 class="mb-2 text-sm font-bold">اقساط</h3>
          <table class="rtable mb-4 w-full text-sm">
            <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-3 py-2 text-start font-medium">عنوان</th>
                <th class="px-3 py-2 text-start font-medium">سررسید</th>
                <th class="px-3 py-2 text-start font-medium">مبلغ</th>
                <th class="px-3 py-2 text-start font-medium">پرداخت</th>
                <th class="px-3 py-2 text-start font-medium">مانده</th>
                <th class="px-3 py-2 text-start font-medium">وضعیت</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (i of d.installments; track i.id) {
                <tr>
                  <td class="px-3 py-2" data-label="عنوان">{{ i.title }}</td>
                  <td class="px-3 py-2 text-slate-500" data-label="سررسید">{{ i.due_date | jalali }}</td>
                  <td class="px-3 py-2" data-label="مبلغ">{{ money(i.amount) }}</td>
                  <td class="px-3 py-2" data-label="پرداخت">{{ money(i.paid) }}</td>
                  <td class="px-3 py-2" data-label="مانده">{{ money(i.remaining) }}</td>
                  <td class="px-3 py-2" data-label="وضعیت"><span [class]="badge(i.status)">{{ instLabels[i.status] }}</span></td>
                </tr>
              }
            </tbody>
          </table>

          @if (d.payments?.length) {
            <h3 class="mb-2 text-sm font-bold">پرداخت‌ها</h3>
            <ul class="mb-4 space-y-1 text-sm">
              @for (p of d.payments; track p.id) {
                <li class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 last:border-0 dark:border-slate-800">
                  <span>{{ p.receipt_no }} · {{ methodLabels[p.method] }} · {{ p.paid_at | jalaliTime }}</span>
                  <span class="flex items-center gap-2">
                    <span class="font-bold">{{ money(p.amount) }}</span>
                    <span [class]="badge(p.status)">{{ p.status === 'refunded' ? 'برگشت‌خورده' : 'ثبت‌شده' }}</span>
                  </span>
                </li>
              }
            </ul>
          }

          <div class="grid gap-4 sm:grid-cols-2">
            <div class="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
              <h3 class="mb-2 text-sm font-bold">ثبت پرداخت</h3>
              <input class="input mb-2" type="number" min="1" [(ngModel)]="pay.amount" name="payAmount" placeholder="مبلغ (ریال)" />
              <select class="input mb-2" [(ngModel)]="pay.method" name="payMethod">
                @for (m of methods; track m) { <option [value]="m">{{ methodLabels[m] }}</option> }
              </select>
              <input class="input mb-2" [(ngModel)]="pay.reference" name="payRef" placeholder="شماره پیگیری (اختیاری)" />
              <input class="input mb-2" [(ngModel)]="pay.note" name="payNote" placeholder="توضیح (اختیاری)" />
              <button type="button" class="btn btn-primary w-full" [disabled]="saving()" (click)="registerPayment()">ثبت پرداخت</button>
            </div>

            <div class="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
              <h3 class="mb-2 text-sm font-bold">تخفیف / بورسیه</h3>
              <p class="mb-2 text-xs text-slate-500">تخفیف فقط پیش از ثبت اولین پرداخت قابل اعمال است.</p>
              <input class="input mb-2" type="number" min="0" [(ngModel)]="disc.amount" name="discAmount" placeholder="مبلغ تخفیف" />
              <input class="input mb-2" [(ngModel)]="disc.reason" name="discReason" placeholder="علت تخفیف" />
              <button type="button" class="btn btn-secondary w-full" [disabled]="saving() || d.paid > 0" (click)="applyDiscount()">اعمال تخفیف</button>
              <button type="button" class="btn btn-danger mt-2 w-full" [disabled]="saving() || d.status === 'canceled'" (click)="cancelFee()">لغو این شهریه</button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class FinanceFeesComponent {
  private api = inject(FinanceService);
  private toast = inject(ToastService);

  fa = faDigits;
  money = faMoney;
  badge = financeBadgeClass;
  statusLabels = FEE_STATUS_LABELS;
  instLabels = INSTALLMENT_STATUS_LABELS;
  methodLabels = METHOD_LABELS;
  methods = ['cash', 'pos', 'online', 'other'];

  rows = signal<FeeRow[]>([]);
  loading = signal(true);
  saving = signal(false);
  page = signal(1);
  lastPage = signal(1);
  search = signal('');
  status = signal('');

  detail = signal<FeeRow | null>(null);
  pay = { amount: 0, method: 'cash', reference: '', note: '' };
  disc = { amount: 0, reason: '' };

  constructor() {
    this.load();
  }

  setSearch(v: string): void {
    this.search.set(v);
    this.page.set(1);
    this.load();
  }

  setStatus(v: string): void {
    this.status.set(v);
    this.page.set(1);
    this.load();
  }

  go(p: number): void {
    this.page.set(p);
    this.load();
  }

  open(id: number): void {
    this.api.fee(id).subscribe({
      next: (d) => {
        this.detail.set(d);
        this.pay = { amount: d.balance > 0 ? d.balance : 0, method: 'cash', reference: '', note: '' };
        this.disc = { amount: 0, reason: '' };
      },
      error: () => this.toast.error('دریافت جزئیات انجام نشد.'),
    });
  }

  registerPayment(): void {
    const d = this.detail();
    if (!d) return;
    if (!this.pay.amount || this.pay.amount <= 0) return this.toast.error('مبلغ پرداخت را وارد کنید.');

    this.saving.set(true);
    this.api.createPayment({
      student_fee_id: d.id,
      amount: Number(this.pay.amount),
      method: this.pay.method,
      reference: this.pay.reference || null,
      note: this.pay.note || null,
    }).subscribe({
      next: (r) => {
        this.toast.success('پرداخت ثبت شد: ' + r.payment.receipt_no);
        this.saving.set(false);
        this.detail.set(r.fee);
        this.pay = { amount: 0, method: 'cash', reference: '', note: '' };
        this.load();
      },
      error: (e) => {
        this.saving.set(false);
        this.toast.error(e?.error?.message ?? 'ثبت پرداخت انجام نشد.');
      },
    });
  }

  applyDiscount(): void {
    const d = this.detail();
    if (!d) return;
    if (!this.disc.amount || this.disc.amount <= 0) return this.toast.error('مبلغ تخفیف را وارد کنید.');

    this.saving.set(true);
    this.api.discount(d.id, Number(this.disc.amount), this.disc.reason || null).subscribe({
      next: (r) => {
        this.toast.success('تخفیف اعمال شد.');
        this.saving.set(false);
        this.detail.set(r);
        this.load();
      },
      error: (e) => {
        this.saving.set(false);
        this.toast.error(e?.error?.message ?? 'اعمال تخفیف انجام نشد.');
      },
    });
  }

  cancelFee(): void {
    const d = this.detail();
    if (!d || !confirm('این شهریه لغو شود؟')) return;

    this.saving.set(true);
    this.api.cancelFee(d.id).subscribe({
      next: () => {
        this.toast.success('شهریه لغو شد.');
        this.saving.set(false);
        this.detail.set(null);
        this.load();
      },
      error: (e) => {
        this.saving.set(false);
        this.toast.error(e?.error?.message ?? 'لغو انجام نشد.');
      },
    });
  }

  exportCsv(): void {
    const params: Record<string, string | number> = {};
    if (this.search()) params['search'] = this.search();
    if (this.status()) params['status'] = this.status();

    this.api.download('export/fees', params).subscribe({
      next: (blob) => saveBlob(blob, 'finance-fees.csv'),
      error: () => this.toast.error('دریافت خروجی انجام نشد.'),
    });
  }

  private load(): void {
    this.loading.set(true);
    const params: Record<string, string | number> = { page: this.page(), per_page: 20 };
    if (this.search()) params['search'] = this.search();
    if (this.status()) params['status'] = this.status();

    this.api.fees(params).subscribe({
      next: (r) => {
        this.rows.set(r.data);
        this.lastPage.set(r.last_page);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت شهریه‌ها انجام نشد.');
      },
    });
  }
}
