import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliTimePipe } from '../../shared/jalali.pipe';
import { MODE_LABELS, extractError, stateLabel } from './exams.models';
import { ExamsService } from './exams.service';

@Component({
  selector: 'app-my-exam-info',
  standalone: true,
  imports: [RouterLink, JalaliTimePipe],
  template: `
    <div class="mx-auto max-w-2xl">
      <a routerLink="/my-exams" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← آزمون‌های من</a>

      @if (e(); as x) {
        <h1 class="mb-1 mt-2 text-xl font-bold">{{ x.title }}</h1>
        <p class="mb-4 text-sm text-slate-600 dark:text-slate-400">{{ x.subject }}@if (x.teacher) { — {{ x.teacher }} } <span class="badge ms-2">{{ modes[x.mode] }}</span> <span class="badge ms-1">{{ state() }}</span></p>

        @if (x.description) { <p class="card mb-4 whitespace-pre-line p-4 text-sm">{{ x.description }}</p> }

        <section class="card mb-4 p-4" aria-label="قوانین آزمون">
          <h2 class="mb-2 font-bold">قوانین آزمون</h2>
          <ul class="list-disc space-y-1 ps-5 text-sm">
            <li>{{ fa(x.questions_count ?? 0) }} سؤال، مجموع {{ fa(x.total_points) }} نمره.</li>
            @if (x.starts_at) { <li>بازه برگزاری: از {{ x.starts_at | jalaliTime }}@if (x.ends_at) { تا {{ x.ends_at | jalaliTime }} }.</li> }
            @if (x.duration_minutes) { <li>مدت پاسخ‌گویی: {{ fa(x.duration_minutes) }} دقیقه از لحظه شروع. با پایان زمان، پاسخ‌های شما خودکار ثبت می‌شود.</li> }
            <li>{{ x.max_attempts ? 'حداکثر ' + fa(x.max_attempts) + ' بار می‌توانید شرکت کنید' : 'تعداد دفعات شرکت نامحدود است' }} ({{ fa(x.attempts_used) }} بار شرکت کرده‌اید).</li>
            @if (x.negative_ratio > 0) { <li>پاسخ غلط چهارگزینه‌ای و درست/غلط نمره منفی دارد؛ سؤال بدون پاسخ نمره منفی ندارد.</li> }
            @if (x.shuffle_questions) { <li>ترتیب سؤال‌ها برای هر نفر متفاوت است.</li> }
            <li>پاسخ‌های شما هر چند ثانیه خودکار ذخیره می‌شود؛ اگر صفحه بسته شد، از همین‌جا ادامه دهید.</li>
          </ul>
          @if (x.track_activity) {
            <p class="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
              <strong>حریم خصوصی:</strong> در این آزمون فقط «تعداد دفعات خروج از صفحه و کپی/پیست» برای معلم ثبت می‌شود. دوربین، میکروفون و صفحه‌نمایش شما هرگز استفاده نمی‌شود.
            </p>
          }
        </section>

        @if (x.attempts.length) {
          <section class="card mb-4 p-4" aria-label="تلاش‌های قبلی">
            <h2 class="mb-2 font-bold">تلاش‌های شما</h2>
            <ul class="divide-y divide-slate-100 text-sm dark:divide-slate-800">
              @for (a of x.attempts; track a.id) {
                <li class="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span>تلاش {{ fa(a.attempt_no) }}@if (a.submitted_at) { — {{ a.submitted_at | jalaliTime }} }@if (a.auto_submitted) { <span class="badge ms-2">پایان زمان</span> }</span>
                  @if (a.status === 'in_progress') {
                    <a [routerLink]="['/my-exams/attempt', a.id]" class="btn btn-primary px-3 py-1">ادامه</a>
                  } @else if (a.result_released) {
                    <a [routerLink]="['/my-exams/result', a.id]" class="text-brand-700 hover:underline dark:text-brand-400">نمره {{ fa(a.score ?? 0) }} از {{ fa(a.total_points) }} — مشاهده</a>
                  } @else {
                    <a [routerLink]="['/my-exams/result', a.id]" class="text-slate-500 hover:underline">ثبت شد؛ نتیجه هنوز اعلام نشده</a>
                  }
                </li>
              }
            </ul>
          </section>
        }

        @if (error()) { <p class="field-error mb-3" role="alert">{{ error() }}</p> }
        @if (x.running_attempt_id) {
          <a [routerLink]="['/my-exams/attempt', x.running_attempt_id]" class="btn btn-primary w-full">ادامه آزمون در حال انجام</a>
        } @else if (x.can_start) {
          <button type="button" class="btn btn-primary w-full" [disabled]="starting()" (click)="start()">{{ starting() ? 'در حال شروع…' : x.attempts_used ? 'شروع تلاش جدید' : 'شروع آزمون' }}</button>
          @if (x.duration_minutes) { <p class="mt-2 text-center text-xs text-slate-500">با زدن دکمه، زمان‌سنج {{ fa(x.duration_minutes) }} دقیقه‌ای شروع می‌شود.</p> }
        } @else {
          <p class="rounded-lg bg-slate-100 px-4 py-3 text-center text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">{{ x.reason }}</p>
        }
      } @else {
        <p class="mt-6 text-center text-slate-500">{{ error() || 'در حال بارگذاری…' }}</p>
      }
    </div>
  `,
})
export class MyExamInfoComponent implements OnInit {
  private api = inject(ExamsService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(ToastService);

  fa = faDigits;
  modes = MODE_LABELS;
  id = Number(this.route.snapshot.paramMap.get('id'));
  e = signal<any>(null);
  starting = signal(false);
  error = signal('');

  ngOnInit(): void {
    this.api.myGet(this.id).subscribe({
      next: (r) => this.e.set(r),
      error: (err) => this.error.set(extractError(err, 'این آزمون پیدا نشد یا برای شما تعریف نشده است.')),
    });
  }

  state(): string {
    const x = this.e();
    return stateLabel(x.window, !!x.running_attempt_id);
  }

  start(): void {
    this.starting.set(true);
    this.error.set('');
    this.api.start(this.id).subscribe({
      next: (r) => this.router.navigate(['/my-exams/attempt', r.attempt.id]),
      error: (err) => {
        this.starting.set(false);
        this.error.set(extractError(err, 'شروع آزمون انجام نشد.'));
        this.toast.error(this.error());
        this.api.myGet(this.id).subscribe({ next: (r) => this.e.set(r), error: () => {} });
      },
    });
  }
}
