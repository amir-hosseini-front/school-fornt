import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { faDigits } from '../../shared/jalali';
import { JalaliTimePipe } from '../../shared/jalali.pipe';
import { QTYPE_LABELS, extractError } from './exams.models';
import { ExamsService } from './exams.service';
import { QuestionMediaComponent } from './question-media.component';

/** نتیجه آزمون برای دانش‌آموز؛ پاسخ صحیح فقط در صورت اجازه معلم نمایش داده می‌شود */
@Component({
  selector: 'app-exam-result',
  standalone: true,
  imports: [RouterLink, JalaliTimePipe, QuestionMediaComponent],
  template: `
    <div class="mx-auto max-w-3xl">
      <a routerLink="/my-exams" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← آزمون‌های من</a>

      @if (d(); as r) {
        <h1 class="mb-1 mt-2 text-xl font-bold">{{ r.exam.title }}</h1>
        <p class="mb-4 text-sm text-slate-600 dark:text-slate-400">تلاش {{ fa(r.attempt.attempt_no) }} — ثبت: {{ r.attempt.submitted_at | jalaliTime }}@if (r.attempt.auto_submitted) { <span class="badge ms-2">با پایان زمان خودکار ثبت شد</span> }</p>

        @if (!r.released) {
          <p class="card p-5 text-center" role="status">{{ r.message }}</p>
        } @else {
          <section class="card mb-4 p-5 text-center" aria-label="نمره">
            <span class="block text-sm text-slate-500">نمره شما</span>
            <span class="text-3xl font-bold">{{ fa(r.score) }}</span> <span class="text-slate-500">از {{ fa(r.exam.total_points) }}</span>
            @if (r.percent !== null) { <span class="block text-sm text-slate-500">{{ fa(r.percent) }}٪</span> }
          </section>
          @if (r.feedback) { <p class="card mb-4 whitespace-pre-line p-4 text-sm"><strong>بازخورد معلم:</strong> {{ r.feedback }}</p> }

          <ol class="space-y-3">
            @for (it of r.items; track it.id; let i = $index) {
              <li class="card p-4">
                <div class="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>سؤال {{ fa(i + 1) }} — {{ typeLabels[it.type] }}</span>
                  <span>
                    @if (it.is_correct === true) { <span class="badge bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">درست</span> }
                    @else if (it.is_blank) { <span class="badge">بدون پاسخ</span> }
                    @else if (it.is_correct === false && it.type !== 'essay' && it.score > 0) { <span class="badge bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">نمره جزئی</span> }
                    @else if (it.is_correct === false) { <span class="badge bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300">نادرست</span> }
                    {{ fa(it.score ?? 0) }} از {{ fa(it.points) }}
                  </span>
                </div>
                <p class="whitespace-pre-line font-medium">{{ it.text }}</p>
                @if (it.has_media) { <div class="mt-2"><app-q-media [url]="mediaUrl(it.id)" [mime]="it.media_mime" /></div> }

                <div class="mt-3 text-sm">
                  @switch (it.type) {
                    @case ('mcq') {
                      <ul class="space-y-1">
                        @for (o of it.options; track o.i) {
                          <li class="rounded-lg border px-3 py-1.5" [class]="optClass(it, o.i)">
                            {{ o.text }}
                            @if (it.response === o.i) { <span class="text-xs"> ← پاسخ شما</span> }
                            @if (it.correct_answer && it.correct_answer.index === o.i) { <span class="text-xs"> ✓ پاسخ صحیح</span> }
                          </li>
                        }
                      </ul>
                    }
                    @case ('true_false') {
                      <p>پاسخ شما: <strong>{{ it.response === null || it.response === undefined ? 'بدون پاسخ' : it.response ? 'درست' : 'غلط' }}</strong></p>
                      @if (it.correct_answer !== undefined) { <p class="text-emerald-700 dark:text-emerald-400">پاسخ صحیح: {{ it.correct_answer ? 'درست' : 'غلط' }}</p> }
                    }
                    @case ('fill_blank') {
                      @for (b of blanks(it); track $index; let bi = $index) {
                        <p>جای خالی {{ fa(bi + 1) }}: <strong>{{ b || '—' }}</strong>
                          @if (it.correct_answer) { <span class="text-emerald-700 dark:text-emerald-400"> (پاسخ صحیح: {{ it.correct_answer[bi]?.join(' / ') }})</span> }
                        </p>
                      }
                    }
                    @case ('matching') {
                      @for (l of it.lefts; track l.i) {
                        <p>{{ l.text }} ← <strong>{{ chosen(it, l.i) }}</strong>
                          @if (it.correct_answer) { <span class="text-emerald-700 dark:text-emerald-400"> (صحیح: {{ it.correct_answer[l.i]?.right }})</span> }
                        </p>
                      }
                    }
                    @case ('essay') {
                      <p class="whitespace-pre-line rounded-lg bg-slate-50 p-3 dark:bg-slate-900/60">{{ it.response || 'بدون پاسخ' }}</p>
                    }
                  }
                </div>

                @if (it.feedback) { <p class="mt-2 text-sm"><strong>بازخورد معلم:</strong> {{ it.feedback }}</p> }
                @if (it.explanation) { <p class="mt-2 rounded-lg bg-brand-50 p-3 text-sm dark:bg-brand-900/30"><strong>توضیح:</strong> {{ it.explanation }}</p> }
              </li>
            }
          </ol>
        }
      } @else {
        <p class="mt-8 text-center text-slate-500">{{ error() || 'در حال بارگذاری…' }}</p>
      }
    </div>
  `,
})
export class ExamResultComponent implements OnInit {
  private api = inject(ExamsService);
  private route = inject(ActivatedRoute);

  fa = faDigits;
  typeLabels = QTYPE_LABELS;
  attemptId = Number(this.route.snapshot.paramMap.get('attemptId'));
  d = signal<any>(null);
  error = signal('');

  ngOnInit(): void {
    this.api.result(this.attemptId).subscribe({
      next: (r) => this.d.set(r),
      error: (e) => this.error.set(extractError(e, 'نتیجه پیدا نشد.')),
    });
  }

  mediaUrl(id: number): string {
    return this.api.examMediaUrl(id);
  }

  optClass(it: any, i: number): string {
    const correct = it.correct_answer && it.correct_answer.index === i;
    const mine = it.response === i;
    if (correct) return 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30';
    if (mine) return 'border-red-400 bg-red-50 dark:bg-red-950/30';
    return 'border-slate-200 dark:border-slate-700';
  }

  blanks(it: any): string[] {
    return Array.isArray(it.response) ? it.response : [];
  }

  chosen(it: any, left: number): string {
    const r = it.response;
    if (!r || r[left] === undefined) return '—';
    return it.rights?.find((x: any) => x.i === r[left])?.text ?? '—';
  }
}
