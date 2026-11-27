import { Component, computed, input } from '@angular/core';
import { faDigits } from '../../shared/jalali';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { KIND_LABELS, ReportCardData, RESULT_LABELS } from './grades.models';

/** نمای چاپی کارنامه (برای پیش‌نمایش، آرشیو و لینک عمومی) */
@Component({
  selector: 'app-report-card-view',
  standalone: true,
  imports: [JalaliPipe],
  template: `
    @if (d(); as c) {
      <article class="print-area card w-full p-5 sm:p-8" style="print-color-adjust: exact; -webkit-print-color-adjust: exact">
        <header class="border-b-2 border-slate-300 pb-4 text-center dark:border-slate-700">
          @if (c.template.header) { <p class="text-xs text-slate-500">{{ c.template.header }}</p> }
          <h1 class="mt-1 text-lg font-bold">{{ c.template.school_name }}</h1>
          <p class="text-base font-bold text-brand-800 dark:text-brand-300">{{ c.template.title }} — {{ kindLabels[c.kind] }}</p>
          <p class="text-xs text-slate-500">{{ c.academic_year.title }} · {{ c.term.title }}</p>
        </header>

        <dl class="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
          <div><dt class="text-xs text-slate-500">نام و نام خانوادگی</dt><dd class="font-bold">{{ c.student.name }}</dd></div>
          <div><dt class="text-xs text-slate-500">کد دانش‌آموزی</dt><dd>{{ c.student.code }}</dd></div>
          <div><dt class="text-xs text-slate-500">پایه / کلاس</dt><dd>{{ c.student.grade }} / {{ c.student.classroom }}</dd></div>
          <div><dt class="text-xs text-slate-500">نام پدر</dt><dd>{{ c.student.father_name || '—' }}</dd></div>
        </dl>

        <div class="mt-5 overflow-x-auto">
          <table class="rtable w-full min-w-[34rem] text-sm">
            <thead class="border-y border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-900/60">
              <tr>
                <th class="px-3 py-2 text-start font-medium">درس</th>
                <th class="px-3 py-2 text-start font-medium">واحد</th>
                <th class="px-3 py-2 text-start font-medium">ارزشیابی‌ها</th>
                <th class="px-3 py-2 text-start font-medium">نمره</th>
                @if (c.template.show_class_average) { <th class="px-3 py-2 text-start font-medium">میانگین کلاس</th> }
                <th class="px-3 py-2 text-start font-medium">وضعیت</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (s of c.subjects; track s.subject_id) {
                <tr>
                  <td class="px-3 py-2 font-medium" data-label="درس">{{ s.name }}</td>
                  <td class="px-3 py-2" data-label="واحد">{{ fa(s.credits) }}</td>
                  <td class="px-3 py-2 text-xs text-slate-600 dark:text-slate-400" data-label="ارزشیابی‌ها">
                    @for (e of s.exams; track $index) { <span class="me-2 inline-block">{{ e.title }}: {{ examValue(e) }}</span> }
                  </td>
                  <td class="px-3 py-2 font-bold" data-label="نمره">
                    {{ s.final === null ? '—' : fa(s.final) }}@if (s.level) { <span class="ms-1 text-xs font-normal">({{ s.level }})</span> }
                    @if (!s.complete) { <span class="block text-xs font-normal text-amber-700 dark:text-amber-400">جبرانی در انتظار</span> }
                  </td>
                  @if (c.template.show_class_average) { <td class="px-3 py-2" data-label="میانگین کلاس">{{ s.class_average === null ? '—' : fa(s.class_average) }}</td> }
                  <td class="px-3 py-2" data-label="وضعیت">
                    @if (s.passed === null) { — } @else if (s.passed) { <span class="badge badge-ok">قبول</span> } @else { <span class="badge bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300">مردود</span> }
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="px-3 py-8 text-center text-slate-500">نمره تأییدشده‌ای برای این ترم ثبت نشده است.</td></tr>
              }
            </tbody>
          </table>
        </div>

        <div class="mt-5 grid gap-3 sm:grid-cols-3">
          <div class="rounded-lg bg-brand-50 p-3 dark:bg-brand-900/30">
            <p class="text-xs text-slate-500">معدل {{ kindLabels[c.kind] }}</p>
            <p class="text-xl font-bold">{{ c.term_average === null ? '—' : fa(c.term_average) }}@if (c.term_level) { <span class="ms-1 text-sm font-normal">({{ c.term_level }})</span> }</p>
          </div>
          @if (c.template.show_class_average) {
            <div class="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50"><p class="text-xs text-slate-500">معدل کلاس</p><p class="text-xl font-bold">{{ c.class_average === null ? '—' : fa(c.class_average) }}</p></div>
          }
          @if (c.template.show_rank && c.rank) {
            <div class="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50"><p class="text-xs text-slate-500">رتبه در کلاس</p><p class="text-xl font-bold">{{ fa(c.rank) }} از {{ fa(c.class_size) }}</p></div>
          }
        </div>

        <ul class="mt-4 space-y-1 text-sm">
          @if (c.attendance; as a) { <li>حضور و غیاب: {{ fa(a.days) }} روز ثبت‌شده — درصد حضور {{ fa(a.percent) }}٪ — غیبت موجه {{ fa(a.excused) }}، غیرموجه {{ fa(a.unexcused) }}، تأخیر {{ fa(a.late) }}</li> }
          @if (c.rewards.count) { <li>تشویق‌ها: {{ fa(c.rewards.count) }} مورد، {{ fa(c.rewards.points) }} امتیاز@if (c.rewards.titles.length) { ({{ c.rewards.titles.join('، ') }}) }</li> }
        </ul>

        @if (c.year; as y) {
          <div class="mt-4 rounded-lg border border-slate-300 p-4 dark:border-slate-700">
            <p class="text-sm">معدل سال تحصیلی: <strong>{{ y.average === null ? '—' : fa(y.average) }}</strong> — تعداد دروس مردودی: <strong>{{ fa(y.failed_subjects) }}</strong></p>
            @if (c.result; as r) {
              <p class="mt-2 font-bold" [class]="r.status === 'failed' ? 'text-red-700 dark:text-red-400' : 'text-brand-800 dark:text-brand-300'">نتیجه: {{ resultLabels[r.status] }}</p>
              @for (x of r.reasons; track $index) { <p class="text-xs text-slate-500">• {{ x }}</p> }
            }
          </div>
        }

        <footer class="mt-8 flex items-end justify-between gap-4 text-xs text-slate-500">
          <span>{{ c.template.footer }}</span>
          <span class="text-center">@if (c.template.principal) { مدیر مدرسه<br /><strong class="text-sm text-slate-700 dark:text-slate-300">{{ c.template.principal }}</strong> }</span>
        </footer>
        <p class="mt-3 text-center text-[10px] text-slate-400">تاریخ صدور: {{ c.generated_at | jalali }}</p>
      </article>
    }
  `,
})
export class ReportCardViewComponent {
  data = input<ReportCardData | null>(null);
  d = computed(() => this.data());

  fa = faDigits;
  kindLabels = KIND_LABELS;
  resultLabels = RESULT_LABELS;

  examValue(e: { score: number | null; status: string }): string {
    if (e.status === 'absent_excused') return 'غایب موجه';
    if (e.status === 'absent_unexcused') return '۰ (غایب)';
    if (e.status === 'exempt') return 'معاف';
    return e.score === null ? '—' : faDigits(e.score);
  }
}
