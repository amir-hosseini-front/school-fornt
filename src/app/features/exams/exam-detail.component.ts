import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliTimePipe } from '../../shared/jalali.pipe';
import { ExamAnalysisTabComponent } from './exam-analysis-tab.component';
import { ExamParticipantsTabComponent } from './exam-participants-tab.component';
import { ExamQuestionsTabComponent } from './exam-questions-tab.component';
import { Exam, ExamQuestionFull, MODE_LABELS, extractError } from './exams.models';
import { ExamsService } from './exams.service';

type Tab = 'questions' | 'participants' | 'analysis';

@Component({
  selector: 'app-exam-detail',
  standalone: true,
  imports: [RouterLink, JalaliTimePipe, ExamQuestionsTabComponent, ExamParticipantsTabComponent, ExamAnalysisTabComponent],
  template: `
    <div class="mx-auto max-w-5xl">
      <a routerLink="/exams" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← آزمون‌ها</a>

      @if (exam(); as e) {
        <div class="mb-4 mt-2 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 class="text-xl font-bold">{{ e.title }}</h1>
            <p class="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {{ e.classroom?.name }} — {{ e.subject?.name }}
              <span class="badge ms-2">{{ modes[e.mode] }}</span>
              @if (e.is_published) { <span class="badge ms-1 bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">منتشر شده</span> }
              @else { <span class="badge ms-1 bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">پیش‌نویس</span> }
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <a [routerLink]="['/exams', e.id, 'edit']" class="btn btn-secondary">ویرایش</a>
            @if (e.is_published) {
              <button type="button" class="btn btn-secondary" [disabled]="busy() || participants() > 0" [title]="participants() > 0 ? 'آزمونی که شرکت‌کننده دارد از انتشار خارج نمی‌شود' : ''" (click)="publish(false)">لغو انتشار</button>
            } @else {
              <button type="button" class="btn btn-primary" [disabled]="busy()" (click)="publish(true)">انتشار برای دانش‌آموزان</button>
            }
            <button type="button" class="btn btn-secondary" [disabled]="busy()" (click)="duplicate()">کپی برای زمان جدید</button>
            <button type="button" class="btn btn-danger" [disabled]="busy()" (click)="remove()">حذف</button>
          </div>
        </div>

        <section class="card mb-4 grid gap-3 p-4 text-sm sm:grid-cols-2 lg:grid-cols-4" aria-label="مشخصات آزمون">
          <div><span class="block text-xs text-slate-500">شروع</span>{{ e.starts_at ? (e.starts_at | jalaliTime) : 'بدون زمان‌بندی' }}</div>
          <div><span class="block text-xs text-slate-500">پایان بازه</span>{{ e.ends_at ? (e.ends_at | jalaliTime) : '—' }}</div>
          <div><span class="block text-xs text-slate-500">مدت</span>{{ e.duration_minutes ? fa(e.duration_minutes) + ' دقیقه' : 'تا پایان بازه' }}</div>
          <div><span class="block text-xs text-slate-500">دفعات مجاز</span>{{ e.max_attempts ? fa(e.max_attempts) : 'نامحدود' }}</div>
          <div><span class="block text-xs text-slate-500">مجموع بارم</span>{{ fa(e.total_points) }}</div>
          <div><span class="block text-xs text-slate-500">نمره منفی</span>{{ e.negative_ratio ? fa(e.negative_ratio) + ' بارم' : 'ندارد' }}</div>
          <div><span class="block text-xs text-slate-500">اعلام نتیجه</span>{{ e.show_result === 'immediate' ? 'بلافاصله' : 'پس از تأیید معلم' }}</div>
          <div><span class="block text-xs text-slate-500">دانش‌آموزان</span>{{ fa(targetCount()) }} نفر ({{ fa(participants()) }} نفر شرکت کرده)</div>
        </section>

        @if (pending() > 0) {
          <p class="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200" role="status">
            {{ fa(pending()) }} پاسخ تشریحی در انتظار تصحیح است. از تب «شرکت‌کنندگان» وارد هر تلاش شوید و نمره بدهید.
          </p>
        }
        @if (participants() > 0) {
          <div class="mb-4 flex flex-wrap gap-2">
            <button type="button" class="btn btn-secondary" [disabled]="busy()" (click)="release(true)">انتشار نتیجه برای همه (تصحیح‌شده‌ها)</button>
            <button type="button" class="btn btn-ghost" [disabled]="busy()" (click)="release(false)">پنهان‌کردن نتیجه‌ها</button>
          </div>
        }

        <div class="mb-4 flex gap-1 border-b border-slate-200 dark:border-slate-800" role="tablist" aria-label="بخش‌های آزمون">
          @for (t of tabs; track t.key) {
            <button type="button" role="tab" class="-mb-px border-b-2 px-4 py-2 text-sm font-medium"
              [class.border-brand-600]="tab() === t.key" [class.text-brand-700]="tab() === t.key"
              [class.border-transparent]="tab() !== t.key" [attr.aria-selected]="tab() === t.key" (click)="tab.set(t.key)">{{ t.label }}</button>
          }
        </div>

        @switch (tab()) {
          @case ('questions') {
            <app-exam-questions-tab [examId]="e.id" [subjectId]="e.subject_id" [questions]="questions()" [locked]="locked()" [totalPoints]="e.total_points" (changed)="load()" />
          }
          @case ('participants') { <app-exam-participants-tab [examId]="e.id" /> }
          @case ('analysis') { <app-exam-analysis-tab [examId]="e.id" /> }
        }
      } @else {
        <p class="mt-6 text-center text-slate-500">{{ error() || 'در حال بارگذاری…' }}</p>
      }
    </div>
  `,
})
export class ExamDetailComponent implements OnInit {
  private api = inject(ExamsService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(ToastService);

  fa = faDigits;
  modes = MODE_LABELS;
  id = Number(this.route.snapshot.paramMap.get('id'));
  tabs: { key: Tab; label: string }[] = [
    { key: 'questions', label: 'سؤال‌ها' },
    { key: 'participants', label: 'شرکت‌کنندگان و تصحیح' },
    { key: 'analysis', label: 'تحلیل آزمون' },
  ];

  exam = signal<Exam | null>(null);
  questions = signal<ExamQuestionFull[]>([]);
  locked = signal(false);
  participants = signal(0);
  targetCount = signal(0);
  pending = signal(0);
  tab = signal<Tab>('questions');
  busy = signal(false);
  error = signal('');

  hasData = computed(() => !!this.exam());

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.get(this.id).subscribe({
      next: (r) => {
        this.exam.set(r.exam);
        this.questions.set(r.questions);
        this.locked.set(r.locked);
        this.participants.set(r.participants);
        this.targetCount.set(r.target_count);
        this.pending.set(r.pending_manual);
      },
      error: () => this.error.set('این آزمون پیدا نشد یا دسترسی ندارید.'),
    });
  }

  publish(value: boolean): void {
    this.busy.set(true);
    this.api.publish(this.id, value).subscribe({
      next: () => {
        this.busy.set(false);
        this.toast.success(value ? 'آزمون برای دانش‌آموزان منتشر شد.' : 'انتشار آزمون لغو شد.');
        this.load();
      },
      error: (e) => {
        this.busy.set(false);
        this.toast.error(extractError(e, 'تغییر وضعیت انتشار انجام نشد.'));
      },
    });
  }

  release(value: boolean): void {
    if (value && !confirm('نتیجه همه تلاش‌های کاملاً تصحیح‌شده برای دانش‌آموزان نمایش داده شود؟')) return;
    this.busy.set(true);
    this.api.release(this.id, value).subscribe({
      next: (r) => {
        this.busy.set(false);
        this.toast.success(`${faDigits(r.updated)} نتیجه ${value ? 'منتشر' : 'پنهان'} شد.`);
      },
      error: (e) => {
        this.busy.set(false);
        this.toast.error(extractError(e, 'انجام نشد.'));
      },
    });
  }

  duplicate(): void {
    this.busy.set(true);
    this.api.duplicate(this.id, {}).subscribe({
      next: (copy) => {
        this.busy.set(false);
        this.toast.success('کپی ساخته شد؛ زمان برگزاری آن را تنظیم کنید.');
        this.router.navigate(['/exams', copy.id, 'edit']);
      },
      error: (e) => {
        this.busy.set(false);
        this.toast.error(extractError(e, 'کپی انجام نشد.'));
      },
    });
  }

  remove(): void {
    const warn = this.participants() > 0 ? 'این آزمون شرکت‌کننده دارد و همه پاسخ‌ها و نمرات آن هم حذف می‌شود.' : 'این آزمون حذف شود؟';
    if (!confirm(warn + ' این کار بازگشت‌پذیر نیست.')) return;
    this.busy.set(true);
    this.api.remove(this.id).subscribe({
      next: () => {
        this.toast.success('آزمون حذف شد.');
        this.router.navigate(['/exams']);
      },
      error: (e) => {
        this.busy.set(false);
        this.toast.error(extractError(e, 'حذف انجام نشد.'));
      },
    });
  }
}
