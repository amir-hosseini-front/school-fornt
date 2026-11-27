import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { faDigits, faMoney } from '../../shared/jalali';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { ReportOverview } from './finance.models';
import { FinanceService } from './finance.service';

/** داشبورد مالی: درآمد، هزینه، مطالبات و بدهکاران */
@Component({
  selector: 'app-finance-home',
  standalone: true,
  imports: [RouterLink, JalaliPipe],
  template: `
    <div class="mx-auto max-w-5xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">مدیریت مالی و شهریه</h1>
          <p class="mt-1 text-sm text-slate-500">خلاصه درآمد، هزینه و مطالبات مدرسه</p>
        </div>
        @if (data(); as d) {
          <span class="text-xs text-slate-500">از {{ d.range.from | jalali }} تا {{ d.range.to | jalali }}</span>
        }
      </div>

      @if (loading()) {
        <p class="card p-10 text-center text-slate-500">در حال بارگذاری…</p>
      } @else if (data(); as d) {
        <div class="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div class="card p-4">
            <p class="text-xs text-slate-500">درآمد دوره</p>
            <p class="mt-1 text-xl font-bold text-brand-700 dark:text-brand-400">{{ money(d.income) }}</p>
          </div>
          <div class="card p-4">
            <p class="text-xs text-slate-500">هزینه دوره</p>
            <p class="mt-1 text-xl font-bold text-red-600">{{ money(d.expenses) }}</p>
          </div>
          <div class="card p-4">
            <p class="text-xs text-slate-500">خالص</p>
            <p class="mt-1 text-xl font-bold">{{ money(d.net) }}</p>
          </div>
          <div class="card p-4">
            <p class="text-xs text-slate-500">مطالبات باز</p>
            <p class="mt-1 text-xl font-bold text-amber-700 dark:text-amber-400">{{ money(d.outstanding) }}</p>
            <p class="text-xs text-slate-500">{{ fa(d.debtors) }} دانش‌آموز بدهکار</p>
          </div>
        </div>

        <div class="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <a routerLink="/finance/plans" class="card p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50">
            <p class="font-bold">تعرفه‌های شهریه</p>
            <p class="mt-1 text-xs text-slate-500">تعریف اقلام و اقساط</p>
          </a>
          <a routerLink="/finance/fees" class="card p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50">
            <p class="font-bold">شهریه دانش‌آموزان</p>
            <p class="mt-1 text-xs text-slate-500">بدهی، اقساط و تخفیف</p>
          </a>
          <a routerLink="/finance/payments" class="card p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50">
            <p class="font-bold">پرداخت‌ها</p>
            <p class="mt-1 text-xs text-slate-500">رسید، برگشت و پیگیری</p>
          </a>
          <a routerLink="/finance/expenses" class="card p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50">
            <p class="font-bold">هزینه‌ها</p>
            <p class="mt-1 text-xs text-slate-500">ثبت هزینه‌های مدرسه</p>
          </a>
        </div>

        <div class="grid gap-4 lg:grid-cols-2">
          <div class="card p-4">
            <h2 class="mb-3 font-bold">روند ۶ ماه اخیر</h2>
            <div class="flex items-end justify-between gap-2">
              @for (m of d.series; track m.month) {
                <div class="flex flex-1 flex-col items-center gap-1">
                  <div class="flex w-full items-end justify-center gap-1" style="height: 6rem">
                    <div class="w-2.5 rounded-t bg-brand-600" [style.height.px]="bar(m.income, maxSeries())" [attr.title]="'درآمد: ' + money(m.income)"></div>
                    <div class="w-2.5 rounded-t bg-red-400" [style.height.px]="bar(m.expense, maxSeries())" [attr.title]="'هزینه: ' + money(m.expense)"></div>
                  </div>
                  <span class="text-[10px] text-slate-500">{{ m.month.slice(5) }}/{{ m.month.slice(2, 4) }}</span>
                </div>
              }
            </div>
            <div class="mt-2 flex justify-center gap-4 text-xs text-slate-500">
              <span class="flex items-center gap-1"><span class="size-2 rounded bg-brand-600"></span> درآمد</span>
              <span class="flex items-center gap-1"><span class="size-2 rounded bg-red-400"></span> هزینه</span>
            </div>
          </div>

          <div class="card p-4">
            <div class="mb-3 flex items-center justify-between">
              <h2 class="font-bold">بیشترین بدهکاران</h2>
              <a routerLink="/finance/fees" class="text-xs text-brand-700 dark:text-brand-400">همه</a>
            </div>
            <ul class="space-y-2">
              @for (t of d.top_debtors; track t.student.id) {
                <li class="flex items-center justify-between border-b border-slate-100 pb-2 text-sm last:border-0 dark:border-slate-800">
                  <span>{{ t.student.full_name }} <span class="text-xs text-slate-500">({{ t.student.student_code }})</span></span>
                  <span class="font-bold text-red-600">{{ money(t.debt) }}</span>
                </li>
              } @empty {
                <li class="text-sm text-slate-500">بدهی بازی نیست.</li>
              }
            </ul>
          </div>
        </div>
      }
    </div>
  `,
})
export class FinanceHomeComponent {
  private api = inject(FinanceService);
  private toast = inject(ToastService);

  fa = faDigits;
  money = faMoney;

  data = signal<ReportOverview | null>(null);
  loading = signal(true);

  constructor() {
    this.api.overview().subscribe({
      next: (d) => {
        this.data.set(d);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت گزارش مالی انجام نشد.');
      },
    });
  }

  maxSeries(): number {
    const d = this.data();
    if (!d) return 1;
    return Math.max(1, ...d.series.map((m) => Math.max(m.income, m.expense)));
  }

  bar(value: number, max: number): number {
    return Math.round((value / max) * 96);
  }
}
