import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { RiskRow, behaviorBadge } from './behavior.models';
import { BehaviorService } from './behavior.service';

/** تحلیل ریسک: غیبت، افت نمره، تکالیف عقب‌افتاده و رویدادهای رفتاری */
@Component({
  selector: 'app-risk-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-6xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">تحلیل ریسک دانش‌آموزان</h1>
          <p class="mt-1 text-sm text-slate-500">شناسایی الگوی غیبت، افت نمره، تکالیف عقب‌افتاده و رفتار</p>
        </div>
        <select class="input w-40" [ngModel]="level()" (ngModelChange)="setLevel($event)" name="level">
          <option value="">همه سطوح</option>
          <option value="high">پرخطر</option>
          <option value="medium">متوسط</option>
          <option value="low">کم‌خطر</option>
        </select>
      </div>

      @if (summary(); as s) {
        <div class="mb-4 grid grid-cols-3 gap-3">
          <div class="card p-4"><p class="text-xs text-slate-500">پرخطر</p><p class="mt-1 text-2xl font-bold text-red-600">{{ fa(s.high) }}</p></div>
          <div class="card p-4"><p class="text-xs text-slate-500">متوسط</p><p class="mt-1 text-2xl font-bold text-amber-600">{{ fa(s.medium) }}</p></div>
          <div class="card p-4"><p class="text-xs text-slate-500">کم‌خطر</p><p class="mt-1 text-2xl font-bold text-brand-700 dark:text-brand-400">{{ fa(s.low) }}</p></div>
        </div>
      }

      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[52rem] text-sm">
            <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">دانش‌آموز</th>
                <th class="px-4 py-3 text-start font-medium">سطح</th>
                <th class="px-4 py-3 text-start font-medium">دلایل</th>
                <th class="px-4 py-3 text-start font-medium">غیبت / غیرموجه</th>
                <th class="px-4 py-3 text-start font-medium">تذکر</th>
                <th class="px-4 py-3 text-start font-medium">تکالیف عقب</th>
                <th class="px-4 py-3 text-start font-medium">افت نمره</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (r of rows(); track r.student.id) {
                <tr>
                  <td class="px-4 py-3" data-label="دانش‌آموز">
                    <p class="font-medium">{{ r.student.full_name }}</p>
                    <p class="text-xs text-slate-500">{{ r.student.student_code }}</p>
                  </td>
                  <td class="px-4 py-3" data-label="سطح"><span [class]="badge(r.level)">{{ r.level === 'high' ? 'پرخطر' : r.level === 'medium' ? 'متوسط' : 'کم‌خطر' }}</span></td>
                  <td class="px-4 py-3 text-slate-600 dark:text-slate-400" data-label="دلایل">{{ r.reasons.length ? r.reasons.join('، ') : '—' }}</td>
                  <td class="px-4 py-3" data-label="غیبت">{{ fa(r.metrics.absences) }} / {{ fa(r.metrics.unexcused) }}</td>
                  <td class="px-4 py-3" data-label="تذکر">{{ fa(r.metrics.warnings) }}</td>
                  <td class="px-4 py-3" data-label="تکالیف">{{ fa(r.metrics.overdue_homework) }}</td>
                  <td class="px-4 py-3" data-label="افت نمره">{{ r.metrics.grade_drop !== null ? fa(r.metrics.grade_drop) : '—' }}</td>
                </tr>
              } @empty {
                <tr><td colspan="7" class="px-4 py-10 text-center text-slate-500">@if (loading()) { در حال بارگذاری… } @else { موردی با این فیلتر نیست. }</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class RiskPageComponent {
  private api = inject(BehaviorService);
  private toast = inject(ToastService);

  fa = faDigits;
  badge = behaviorBadge;

  rows = signal<RiskRow[]>([]);
  summary = signal<{ total: number; high: number; medium: number; low: number } | null>(null);
  loading = signal(true);
  level = signal('');

  constructor() {
    this.load();
  }

  setLevel(v: string): void {
    this.level.set(v);
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    const params: Record<string, string> = {};
    if (this.level()) params['level'] = this.level();

    this.api.risk(params).subscribe({
      next: (r) => {
        this.rows.set(r.data);
        this.summary.set(r.summary);
        this.loading.set(false);
      },
      error: () => { this.loading.set(false); this.toast.error('دریافت تحلیل انجام نشد.'); },
    });
  }
}
