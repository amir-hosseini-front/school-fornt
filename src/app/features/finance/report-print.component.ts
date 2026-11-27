import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { faDigits, faMoney } from '../../shared/jalali';
import { JalaliDateInputComponent } from '../../shared/jalali-date-input.component';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { EXPENSE_CATEGORY_LABELS, METHOD_LABELS, ReportOverview } from './finance.models';
import { FinanceService } from './finance.service';

/** گزارش مالی قابل چاپ (PDF از چاپ مرورگر) */
@Component({
  selector: 'app-finance-report',
  standalone: true,
  imports: [FormsModule, JalaliPipe, JalaliDateInputComponent],
  template: `
    <div class="mx-auto max-w-3xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3 print:hidden">
        <div>
          <h1 class="text-xl font-bold">گزارش مالی چاپی</h1>
          <p class="mt-1 text-sm text-slate-500">برای PDF از «چاپ» مرورگر استفاده کنید</p>
        </div>
        <div class="flex flex-wrap items-end gap-2">
          <div>
            <label class="label">از تاریخ</label>
            <app-jalali-date-input [(ngModel)]="from" name="from" (ngModelChange)="load()" />
          </div>
          <div>
            <label class="label">تا تاریخ</label>
            <app-jalali-date-input [(ngModel)]="to" name="to" (ngModelChange)="load()" />
          </div>
          <button type="button" class="btn btn-primary" (click)="print()">چاپ / PDF</button>
        </div>
      </div>

      @if (loading()) {
        <p class="card p-10 text-center text-slate-500">در حال بارگذاری…</p>
      } @else if (data(); as d) {
        <div class="card p-6 print:border-0 print:shadow-none">
          <div class="mb-4 text-center">
            <p class="text-lg font-bold">{{ schoolName() }}</p>
            <p class="text-sm text-slate-500">گزارش درآمد و هزینه</p>
            <p class="mt-1 text-xs text-slate-500">از {{ d.range.from | jalali }} تا {{ d.range.to | jalali }}</p>
          </div>

          <table class="rtable w-full text-sm">
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              <tr><td class="px-3 py-2 text-slate-600 dark:text-slate-400" data-label="">درآمد</td><td class="px-3 py-2 text-end font-bold">{{ money(d.income) }} ریال</td></tr>
              <tr><td class="px-3 py-2 text-slate-600 dark:text-slate-400" data-label="">هزینه</td><td class="px-3 py-2 text-end font-bold">{{ money(d.expenses) }} ریال</td></tr>
              <tr><td class="px-3 py-2 font-medium" data-label="">خالص</td><td class="px-3 py-2 text-end font-bold">{{ money(d.net) }} ریال</td></tr>
              <tr><td class="px-3 py-2 text-slate-600 dark:text-slate-400" data-label="">مطالبات باز</td><td class="px-3 py-2 text-end font-bold">{{ money(d.outstanding) }} ریال</td></tr>
              <tr><td class="px-3 py-2 text-slate-600 dark:text-slate-400" data-label="">تعداد بدهکاران</td><td class="px-3 py-2 text-end">{{ fa(d.debtors) }} نفر</td></tr>
            </tbody>
          </table>

          <div class="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <h2 class="mb-2 text-sm font-bold">درآمد به تفکیک روش</h2>
              <table class="rtable w-full text-sm">
                <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                  @for (m of d.by_method; track m.method) {
                    <tr><td class="px-3 py-2" data-label="روش">{{ methods[m.method] || m.method }}</td><td class="px-3 py-2 text-end">{{ money(m.total) }}</td></tr>
                  } @empty {
                    <tr><td class="px-3 py-2 text-slate-500">درآمدی ثبت نشده است.</td></tr>
                  }
                </tbody>
              </table>
            </div>
            <div>
              <h2 class="mb-2 text-sm font-bold">هزینه به تفکیک دسته</h2>
              <table class="rtable w-full text-sm">
                <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                  @for (c of d.by_category; track c.category) {
                    <tr><td class="px-3 py-2" data-label="دسته">{{ cats[c.category] || c.category }}</td><td class="px-3 py-2 text-end">{{ money(c.total) }}</td></tr>
                  } @empty {
                    <tr><td class="px-3 py-2 text-slate-500">هزینه‌ای ثبت نشده است.</td></tr>
                  }
                </tbody>
              </table>
            </div>
          </div>

          <p class="mt-6 text-center text-[10px] text-slate-400">این گزارش به‌صورت خودکار از سامانه تولید شده است.</p>
        </div>
      }
    </div>
  `,
})
export class FinanceReportComponent {
  private api = inject(FinanceService);
  private toast = inject(ToastService);
  private auth = inject(AuthService);

  fa = faDigits;
  money = faMoney;
  methods = METHOD_LABELS;
  cats = EXPENSE_CATEGORY_LABELS;

  from: string | null = null;
  to: string | null = null;
  data = signal<ReportOverview | null>(null);
  loading = signal(true);

  constructor() {
    this.load();
  }

  schoolName(): string {
    return this.auth.user()?.school?.name ?? 'مدرسه';
  }

  print(): void {
    window.print();
  }

  load(): void {
    this.loading.set(true);
    this.api.overview(this.from ?? undefined, this.to ?? undefined).subscribe({
      next: (d) => {
        this.data.set(d);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت گزارش انجام نشد.');
      },
    });
  }
}
