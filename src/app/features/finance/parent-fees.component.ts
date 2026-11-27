import { Component, effect, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { faDigits, faMoney } from '../../shared/jalali';
import { JalaliDateInputComponent } from '../../shared/jalali-date-input.component';
import { JalaliPipe, JalaliTimePipe } from '../../shared/jalali.pipe';
import { ChildPickerComponent } from '../portal/child-picker.component';
import { PortalStore } from '../portal/portal.store';
import {
  FEE_STATUS_LABELS, FeeRow, INSTALLMENT_STATUS_LABELS, METHOD_LABELS, MyFinance, ReceiptPayload, financeBadgeClass,
} from './finance.models';
import { FinanceService } from './finance.service';

/** شهریه از دید والدین: مانده، اقساط، پرداخت آنلاین و رسید */
@Component({
  selector: 'app-parent-fees',
  standalone: true,
  imports: [FormsModule, JalaliPipe, JalaliTimePipe, ChildPickerComponent],
  template: `
    <div class="mx-auto max-w-4xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">شهریه و پرداخت</h1>
          <p class="mt-1 text-sm text-slate-500">مانده حساب، اقساط و سابقه پرداخت</p>
        </div>
        <app-child-picker />
      </div>

      @if (loading()) {
        <p class="card p-10 text-center text-slate-500">در حال بارگذاری…</p>
      } @else if (data(); as d) {
        <div class="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div class="card p-4">
            <p class="text-xs text-slate-500">کل قابل پرداخت</p>
            <p class="mt-1 text-lg font-bold">{{ money(d.summary.payable) }}</p>
          </div>
          <div class="card p-4">
            <p class="text-xs text-slate-500">پرداخت‌شده</p>
            <p class="mt-1 text-lg font-bold text-brand-700 dark:text-brand-400">{{ money(d.summary.paid) }}</p>
          </div>
          <div class="card p-4">
            <p class="text-xs text-slate-500">مانده بدهی</p>
            <p class="mt-1 text-lg font-bold" [class.text-red-600]="d.summary.balance > 0">{{ money(d.summary.balance) }}</p>
          </div>
          <div class="card p-4">
            <p class="text-xs text-slate-500">قسط بعدی</p>
            <p class="mt-1 text-sm font-bold">{{ d.summary.next_due ? (d.summary.next_due | jalali) : '—' }}</p>
            @if (d.summary.next_amount) { <p class="text-xs text-slate-500">{{ money(d.summary.next_amount) }}</p> }
          </div>
        </div>

        @if (d.summary.overdue_count > 0) {
          <p class="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
            {{ fa(d.summary.overdue_count) }} قسط سررسید شده و پرداخت نشده دارید.
          </p>
        }

        <div class="mb-4 space-y-3">
          @for (f of d.fees; track f.id) {
            <div class="card p-4">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p class="font-bold">{{ f.title }}</p>
                  <p class="text-xs text-slate-500">قابل پرداخت {{ money(f.payable) }} · پرداخت‌شده {{ money(f.paid) }}</p>
                </div>
                <div class="text-end">
                  <p class="font-bold" [class.text-red-600]="f.balance > 0">{{ money(f.balance) }}</p>
                  <span [class]="badge(f.status)">{{ statusLabels[f.status] }}</span>
                </div>
              </div>

              <details class="mt-3">
                <summary class="cursor-pointer text-sm text-brand-700 dark:text-brand-400">اقساط ({{ fa(f.installments?.length || 0) }})</summary>
                <table class="rtable mt-2 w-full text-sm">
                  <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
                    <tr>
                      <th class="px-3 py-2 text-start font-medium">قسط</th>
                      <th class="px-3 py-2 text-start font-medium">سررسید</th>
                      <th class="px-3 py-2 text-start font-medium">مبلغ</th>
                      <th class="px-3 py-2 text-start font-medium">مانده</th>
                      <th class="px-3 py-2 text-start font-medium">وضعیت</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                    @for (i of f.installments; track i.id) {
                      <tr>
                        <td class="px-3 py-2" data-label="قسط">{{ i.title }}</td>
                        <td class="px-3 py-2 text-slate-500" data-label="سررسید">{{ i.due_date | jalali }}</td>
                        <td class="px-3 py-2" data-label="مبلغ">{{ money(i.amount) }}</td>
                        <td class="px-3 py-2" data-label="مانده">{{ money(i.remaining) }}</td>
                        <td class="px-3 py-2" data-label="وضعیت"><span [class]="badge(i.status)">{{ instLabels[i.status] }}</span></td>
                      </tr>
                    }
                  </tbody>
                </table>
              </details>

              @if (f.balance > 0 && f.status !== 'canceled') {
                <button type="button" class="btn btn-primary mt-3" (click)="openPay(f)">پرداخت آنلاین</button>
              }
            </div>
          } @empty {
            <p class="card p-8 text-center text-slate-500">شهریه‌ای برای این دانش‌آموز ثبت نشده است.</p>
          }
        </div>

        <div class="card overflow-hidden">
          <h2 class="border-b border-slate-200 px-4 py-3 font-bold dark:border-slate-800">سابقه پرداخت</h2>
          <table class="rtable w-full text-sm">
            <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">رسید</th>
                <th class="px-4 py-3 text-start font-medium">مبلغ</th>
                <th class="px-4 py-3 text-start font-medium">روش</th>
                <th class="px-4 py-3 text-start font-medium">تاریخ</th>
                <th class="px-4 py-3 text-start font-medium">وضعیت</th>
                <th class="px-4 py-3"><span class="sr-only">رسید</span></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (p of d.payments; track p.id) {
                <tr>
                  <td class="px-4 py-3 font-mono text-xs" data-label="رسید">{{ p.receipt_no }}</td>
                  <td class="px-4 py-3 font-bold" data-label="مبلغ">{{ money(p.amount) }}</td>
                  <td class="px-4 py-3" data-label="روش"><span class="badge">{{ methodLabels[p.method] }}</span></td>
                  <td class="px-4 py-3 text-slate-500" data-label="تاریخ">{{ p.paid_at | jalaliTime }}</td>
                  <td class="px-4 py-3" data-label="وضعیت"><span [class]="badge(p.status)">{{ p.status === 'refunded' ? 'برگشت‌خورده' : 'پرداخت‌شده' }}</span></td>
                  <td class="px-4 py-2" data-label="">
                    <div class="flex justify-end"><button type="button" class="btn btn-ghost px-2 py-1" (click)="openReceipt(p.id)">رسید</button></div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="px-4 py-8 text-center text-slate-500">پرداختی ثبت نشده است.</td></tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>

    @if (paying(); as f) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
        <div class="card w-full max-w-md p-5">
          <h2 class="mb-1 font-bold">پرداخت آنلاین</h2>
          <p class="mb-4 text-sm text-slate-500">{{ f.title }} — مانده {{ money(f.balance) }}</p>

          <label class="label">مبلغ (ریال)</label>
          <input class="input" type="number" min="1" [max]="f.balance" [(ngModel)]="amount" name="amount" />

          <p class="mt-3 rounded-lg bg-amber-50 p-2 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
            اگر درگاه واقعی تنظیم نشده باشد (PAYMENT_DRIVER=simulated)، مبلغی کسر نمی‌شود و رسید آزمایشی صادر می‌گردد.
          </p>

          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="btn btn-secondary" (click)="paying.set(null)">انصراف</button>
            <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="pay()">پرداخت</button>
          </div>
        </div>
      </div>
    }

    @if (receipt(); as r) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
        <div class="card w-full max-w-sm p-5">
          <div class="mb-3 text-center">
            <p class="font-bold">{{ r.school?.name || 'مدرسه' }}</p>
            <p class="text-xs text-slate-500">رسید پرداخت</p>
          </div>
          <dl class="space-y-2 text-sm">
            <div class="flex justify-between"><dt class="text-slate-500">شماره</dt><dd class="font-mono">{{ r.receipt_no }}</dd></div>
            <div class="flex justify-between"><dt class="text-slate-500">دانش‌آموز</dt><dd>{{ r.student.full_name }}</dd></div>
            <div class="flex justify-between"><dt class="text-slate-500">مبلغ</dt><dd class="font-bold">{{ money(r.amount) }} ریال</dd></div>
            <div class="flex justify-between"><dt class="text-slate-500">روش</dt><dd>{{ methodLabels[r.method] }}</dd></div>
            <div class="flex justify-between"><dt class="text-slate-500">تاریخ</dt><dd>{{ r.paid_at | jalaliTime }}</dd></div>
          </dl>
          <button type="button" class="btn btn-secondary mt-4 w-full" (click)="receipt.set(null)">بستن</button>
        </div>
      </div>
    }
  `,
})
export class ParentFeesComponent {
  store = inject(PortalStore);
  private api = inject(FinanceService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);

  fa = faDigits;
  money = faMoney;
  badge = financeBadgeClass;
  statusLabels = FEE_STATUS_LABELS;
  instLabels = INSTALLMENT_STATUS_LABELS;
  methodLabels = METHOD_LABELS;

  data = signal<MyFinance | null>(null);
  loading = signal(true);
  saving = signal(false);
  paying = signal<FeeRow | null>(null);
  amount = 0;
  receipt = signal<ReceiptPayload | null>(null);

  constructor() {
    effect(() => {
      const id = this.store.current()?.id;
      if (id) this.load(id);
    });
    this.store.load();

    const q = this.route.snapshot.queryParamMap;
    const state = q.get('payment');
    if (state === 'ok') {
      this.toast.success('پرداخت با موفقیت انجام شد.');
      const receiptId = Number(q.get('receipt'));
      if (receiptId) this.openReceipt(receiptId);
    } else if (state === 'failed') {
      this.toast.error('پرداخت ناموفق بود یا لغو شد.');
    }
  }

  openPay(f: FeeRow): void {
    this.amount = f.balance;
    this.paying.set(f);
  }

  pay(): void {
    const f = this.paying();
    if (!f) return;
    if (!this.amount || this.amount <= 0) return this.toast.error('مبلغ را وارد کنید.');
    if (this.amount > f.balance) return this.toast.error('مبلغ بیشتر از مانده است.');

    this.saving.set(true);
    this.api.initPayment(f.id, Number(this.amount)).subscribe({
      next: (r) => {
        // انتقال کاربر به درگاه (در حالت شبیه‌سازی، همان مسیر کال‌بک داخلی است)
        window.location.href = r.redirect_url;
      },
      error: (e) => {
        this.saving.set(false);
        this.toast.error(e?.error?.message ?? 'شروع پرداخت انجام نشد.');
      },
    });
  }

  openReceipt(id: number): void {
    this.api.myReceipt(id).subscribe({ next: (r) => this.receipt.set(r), error: () => this.toast.error('دریافت رسید انجام نشد.') });
  }

  private load(id: number): void {
    this.loading.set(true);
    this.api.mySummary(id).subscribe({
      next: (d) => { this.data.set(d); this.loading.set(false); },
      error: () => { this.loading.set(false); this.toast.error('دریافت وضعیت شهریه انجام نشد.'); },
    });
  }
}
