import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { faDigits, faMoney } from '../../shared/jalali';
import { ReportChartComponent } from './report-chart.component';
import { KPI_STATUS_LABELS, Row, fmtDateTime, fmtValue, kpiBadge } from './reports.models';
import { ReportsService } from './reports.service';

/** داشبورد لحظه‌ای وضعیت مدرسه */
@Component({
  selector: 'app-reports-dashboard',
  standalone: true,
  imports: [RouterLink, ReportChartComponent],
  template: `
    <div class="mx-auto max-w-6xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">داشبورد مدیریتی</h1>
          @if (data(); as d) { <p class="mt-1 text-xs text-slate-500">آخرین به‌روزرسانی: {{ dt(d['generated_at']) }}</p> }
        </div>
        <div class="flex flex-wrap gap-2 print:hidden">
          <a class="btn btn-secondary" routerLink="/reports/catalog">گزارش‌ها</a>
          @if (data()?.['can_manage']) { <button type="button" class="btn btn-ghost" [disabled]="loading()" (click)="load(true)">به‌روزرسانی</button> }
          <button type="button" class="btn btn-ghost" (click)="print()">چاپ / PDF</button>
        </div>
      </div>

      @if (data(); as d) {
        @if (d['kpis']?.length) {
          <div class="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            @for (k of d['kpis']; track k['id']) {
              <div class="card p-4">
                <p class="text-xs text-slate-500">{{ k['name'] }}</p>
                <p class="mt-1 text-2xl font-bold">{{ val(k) }}</p>
                <div class="mt-1 flex items-center justify-between gap-2 text-xs">
                  <span class="text-slate-500">هدف: {{ k['comparator'] === 'gte' ? '≥' : '≤' }} {{ fa(k['target']) }}{{ k['unit'] === '%' ? '٪' : '' }}</span>
                  <span [class]="badge(k['status'])">{{ statusLabels[k['status']] }}</span>
                </div>
              </div>
            }
          </div>
        }

        @if (d['counts']) {
          <div class="mb-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div class="card p-4"><p class="text-xs text-slate-500">دانش‌آموزان فعال</p><p class="mt-1 text-2xl font-bold">{{ fa(d['counts'].students) }}</p></div>
            <div class="card p-4"><p class="text-xs text-slate-500">معلمان</p><p class="mt-1 text-2xl font-bold">{{ fa(d['counts'].teachers) }}</p></div>
            <div class="card p-4"><p class="text-xs text-slate-500">کلاس‌ها</p><p class="mt-1 text-2xl font-bold">{{ fa(d['counts'].classrooms) }}</p></div>
            <div class="card p-4"><p class="text-xs text-slate-500">اشغال ظرفیت</p><p class="mt-1 text-2xl font-bold">{{ pct(d['capacity']?.utilization) }}</p></div>
            <div class="card p-4"><p class="text-xs text-slate-500">برگزاری جلسات تدریس</p><p class="mt-1 text-2xl font-bold">{{ pct(d['sessions']?.held_rate) }}</p></div>
            <div class="card p-4"><p class="text-xs text-slate-500">آزمون ۷ روز آینده</p><p class="mt-1 text-2xl font-bold">{{ fa(d['upcoming'].exams + d['upcoming'].online_exams) }}</p></div>
          </div>

          <div class="mb-4 grid gap-4 lg:grid-cols-3">
            <section class="card p-4">
              <h2 class="font-bold">حضور و غیاب امروز</h2>
              @if (d['attendance_today']; as a) {
                <p class="mt-2 text-3xl font-bold" [class.text-red-600]="a.rate < 85">{{ pct(a.rate) }}</p>
                <p class="mt-1 text-sm text-slate-600 dark:text-slate-400">حاضر: {{ fa(a.attended) }} · غایب: {{ fa(a.absent) }} · تأخیر: {{ fa(a.late) }} (از {{ fa(a.total) }} ثبت‌شده)</p>
              } @else {
                <p class="mt-2 text-sm text-slate-500">برای امروز حضور و غیابی ثبت نشده است.</p>
              }
            </section>
            <section class="card p-4 lg:col-span-2">
              <h2 class="mb-2 font-bold">روند حضور (۱۴ روز اخیر)</h2>
              @if (d['attendance_trend']) { <app-report-chart [spec]="d['attendance_trend']" /> } @else { <p class="text-sm text-slate-500">داده‌ای نیست.</p> }
            </section>
          </div>

          <div class="mb-4 grid gap-4 lg:grid-cols-3">
            <section class="card p-4">
              <h2 class="font-bold">وضعیت تحصیلی (۹۰ روز اخیر)</h2>
              <p class="mt-2 text-sm">میانگین نمرات: <b>{{ fa(d['scores'].avg ?? '—') }}</b> از ۲۰</p>
              <p class="mt-1 text-sm">درصد قبولی: <b>{{ pct(d['scores'].pass_rate) }}</b></p>
              <p class="mt-1 text-sm">تحویل تکالیف: <b>{{ pct(d['homework'].delivery_rate) }}</b> ({{ fa(d['homework'].pending) }} مورد انجام‌نشده)</p>
            </section>
            <section class="card p-4 lg:col-span-2">
              <h2 class="mb-2 font-bold">میانگین نمرات به‌تفکیک پایه</h2>
              @if (d['scores'].by_grade) { <app-report-chart [spec]="d['scores'].by_grade" /> } @else { <p class="text-sm text-slate-500">نمرهٔ تأییدشده‌ای نیست.</p> }
            </section>
          </div>

          <div class="mb-4 grid gap-4 lg:grid-cols-2">
            <section class="card p-4">
              <div class="mb-2 flex items-center justify-between"><h2 class="font-bold">دانش‌آموزان در معرض افت ({{ fa(d['risk'].high) }} پرخطر · {{ fa(d['risk'].medium) }} متوسط)</h2></div>
              <ul class="space-y-1 text-sm">
                @for (r of d['risk'].top; track r['code'] + r['student']) {
                  <li class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-1 last:border-0 dark:border-slate-800">
                    <span>{{ r['student'] }} <span class="text-xs text-slate-500">{{ r['classroom'] }}</span></span>
                    <span class="flex items-center gap-2 text-xs"><span [class]="r['level'] === 'پرخطر' ? 'badge badge-danger' : 'badge badge-warn'">{{ r['level'] }}</span><span class="text-slate-500">{{ r['reasons'] }}</span></span>
                  </li>
                } @empty { <li class="text-slate-500">موردی شناسایی نشده است.</li> }
              </ul>
            </section>
            <section class="card p-4">
              <h2 class="mb-2 font-bold">غیبت‌های پرتکرار (۳۰ روز اخیر)</h2>
              <ul class="space-y-1 text-sm">
                @for (a of d['absentees']; track a['code'] + a['student']) {
                  <li class="flex justify-between gap-2 border-b border-slate-100 pb-1 last:border-0 dark:border-slate-800">
                    <span>{{ a['student'] }} <span class="text-xs text-slate-500">{{ a['classroom'] }}</span></span>
                    <span class="text-xs">{{ fa(a['absences']) }} غیبت ({{ fa(a['unexcused']) }} غیرموجه)</span>
                  </li>
                } @empty { <li class="text-slate-500">موردی نیست.</li> }
              </ul>
            </section>
          </div>
        }

        @if (d['finance']; as f) {
          <section class="card p-4">
            <h2 class="mb-2 font-bold">وضعیت مالی</h2>
            <div class="grid gap-3 sm:grid-cols-4 text-sm">
              <div><p class="text-xs text-slate-500">دریافتی این ماه</p><p class="font-bold">{{ money(f.month_income) }}</p></div>
              <div><p class="text-xs text-slate-500">هزینهٔ این ماه</p><p class="font-bold">{{ money(f.month_expense) }}</p></div>
              <div><p class="text-xs text-slate-500">مانده شهریه</p><p class="font-bold">{{ money(f.outstanding) }}</p></div>
              <div><p class="text-xs text-slate-500">درصد وصول</p><p class="font-bold">{{ pct(f.collection_rate) }}</p></div>
            </div>
          </section>
        }
      } @else {
        <p class="card p-10 text-center text-slate-500">{{ loading() ? 'در حال بارگذاری…' : 'داده‌ای در دسترس نیست.' }}</p>
      }
    </div>
  `,
})
export class DashboardPageComponent {
  private api = inject(ReportsService);
  private toast = inject(ToastService);

  fa = faDigits;
  dt = fmtDateTime;
  badge = kpiBadge;
  statusLabels = KPI_STATUS_LABELS;

  data = signal<Row | null>(null);
  loading = signal(true);

  constructor() {
    this.load();
  }

  load(fresh = false): void {
    this.loading.set(true);
    this.api.dashboard(fresh).subscribe({
      next: (d) => { this.data.set(d); this.loading.set(false); },
      error: (e) => { this.loading.set(false); this.toast.error(e?.error?.message ?? 'دریافت داشبورد انجام نشد.'); },
    });
  }

  pct(v: number | null | undefined): string { return fmtValue('percent', v); }
  money(v: number | null | undefined): string { return v === null || v === undefined ? '—' : faMoney(v) + ' ریال'; }

  val(k: Row): string {
    if (k['value'] === null || k['value'] === undefined) return '—';
    return k['unit'] === '%' ? fmtValue('percent', k['value']) : fmtValue('number', k['value']) + (k['unit'] && k['unit'] !== '' ? ' ' + k['unit'] : '');
  }

  print(): void { window.print(); }
}
