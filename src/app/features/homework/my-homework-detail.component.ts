import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliTimePipe } from '../../shared/jalali.pipe';
import { HwFilesComponent } from './files-panel.component';
import { STATE_LABELS, stateClass } from './homework.models';
import { HomeworkService } from './homework.service';

@Component({
  selector: 'app-my-homework-detail',
  standalone: true,
  imports: [FormsModule, RouterLink, JalaliTimePipe, HwFilesComponent],
  template: `
    <div class="mx-auto max-w-3xl">
      <a routerLink="/my/homework" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← تکالیف من</a>

      @if (data(); as d) {
        <header class="mt-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h1 class="text-xl font-bold">{{ d.homework.title }}</h1>
            <p class="mt-1 text-sm text-slate-500">{{ d.homework.subject }} · {{ d.homework.teacher }}</p>
            <p class="text-sm">مهلت: <strong>{{ d.homework.deadline | jalaliTime }}</strong>@if (d.homework.deadline !== d.homework.due_at) { <span class="text-xs text-slate-500"> (تمدیدشده؛ مهلت اصلی {{ d.homework.due_at | jalaliTime }})</span> }</p>
          </div>
          <span [class]="badge(d.state)">{{ labels[d.state] }}</span>
        </header>

        @if (d.homework.description) { <section class="card mt-4 p-5"><p class="whitespace-pre-line text-sm">{{ d.homework.description }}</p></section> }

        @if (d.files.length) {
          <section class="card mt-4 p-5" aria-labelledby="hf-h"><h2 id="hf-h" class="mb-2 font-bold">پیوست معلم</h2><app-hw-files [files]="d.files" /></section>
        }

        @if (d.submission?.score !== null && d.submission?.score !== undefined) {
          <p class="mt-4 rounded-lg bg-brand-50 px-4 py-3 text-sm font-bold dark:bg-brand-900/30" role="status">نمره شما: {{ fa(d.submission.score) }}@if (d.homework.max_score) { از {{ fa(d.homework.max_score) }} }</p>
        }
        @if (d.submission?.feedback) {
          <p class="mt-3 rounded-lg px-4 py-3 text-sm" [class]="d.state === 'needs_revision' ? 'bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200' : 'bg-slate-50 dark:bg-slate-800/50'" role="status">بازخورد معلم: {{ d.submission.feedback }}</p>
        }
        @if (d.state === 'needs_revision') {
          <p class="mt-3 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">معلم درخواست اصلاح داده است؛ پاسخ را ویرایش و دوباره ارسال کنید.</p>
        }

        <section class="card mt-4 p-5" aria-labelledby="ans-h">
          <h2 id="ans-h" class="mb-3 font-bold">پاسخ شما</h2>

          @if (!d.can_submit) { <p class="mb-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600 dark:bg-slate-800/50 dark:text-slate-400" role="status">{{ d.closed_reason }}</p> }

          @if (d.homework.kind === 'quiz') {
            <ol class="space-y-5">
              @for (q of d.homework.questions; track q.id; let n = $index) {
                <li>
                  <p class="mb-2 text-sm font-medium">{{ fa(n + 1) }}. {{ q.text }} <span class="text-xs text-slate-500">({{ fa(q.points) }} نمره)</span></p>
                  <div class="space-y-1" role="radiogroup" [attr.aria-label]="'سؤال ' + (n + 1)">
                    @for (o of q.options; track $index) {
                      <label class="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-800" [class.border-brand-500]="answers()[q.id] === $index">
                        <input type="radio" class="accent-brand-600" [name]="'q' + q.id" [value]="$index" [checked]="answers()[q.id] === $index" [disabled]="!d.can_submit" (change)="setAnswer(q.id, $index)" />
                        {{ o }}
                      </label>
                    }
                  </div>
                </li>
              }
            </ol>
          } @else {
            <textarea rows="6" class="input" placeholder="پاسخ خود را بنویسید (یا فایل/عکس پیوست کنید)" aria-label="پاسخ متنی" [ngModel]="text()" (ngModelChange)="text.set($event)" name="answer" [disabled]="!d.can_submit"></textarea>
            <div class="mt-4">
              <h3 class="mb-1 text-sm font-bold">فایل‌ها و عکس‌های پاسخ</h3>
              <app-hw-files [files]="d.submission?.files ?? []" [canDelete]="d.can_submit" [camera]="true" [uploader]="d.can_submit ? uploader : null" emptyText="فایلی پیوست نشده است." (changed)="load()" />
            </div>
          }

          @if (error()) { <p class="field-error mt-3" role="alert">{{ error() }}</p> }

          @if (d.can_submit) {
            <div class="mt-4 flex justify-end">
              <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="submit()">{{ saving() ? 'در حال ارسال…' : d.submission && d.submission.attempts ? 'ارسال مجدد پاسخ' : 'ارسال پاسخ' }}</button>
            </div>
            @if (d.homework.allow_resubmit && d.homework.kind === 'regular') { <p class="mt-2 text-xs text-slate-500">تا پایان مهلت می‌توانید پاسخ را دوباره ارسال کنید.</p> }
          }
          @if (d.submission?.submitted_at) { <p class="mt-3 text-xs text-slate-500">آخرین ارسال: {{ d.submission.submitted_at | jalaliTime }} — {{ fa(d.submission.attempts) }} بار ارسال@if (d.submission.is_late) { (با تأخیر) }</p> }
        </section>
      } @else if (error()) {
        <p class="card mt-4 p-6 text-center text-slate-500">{{ error() }}</p>
      } @else {
        <p class="mt-6 text-center text-slate-500">در حال بارگذاری…</p>
      }
    </div>
  `,
})
export class MyHomeworkDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private api = inject(HomeworkService);
  private toast = inject(ToastService);

  fa = faDigits;
  labels = STATE_LABELS;
  badge = stateClass;

  data = signal<any | null>(null);
  text = signal('');
  answers = signal<Record<number, number>>({});
  error = signal('');
  saving = signal(false);

  private get id(): number {
    return Number(this.route.snapshot.paramMap.get('id'));
  }

  uploader = (file: File) => this.api.myUpload(this.id, file);

  ngOnInit(): void {
    this.load(true);
  }

  load(fill = false): void {
    this.api.myGet(this.id).subscribe({
      next: (d) => {
        this.data.set(d);
        if (fill) {
          this.text.set(d.submission?.answer_text ?? '');
          this.answers.set(d.submission?.answers ?? {});
        }
      },
      error: (e: HttpErrorResponse) => this.error.set(e.status === 403 ? 'این تکلیف برای شما تعریف نشده است.' : 'دریافت تکلیف انجام نشد.'),
    });
  }

  setAnswer(qid: number, idx: number): void {
    this.answers.update((a) => ({ ...a, [qid]: idx }));
  }

  submit(): void {
    this.error.set('');
    this.saving.set(true);
    this.api.mySubmit(this.id, { answer_text: this.text().trim() || null, answers: this.answers() }).subscribe({
      next: (d) => {
        this.saving.set(false);
        this.data.set(d);
        this.toast.success(d.homework.kind === 'quiz' ? 'پاسخ‌ها ثبت و تصحیح شد.' : 'پاسخ ارسال شد.');
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        this.error.set((e.error?.errors && (Object.values(e.error.errors)[0] as string[])[0]) || e.error?.message || 'ارسال انجام نشد.');
      },
    });
  }
}
