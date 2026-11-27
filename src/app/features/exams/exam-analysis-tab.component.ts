import { Component, OnInit, inject, input, signal } from '@angular/core';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { DIFF_LABELS, FLAG_LABELS, QTYPE_LABELS, QUALITY_LABELS } from './exams.models';
import { ExamsService } from './exams.service';

@Component({
  selector: 'app-exam-analysis-tab',
  standalone: true,
  template: `
    @if (loading()) {
      <p class="py-10 text-center text-slate-500">در حال محاسبه…</p>
    } @else if (!data() || !data().stats.participants) {
      <p class="card px-4 py-10 text-center text-slate-500">هنوز تلاشی با تصحیح کامل وجود ندارد. پس از تصحیح سؤال‌های تشریحی، تحلیل نمایش داده می‌شود.</p>
    } @else {
      @let s = data().stats;
      <section class="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="خلاصه آمار">
        <div class="card p-4"><span class="block text-xs text-slate-500">شرکت‌کننده</span><span class="text-2xl font-bold">{{ fa(s.participants) }}</span></div>
        <div class="card p-4"><span class="block text-xs text-slate-500">میانگین / میانه</span><span class="text-2xl font-bold">{{ fa(s.mean) }} / {{ fa(s.median) }}</span><span class="block text-xs text-slate-500">از {{ fa(s.total_points) }}</span></div>
        <div class="card p-4"><span class="block text-xs text-slate-500">کمترین / بیشترین</span><span class="text-2xl font-bold">{{ fa(s.min) }} / {{ fa(s.max) }}</span><span class="block text-xs text-slate-500">انحراف معیار {{ fa(s.sd) }}</span></div>
        <div class="card p-4"><span class="block text-xs text-slate-500">درصد قبولی (نیمی از نمره)</span><span class="text-2xl font-bold">{{ fa(s.pass_rate) }}٪</span></div>
      </section>

      <section class="card mb-5 p-4">
        <h2 class="mb-1 font-bold">کیفیت آزمون</h2>
        <p class="text-sm">
          پایایی (آلفای کرونباخ): <strong>{{ s.reliability === null ? '—' : fa(s.reliability) }}</strong>
          — <strong>{{ qualityLabels[s.quality] }}</strong>
        </p>
        <p class="mt-1 text-xs text-slate-500">پایایی بالاتر از ۰٫۷ یعنی سؤال‌ها هم‌جهت یک توانایی را می‌سنجند. با تعداد شرکت‌کننده کم (زیر ۵ نفر) عدد قابل اتکا نیست.</p>
      </section>

      <section class="card mb-5 p-4" aria-label="توزیع نمرات">
        <h2 class="mb-3 font-bold">توزیع نمرات</h2>
        <div class="flex h-32 items-end gap-1" role="img" [attr.aria-label]="'توزیع نمرات در ده بازه درصدی'">
          @for (c of s.distribution; track $index; let i = $index) {
            <div class="flex flex-1 flex-col items-center justify-end gap-1">
              <span class="text-xs text-slate-500">{{ fa(c) }}</span>
              <div class="w-full rounded-t bg-brand-500" [style.height.%]="barHeight(c, s.distribution)"></div>
            </div>
          }
        </div>
        <div class="mt-1 flex gap-1 text-center text-[10px] text-slate-500">
          @for (c of s.distribution; track $index; let i = $index) { <span class="flex-1">{{ fa(i * 10) }}–{{ fa((i + 1) * 10) }}</span> }
        </div>
      </section>

      <section class="card overflow-hidden" aria-label="تحلیل هر سؤال">
        <div class="overflow-x-auto">
          <table class="w-full min-w-[56rem] text-sm">
            <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-3 py-3 text-start font-medium">#</th>
                <th class="px-3 py-3 text-start font-medium">سؤال</th>
                <th class="px-3 py-3 text-start font-medium">درست</th>
                <th class="px-3 py-3 text-start font-medium">غلط</th>
                <th class="px-3 py-3 text-start font-medium">بی‌پاسخ</th>
                <th class="px-3 py-3 text-start font-medium">ضریب دشواری</th>
                <th class="px-3 py-3 text-start font-medium">تمایز</th>
                <th class="px-3 py-3 text-start font-medium">ملاحظات</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 align-top dark:divide-slate-800">
              @for (q of data().questions; track q.id; let i = $index) {
                <tr>
                  <td class="px-3 py-3">{{ fa(i + 1) }}</td>
                  <td class="max-w-xs px-3 py-3">
                    <span class="line-clamp-2">{{ q.text }}</span>
                    <span class="text-xs text-slate-500">{{ typeLabels[q.type] }}</span>
                    @if (q.options) {
                      <ul class="mt-1 space-y-0.5 text-xs">
                        @for (o of q.options; track $index) {
                          <li [class.font-bold]="o.correct" [class.text-emerald-700]="o.correct">{{ o.correct ? '✓ ' : '' }}{{ o.text }} — {{ fa(o.count) }} نفر</li>
                        }
                      </ul>
                    }
                  </td>
                  <td class="px-3 py-3">{{ fa(q.correct) }}</td>
                  <td class="px-3 py-3">{{ fa(q.wrong) }}</td>
                  <td class="px-3 py-3">{{ fa(q.blank) }}</td>
                  <td class="px-3 py-3">{{ fa(q.difficulty_index) }}<span class="block text-xs text-slate-500">{{ diffLabels[q.difficulty_label] }}</span></td>
                  <td class="px-3 py-3">{{ q.discrimination === null ? '—' : fa(q.discrimination) }}</td>
                  <td class="px-3 py-3 text-xs">
                    @for (f of q.flags; track f) { <span class="badge mb-1 me-1 bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">{{ flagLabels[f] }}</span> }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
      <p class="mt-2 text-xs text-slate-500">ضریب دشواری = میانگین نسبت نمره‌گرفته به بارم (۱ یعنی همه کامل پاسخ داده‌اند). تمایز = اختلاف عملکرد ۲۷٪ بالایی و پایینی کلاس (حداقل ۶ شرکت‌کننده لازم است). تحلیل بر پایه بهترین تلاش هر دانش‌آموز است.</p>
    }
  `,
})
export class ExamAnalysisTabComponent implements OnInit {
  private api = inject(ExamsService);
  private toast = inject(ToastService);

  examId = input.required<number>();
  fa = (v: number | string | null | undefined) => (v === null || v === undefined ? '—' : faDigits(typeof v === 'number' ? Math.round(v * 100) / 100 : v));
  typeLabels = QTYPE_LABELS as Record<string, string>;
  diffLabels = DIFF_LABELS as Record<string, string>;
  flagLabels = FLAG_LABELS;
  qualityLabels = QUALITY_LABELS;

  loading = signal(true);
  data = signal<any>(null);

  ngOnInit(): void {
    this.api.analysis(this.examId()).subscribe({
      next: (r) => {
        r.stats.total_points = r.stats.total_points ?? 0;
        this.data.set(r);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت تحلیل آزمون انجام نشد.');
      },
    });
  }

  barHeight(c: number, all: number[]): number {
    const max = Math.max(...all, 1);
    return Math.round((c / max) * 100);
  }
}
