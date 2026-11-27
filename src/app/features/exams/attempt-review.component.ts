import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliTimePipe } from '../../shared/jalali.pipe';
import { QTYPE_LABELS, correctText, extractError, responseText } from './exams.models';
import { ExamsService } from './exams.service';
import { QuestionMediaComponent } from './question-media.component';

/** مشاهده پاسخ‌نامه یک تلاش، تصحیح سؤال‌های تشریحی و اصلاح نمره */
@Component({
  selector: 'app-attempt-review',
  standalone: true,
  imports: [FormsModule, RouterLink, JalaliTimePipe, QuestionMediaComponent],
  template: `
    <div class="mx-auto max-w-3xl">
      @if (data(); as d) {
        <a [routerLink]="['/exams', d.exam.id]" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← {{ d.exam.title }}</a>
        <h1 class="mb-1 mt-2 text-xl font-bold">پاسخ‌نامه {{ d.attempt.student.full_name }}</h1>
        <p class="mb-4 text-sm text-slate-600 dark:text-slate-400">
          تلاش {{ fa(d.attempt.attempt_no) }} — ثبت: {{ d.attempt.submitted_at | jalaliTime }}
          @if (d.attempt.auto_submitted) { <span class="badge ms-2">با پایان زمان خودکار ثبت شد</span> }
        </p>

        <section class="card mb-4 flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <span class="block text-xs text-slate-500">نمره فعلی</span>
            <span class="text-2xl font-bold">{{ fa(d.attempt.score ?? 0) }}</span> از {{ fa(d.exam.total_points) }}
          </div>
          <div class="text-sm">
            @if (d.attempt.pending_manual > 0) { <span class="badge bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">{{ fa(d.attempt.pending_manual) }} سؤال بدون تصحیح</span> }
            @else if (d.attempt.result_released) { <span class="badge bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">نتیجه برای دانش‌آموز منتشر شده</span> }
            @else { <span class="badge">نتیجه منتشر نشده</span> }
          </div>
        </section>

        <ol class="space-y-4">
          @for (it of d.items; track it.question.id; let i = $index) {
            <li class="card p-4">
              <p class="mb-1 text-xs text-slate-500">سؤال {{ fa(i + 1) }} — {{ typeLabels[it.question.type] }} — بارم {{ fa(it.question.points) }}</p>
              <p class="whitespace-pre-line font-medium">{{ it.question.text }}</p>
              @if (it.question.has_media) { <div class="mt-2"><app-q-media [url]="mediaUrl(it.question.id)" [mime]="it.question.media_mime" /></div> }

              <div class="mt-3 rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-900/60">
                <span class="block text-xs text-slate-500">پاسخ دانش‌آموز</span>
                <p class="whitespace-pre-line">{{ resp(it) }}</p>
              </div>
              @if (it.question.type !== 'essay') {
                <p class="mt-2 whitespace-pre-line text-sm text-emerald-700 dark:text-emerald-400">پاسخ صحیح: {{ correct(it.question) }}</p>
              } @else if (it.question.data.guide) {
                <p class="mt-2 whitespace-pre-line text-sm text-emerald-700 dark:text-emerald-400">راهنمای تصحیح: {{ it.question.data.guide }}</p>
              }

              @if (it.answer; as a) {
                <div class="mt-3 grid gap-2 sm:grid-cols-[8rem_1fr]">
                  <div>
                    <label class="label" [attr.for]="'sc' + a.id">نمره</label>
                    <input [id]="'sc' + a.id" type="number" step="0.25" [min]="it.question.type === 'essay' ? 0 : -it.question.points" [max]="it.question.points" class="input"
                      [ngModel]="scores()[a.id]" (ngModelChange)="setScore(a.id, $event)" [ngModelOptions]="{ standalone: true }" />
                    @if (a.needs_manual && a.score === null) { <p class="mt-1 text-xs text-amber-700">در انتظار تصحیح</p> }
                  </div>
                  <div>
                    <label class="label" [attr.for]="'fb' + a.id">بازخورد (اختیاری)</label>
                    <input [id]="'fb' + a.id" type="text" class="input" [ngModel]="feedbacks()[a.id]" (ngModelChange)="setFeedback(a.id, $event)" [ngModelOptions]="{ standalone: true }" />
                  </div>
                </div>
              }
            </li>
          }
        </ol>

        <section class="card mt-4 p-4">
          <label class="label" for="ov-fb">بازخورد کلی به دانش‌آموز</label>
          <textarea id="ov-fb" rows="3" class="input" [ngModel]="overall()" (ngModelChange)="overall.set($event)" [ngModelOptions]="{ standalone: true }"></textarea>
        </section>

        @if (error()) { <p class="field-error mt-3" role="alert">{{ error() }}</p> }
        <div class="mt-4 flex flex-wrap justify-end gap-2">
          <button type="button" class="btn btn-secondary" [disabled]="saving()" (click)="save(false)">ذخیره نمره‌ها</button>
          <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="save(true)">ذخیره و انتشار نتیجه</button>
        </div>
      } @else {
        <p class="mt-6 text-center text-slate-500">{{ error() || 'در حال بارگذاری…' }}</p>
      }
    </div>
  `,
})
export class AttemptReviewComponent implements OnInit {
  private api = inject(ExamsService);
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);

  fa = faDigits;
  typeLabels = QTYPE_LABELS;
  attemptId = Number(this.route.snapshot.paramMap.get('attemptId'));

  data = signal<any>(null);
  scores = signal<Record<number, number | null>>({});
  feedbacks = signal<Record<number, string>>({});
  overall = signal('');
  saving = signal(false);
  error = signal('');

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    this.api.attempt(this.attemptId).subscribe({
      next: (d) => {
        this.data.set(d);
        const sc: Record<number, number | null> = {};
        const fb: Record<number, string> = {};
        for (const it of d.items) {
          if (it.answer) {
            sc[it.answer.id] = it.answer.score;
            fb[it.answer.id] = it.answer.feedback ?? '';
          }
        }
        this.scores.set(sc);
        this.feedbacks.set(fb);
        this.overall.set(d.attempt.feedback ?? '');
      },
      error: (e) => this.error.set(extractError(e, 'این پاسخ‌نامه پیدا نشد یا هنوز ثبت نهایی نشده است.')),
    });
  }

  mediaUrl(id: number): string {
    return this.api.examMediaUrl(id);
  }

  resp(it: any): string {
    return responseText(it.question, it.answer?.response ?? null);
  }

  correct(q: any): string {
    return correctText(q);
  }

  setScore(id: number, v: number | null): void {
    this.scores.update((s) => ({ ...s, [id]: v === null || (v as any) === '' ? null : Number(v) }));
  }

  setFeedback(id: number, v: string): void {
    this.feedbacks.update((f) => ({ ...f, [id]: v }));
  }

  save(release: boolean): void {
    this.error.set('');
    const grades = Object.entries(this.scores())
      .filter(([, score]) => score !== null && score !== undefined)
      .map(([id, score]) => ({ answer_id: Number(id), score, feedback: this.feedbacks()[Number(id)] || null }));

    this.saving.set(true);
    this.api.grade(this.attemptId, { grades, feedback: this.overall().trim() || null, release }).subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.success(release ? 'نمره‌ها ذخیره و نتیجه منتشر شد.' : 'نمره‌ها ذخیره شد.');
        this.load();
      },
      error: (e) => {
        this.saving.set(false);
        this.error.set(extractError(e, 'ذخیره انجام نشد.'));
      },
    });
  }
}
