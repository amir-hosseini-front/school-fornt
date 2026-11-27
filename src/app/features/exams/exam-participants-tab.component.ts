import { Component, OnInit, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliTimePipe } from '../../shared/jalali.pipe';
import { ParticipantRow } from './exams.models';
import { ExamsService } from './exams.service';

@Component({
  selector: 'app-exam-participants-tab',
  standalone: true,
  imports: [RouterLink, JalaliTimePipe],
  template: `
    <div class="card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="rtable w-full min-w-[46rem] text-sm">
          <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
            <tr>
              <th class="px-4 py-3 text-start font-medium">دانش‌آموز</th>
              <th class="px-4 py-3 text-start font-medium">تلاش‌ها</th>
              <th class="px-4 py-3 text-start font-medium">بهترین نمره</th>
              <th class="px-4 py-3 text-start font-medium">رویدادهای ثبت‌شده</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            @for (r of rows(); track r.student.id) {
              <tr>
                <td class="px-4 py-3" data-label="دانش‌آموز">{{ r.student.full_name }}<span class="block text-xs text-slate-500">{{ r.student.student_code }}</span></td>
                <td class="px-4 py-3" data-label="تلاش‌ها">
                  @for (a of r.attempts; track a.id) {
                    <div class="mb-1 flex flex-wrap items-center gap-2">
                      <span class="text-xs text-slate-500">#{{ fa(a.attempt_no) }}</span>
                      @if (a.status === 'in_progress') {
                        <span class="badge">در حال انجام</span>
                      } @else {
                        <a [routerLink]="['/exams/attempts', a.id]" class="text-brand-700 hover:underline dark:text-brand-400">
                          {{ a.status === 'graded' ? 'مشاهده و ویرایش نمره' : 'نیازمند تصحیح (' + fa(a.pending_manual) + ')' }}
                        </a>
                        @if (a.auto_submitted) { <span class="badge" title="با پایان زمان به‌صورت خودکار ثبت شد">پایان زمان</span> }
                        @if (a.status === 'graded' && !a.result_released) { <span class="badge">نتیجه منتشر نشده</span> }
                        <span class="text-xs text-slate-500">{{ a.submitted_at | jalaliTime }}</span>
                      }
                    </div>
                  } @empty { <span class="text-slate-400">شرکت نکرده</span> }
                </td>
                <td class="px-4 py-3" data-label="بهترین نمره">@if (r.best_score !== null) { {{ fa(r.best_score) }} از {{ fa(total()) }} } @else { — }</td>
                <td class="px-4 py-3 text-xs text-slate-600 dark:text-slate-400" data-label="رویدادها">
                  @for (a of r.attempts; track a.id) {
                    @if (summary(a.activity); as s) { <div>#{{ fa(a.attempt_no) }}: {{ s }}</div> }
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="4" class="px-4 py-12 text-center text-slate-500">@if (loading()) { در حال بارگذاری… } @else { دانش‌آموزی برای این آزمون تعریف نشده است. }</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>
    <p class="mt-2 text-xs text-slate-500">رویدادها فقط نشانه برای بررسی معلم هستند و اثبات تقلب نیستند (مثلاً قطع اینترنت یا اعلان گوشی هم می‌تواند خروج از صفحه ثبت کند).</p>
  `,
})
export class ExamParticipantsTabComponent implements OnInit {
  private api = inject(ExamsService);
  private toast = inject(ToastService);

  examId = input.required<number>();
  fa = faDigits;
  rows = signal<ParticipantRow[]>([]);
  total = signal(0);
  loading = signal(true);

  ngOnInit(): void {
    this.api.attempts(this.examId()).subscribe({
      next: (r) => {
        this.rows.set(r.rows);
        this.total.set(r.total_points);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت فهرست شرکت‌کنندگان انجام نشد.');
      },
    });
  }

  summary(act: Record<string, number> | unknown[]): string {
    const a = (Array.isArray(act) ? {} : act) as Record<string, number>;
    const leave = (a['blur'] ?? 0) + (a['hidden'] ?? 0) + (a['fullscreen_exit'] ?? 0);
    const copy = (a['copy'] ?? 0) + (a['paste'] ?? 0);
    const parts: string[] = [];
    if (leave) parts.push(`خروج از صفحه: ${faDigits(leave)}`);
    if (copy) parts.push(`کپی/پیست: ${faDigits(copy)}`);
    return parts.join('، ');
  }
}
