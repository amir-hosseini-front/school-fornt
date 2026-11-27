import { Component, HostListener, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { PublicQuestion, extractError } from './exams.models';
import { ExamsService, RunPayload } from './exams.service';
import { QuestionMediaComponent } from './question-media.component';

type Answers = Record<number, any>;

/** صفحه حل آزمون: تایمر مبتنی بر ساعت سرور، ذخیره خودکار، ثبت نهایی با پایان زمان */
@Component({
  selector: 'app-take-exam',
  standalone: true,
  imports: [FormsModule, QuestionMediaComponent],
  template: `
    @if (run(); as r) {
      <div class="mx-auto max-w-3xl pb-24">
        <header class="sticky top-0 z-20 -mx-4 mb-4 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="min-w-0">
              <h1 class="truncate font-bold">{{ r.exam.title }}</h1>
              <p class="text-xs text-slate-500">{{ fa(answeredCount()) }} از {{ fa(r.questions.length) }} سؤال پاسخ داده شده · {{ saveLabel() }}</p>
            </div>
            <div class="flex items-center gap-3">
              @if (hasDeadline()) {
                <span dir="ltr" [class]="timerClass()"
                  role="timer" [attr.aria-label]="'زمان باقی‌مانده ' + fmt(remaining())">{{ fmt(remaining()) }}</span>
              }
              <button type="button" class="btn btn-primary" [disabled]="submitting()" (click)="confirming.set(true)">پایان آزمون</button>
            </div>
          </div>
          <nav class="mt-2 flex flex-wrap gap-1" aria-label="فهرست سؤال‌ها">
            @for (q of r.questions; track q.id; let i = $index) {
              <button type="button" [class]="paletteClass(isAnswered(q))"
                [attr.aria-label]="'سؤال ' + (i + 1) + (isAnswered(q) ? ' پاسخ داده شده' : ' بدون پاسخ')" (click)="goTo(q.id)">{{ fa(i + 1) }}</button>
            }
          </nav>
        </header>

        @if (r.exam.track_activity) {
          <p class="mb-3 rounded-lg bg-slate-50 p-2 text-xs text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
            فقط تعداد دفعات خروج از این صفحه و کپی/پیست برای معلم ثبت می‌شود؛ دوربین و میکروفون استفاده نمی‌شود.
          </p>
        }
        @if (r.exam.description) { <p class="card mb-4 whitespace-pre-line p-4 text-sm">{{ r.exam.description }}</p> }
        @if (offline()) { <p class="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200" role="alert">ارتباط با سرور برقرار نیست. پاسخ‌های شما در این صفحه می‌ماند و به‌محض برگشت اینترنت ذخیره می‌شود؛ صفحه را نبندید.</p> }

        <ol class="space-y-4">
          @for (q of r.questions; track q.id; let i = $index) {
            <li class="card p-4" [id]="'qa-' + q.id">
              <p class="mb-1 text-xs text-slate-500">سؤال {{ fa(i + 1) }} — {{ fa(q.points) }} نمره</p>

              @if (q.type === 'fill_blank') {
                <p class="leading-10">
                  @for (seg of segments(q); track $index; let si = $index) {
                    <span class="whitespace-pre-line">{{ seg }}</span>
                    @if (si < segments(q).length - 1) {
                      <input type="text" class="input mx-1 inline-block w-40 py-1" [attr.aria-label]="'جای خالی ' + (si + 1) + ' از سؤال ' + (i + 1)"
                        [ngModel]="blankValue(q.id, si)" (ngModelChange)="setBlank(q, si, $event)" [ngModelOptions]="{ standalone: true }" autocomplete="off" />
                    }
                  }
                </p>
              } @else {
                <p class="whitespace-pre-line font-medium">{{ q.text }}</p>
              }

              @if (q.has_media) { <div class="mt-2"><app-q-media [url]="mediaUrl(q.id)" [mime]="q.media_mime" /></div> }

              <div class="mt-3">
                @switch (q.type) {
                  @case ('mcq') {
                    <div role="radiogroup" [attr.aria-label]="'گزینه‌های سؤال ' + (i + 1)" class="space-y-1">
                      @for (o of q.options; track o.i) {
                        <label class="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700" [class.border-brand-500]="answers()[q.id] === o.i" [class.bg-brand-50]="answers()[q.id] === o.i">
                          <input type="radio" class="mt-0.5 accent-brand-600" [name]="'q' + q.id" [checked]="answers()[q.id] === o.i" (change)="set(q.id, o.i)" /> {{ o.text }}
                        </label>
                      }
                    </div>
                    @if (answers()[q.id] !== null && answers()[q.id] !== undefined) { <button type="button" class="mt-1 text-xs text-slate-500 hover:underline" (click)="set(q.id, null)">پاک‌کردن پاسخ</button> }
                  }
                  @case ('true_false') {
                    <div role="radiogroup" [attr.aria-label]="'درست یا غلط سؤال ' + (i + 1)" class="flex gap-2">
                      <label class="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700" [class.border-brand-500]="answers()[q.id] === true" [class.bg-brand-50]="answers()[q.id] === true">
                        <input type="radio" class="accent-brand-600" [name]="'q' + q.id" [checked]="answers()[q.id] === true" (change)="set(q.id, true)" /> درست
                      </label>
                      <label class="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700" [class.border-brand-500]="answers()[q.id] === false" [class.bg-brand-50]="answers()[q.id] === false">
                        <input type="radio" class="accent-brand-600" [name]="'q' + q.id" [checked]="answers()[q.id] === false" (change)="set(q.id, false)" /> غلط
                      </label>
                    </div>
                    @if (answers()[q.id] === true || answers()[q.id] === false) { <button type="button" class="mt-1 text-xs text-slate-500 hover:underline" (click)="set(q.id, null)">پاک‌کردن پاسخ</button> }
                  }
                  @case ('matching') {
                    <ul class="space-y-2">
                      @for (l of q.lefts; track l.i) {
                        <li class="flex flex-wrap items-center gap-2 text-sm">
                          <span class="min-w-32 flex-1">{{ l.text }}</span>
                          <select class="input w-auto min-w-40 flex-1 py-1" [attr.aria-label]="'جفت ' + l.text" [ngModel]="matchValue(q.id, l.i)" (ngModelChange)="setMatch(q, l.i, $event)" [ngModelOptions]="{ standalone: true }">
                            <option [ngValue]="null">— انتخاب کنید —</option>
                            @for (rt of q.rights; track rt.i) { <option [ngValue]="rt.i">{{ rt.text }}</option> }
                          </select>
                        </li>
                      }
                    </ul>
                  }
                  @case ('essay') {
                    <textarea rows="6" class="input" [attr.aria-label]="'پاسخ تشریحی سؤال ' + (i + 1)" [ngModel]="answers()[q.id] ?? ''" (ngModelChange)="set(q.id, $event)" [ngModelOptions]="{ standalone: true }"></textarea>
                  }
                }
              </div>
            </li>
          }
        </ol>

        @if (confirming()) {
          <div class="fixed inset-0 z-30 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="cf-h">
            <div class="card w-full max-w-sm p-5">
              <h2 id="cf-h" class="mb-2 font-bold">پایان آزمون؟</h2>
              <p class="mb-4 text-sm">
                @if (unanswered() > 0) { {{ fa(unanswered()) }} سؤال بدون پاسخ مانده است. }
                بعد از ثبت نهایی نمی‌توانید پاسخ‌ها را تغییر دهید.
              </p>
              @if (error()) { <p class="field-error mb-2" role="alert">{{ error() }}</p> }
              <div class="flex justify-end gap-2">
                <button type="button" class="btn btn-secondary" [disabled]="submitting()" (click)="confirming.set(false)">بازگشت به آزمون</button>
                <button type="button" class="btn btn-primary" [disabled]="submitting()" (click)="submit(false)">{{ submitting() ? 'در حال ثبت…' : 'ثبت نهایی' }}</button>
              </div>
            </div>
          </div>
        }

        @if (timeUp()) {
          <div class="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4" role="alertdialog" aria-modal="true" aria-labelledby="tu-h">
            <div class="card w-full max-w-sm p-5 text-center">
              <h2 id="tu-h" class="mb-2 font-bold">زمان آزمون تمام شد</h2>
              <p class="mb-3 text-sm">پاسخ‌های شما در حال ثبت نهایی است…</p>
              @if (error()) {
                <p class="field-error mb-2" role="alert">{{ error() }}</p>
                <button type="button" class="btn btn-primary" (click)="submit(true)">تلاش دوباره برای ثبت</button>
              }
            </div>
          </div>
        }
      </div>
    } @else {
      <p class="mt-10 text-center text-slate-500">{{ error() || 'در حال بارگذاری آزمون…' }}</p>
    }
  `,
})
export class TakeExamComponent implements OnInit, OnDestroy {
  private api = inject(ExamsService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(ToastService);

  fa = faDigits;
  attemptId = Number(this.route.snapshot.paramMap.get('attemptId'));

  run = signal<RunPayload | null>(null);
  answers = signal<Answers>({});
  remaining = signal(0);
  hasDeadline = signal(false);
  confirming = signal(false);
  submitting = signal(false);
  timeUp = signal(false);
  offline = signal(false);
  error = signal('');
  savedAt = signal<Date | null>(null);
  dirty = signal(false);

  private deadlineMs = 0;
  private offsetMs = 0; // اختلاف ساعت دستگاه با سرور
  private tick: ReturnType<typeof setInterval> | null = null;
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private periodic: ReturnType<typeof setInterval> | null = null;
  private events: { type: string }[] = [];
  private finished = false;
  private saving = false;

  answeredCount = computed(() => (this.run()?.questions ?? []).filter((q) => this.isAnswered(q)).length);
  unanswered = computed(() => (this.run()?.questions.length ?? 0) - this.answeredCount());
  saveLabel = computed(() => (this.offline() ? 'ذخیره نشده' : this.dirty() ? 'در حال ذخیره…' : this.savedAt() ? 'ذخیره شد' : 'آماده'));

  ngOnInit(): void {
    this.api.myAttempt(this.attemptId).subscribe({
      next: (r) => {
        if ('finished' in r) {
          this.router.navigate(['/my-exams/result', this.attemptId], { replaceUrl: true });
          return;
        }
        this.begin(r);
      },
      error: (e) => this.error.set(extractError(e, 'این آزمون پیدا نشد.')),
    });
  }

  ngOnDestroy(): void {
    this.stopTimers();
    this.detachTracking();
  }

  private begin(r: RunPayload): void {
    this.run.set(r);
    const draft: Answers = {};
    for (const q of r.questions) {
      const v = (r.answers as any)?.[q.id];
      if (v !== undefined) draft[q.id] = v;
    }
    this.answers.set(draft);

    this.offsetMs = new Date(r.attempt.server_now).getTime() - Date.now();
    if (r.attempt.deadline_at) {
      this.hasDeadline.set(true);
      this.deadlineMs = new Date(r.attempt.deadline_at).getTime();
      this.updateRemaining();
      this.tick = setInterval(() => this.updateRemaining(), 1000);
    }
    this.periodic = setInterval(() => {
      if (this.dirty() || this.events.length) this.save();
    }, 20000);
    if (r.exam.track_activity) this.attachTracking();
  }

  private updateRemaining(): void {
    const left = Math.max(0, Math.floor((this.deadlineMs - (Date.now() + this.offsetMs)) / 1000));
    this.remaining.set(left);
    if (left <= 0 && !this.finished && !this.timeUp()) {
      this.timeUp.set(true);
      this.confirming.set(false);
      this.submit(true);
    }
  }

  timerClass(): string {
    const base = 'rounded-lg px-3 py-1 text-lg font-bold tabular-nums ';
    return base + (this.remaining() <= 60 ? 'bg-red-100 text-red-700' : 'bg-slate-100 dark:bg-slate-800');
  }

  paletteClass(answered: boolean): string {
    return 'size-7 rounded text-xs ' + (answered ? 'bg-brand-600 text-white' : 'bg-slate-200 dark:bg-slate-700');
  }

  fmt(sec: number): string {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    const p = (n: number) => String(n).padStart(2, '0');
    return faDigits(h ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`);
  }

  mediaUrl(id: number): string {
    return this.api.examMediaUrl(id);
  }

  goTo(id: number): void {
    document.getElementById('qa-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // ---------- پاسخ‌ها ----------
  isAnswered(q: PublicQuestion): boolean {
    const v = this.answers()[q.id];
    switch (q.type) {
      case 'mcq':
      case 'true_false':
        return v !== null && v !== undefined;
      case 'fill_blank':
        return Array.isArray(v) && v.some((x: string) => (x ?? '').trim() !== '');
      case 'matching':
        return !!v && Object.values(v).some((x) => x !== null && x !== undefined);
      default:
        return typeof v === 'string' && v.trim() !== '';
    }
  }

  set(id: number, value: any): void {
    this.answers.update((a) => ({ ...a, [id]: value }));
    this.touch();
  }

  segments(q: PublicQuestion): string[] {
    return q.text.split(/_{3,}/);
  }

  blankValue(id: number, i: number): string {
    const v = this.answers()[id];
    return Array.isArray(v) ? (v[i] ?? '') : '';
  }

  setBlank(q: PublicQuestion, i: number, value: string): void {
    const n = q.blank_count ?? this.segments(q).length - 1;
    const cur = this.answers()[q.id];
    const arr: string[] = Array.from({ length: n }, (_, k) => (Array.isArray(cur) ? (cur[k] ?? '') : ''));
    arr[i] = value;
    this.set(q.id, arr);
  }

  matchValue(id: number, left: number): number | null {
    const v = this.answers()[id];
    return v && v[left] !== undefined ? v[left] : null;
  }

  setMatch(q: PublicQuestion, left: number, right: number | null): void {
    const cur = { ...(this.answers()[q.id] ?? {}) };
    if (right === null || right === undefined) delete cur[left];
    else cur[left] = right;
    this.set(q.id, cur);
  }

  // ---------- ذخیره ----------
  private touch(): void {
    this.dirty.set(true);
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.save(), 1500);
  }

  private save(): void {
    if (this.finished || this.saving || this.submitting()) return;
    this.saving = true;
    this.saveTimer = null;
    const snapshot = this.answers();
    const sent = this.events.splice(0);
    this.api.saveAnswers(this.attemptId, snapshot, sent).subscribe({
      next: () => {
        this.saving = false;
        this.offline.set(false);
        this.savedAt.set(new Date());
        // اگر هنگام ارسال پاسخ جدیدی داده شده، تایمر ذخیره بعدی از قبل تنظیم شده است
        if (this.answers() === snapshot) this.dirty.set(false);
      },
      error: (e) => {
        this.saving = false;
        this.events.unshift(...sent);
        if (e.status === 409) {
          this.finishAndLeave();
        } else {
          this.offline.set(true);
          if (!this.saveTimer) this.saveTimer = setTimeout(() => this.save(), 5000);
        }
      },
    });
  }

  submit(auto: boolean): void {
    if (this.finished) return;
    this.submitting.set(true);
    this.error.set('');
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    this.api.submit(this.attemptId, this.answers(), this.events.splice(0)).subscribe({
      next: () => this.finishAndLeave(),
      error: (e) => {
        this.submitting.set(false);
        this.error.set(extractError(e, 'ثبت نهایی انجام نشد. اتصال اینترنت را بررسی کنید و دوباره تلاش کنید.'));
        if (auto && (e.status === 0 || e.status >= 500)) {
          // پس از پایان زمان و قطع اتصال، هر ۵ ثانیه خودکار دوباره تلاش می‌شود
          setTimeout(() => this.submit(true), 5000);
        }
      },
    });
  }

  private finishAndLeave(): void {
    this.finished = true;
    this.stopTimers();
    this.detachTracking();
    this.toast.success('پاسخ‌های شما ثبت شد.');
    this.router.navigate(['/my-exams/result', this.attemptId], { replaceUrl: true });
  }

  private stopTimers(): void {
    if (this.tick) clearInterval(this.tick);
    if (this.periodic) clearInterval(this.periodic);
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.tick = this.periodic = this.saveTimer = null;
  }

  // ---------- ثبت رویدادهای فعالیت (فقط شمارش) ----------
  private onVisibility = () => {
    if (document.visibilityState === 'hidden') this.log('hidden');
  };
  private onBlur = () => {
    // اگر همزمان تب مخفی شد، همان رویداد hidden کافی است
    setTimeout(() => {
      if (document.visibilityState === 'visible' && !document.hasFocus()) this.log('blur');
    }, 300);
  };
  private onCopy = () => this.log('copy');
  private onPaste = () => this.log('paste');
  private onContext = () => this.log('contextmenu');

  private attachTracking(): void {
    document.addEventListener('visibilitychange', this.onVisibility);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('copy', this.onCopy);
    document.addEventListener('paste', this.onPaste);
    document.addEventListener('contextmenu', this.onContext);
  }

  private detachTracking(): void {
    document.removeEventListener('visibilitychange', this.onVisibility);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('copy', this.onCopy);
    document.removeEventListener('paste', this.onPaste);
    document.removeEventListener('contextmenu', this.onContext);
  }

  private log(type: string): void {
    if (this.finished || this.events.length >= 50) return;
    this.events.push({ type });
  }

  /** جلوگیری از بستن تصادفی صفحه حین آزمون */
  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(e: BeforeUnloadEvent): void {
    if (!this.finished && this.run()) e.preventDefault();
  }
}
