import { Component, OnInit, input, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { BankQuestion, DIFF_LABELS, ExamQuestionFull, QTYPE_LABELS, QType, correctText, extractError } from './exams.models';
import { ExamsService } from './exams.service';
import { QuestionMediaComponent } from './question-media.component';

/** تب «سؤال‌ها» در صفحه آزمون: افزودن از بانک (دستی یا تصادفی)، بارم، ترتیب و حذف */
@Component({
  selector: 'app-exam-questions-tab',
  standalone: true,
  imports: [FormsModule, QuestionMediaComponent],
  template: `
    @if (locked()) {
      <p class="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200" role="status">این آزمون شرکت‌کننده دارد و سؤال‌هایش دیگر قابل تغییر نیست. برای تغییر، از آزمون «کپی» بگیرید.</p>
    }

    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <p class="text-sm text-slate-600 dark:text-slate-400">{{ fa(questions().length) }} سؤال — مجموع بارم: {{ fa(totalPoints()) }}</p>
      @if (!locked()) {
        <div class="flex gap-2">
          <button type="button" class="btn btn-secondary" (click)="panel.set(panel() === 'bank' ? null : 'bank'); loadBank()">افزودن از بانک سؤال</button>
          <button type="button" class="btn btn-secondary" (click)="panel.set(panel() === 'random' ? null : 'random')">افزودن تصادفی</button>
        </div>
      }
    </div>

    @if (panel() === 'bank') {
      <section class="card mb-4 space-y-3 p-4" aria-label="انتخاب از بانک سؤال">
        <div class="grid gap-2 sm:grid-cols-4">
          <input type="search" class="input sm:col-span-2" placeholder="جستجوی متن سؤال" aria-label="جستجو" [ngModel]="bq()" (ngModelChange)="bq.set($event)" (keyup.enter)="loadBank()" />
          <select class="input" aria-label="نوع" [ngModel]="bType()" (ngModelChange)="bType.set($event); loadBank()">
            <option value="">همه انواع</option>
            @for (t of typeKeys; track t) { <option [value]="t">{{ typeLabels[t] }}</option> }
          </select>
          <select class="input" aria-label="دشواری" [ngModel]="bDiff()" (ngModelChange)="bDiff.set($event); loadBank()">
            <option value="">همه سطوح</option>
            @for (d of diffKeys; track d) { <option [value]="d">{{ diffLabels[d] }}</option> }
          </select>
          <input type="text" class="input" placeholder="فصل" aria-label="فصل" [ngModel]="bChapter()" (ngModelChange)="bChapter.set($event)" (keyup.enter)="loadBank()" />
          <input type="text" class="input" placeholder="مبحث" aria-label="مبحث" [ngModel]="bTopic()" (ngModelChange)="bTopic.set($event)" (keyup.enter)="loadBank()" />
          <button type="button" class="btn btn-secondary" (click)="loadBank()">جستجو</button>
        </div>
        <div class="max-h-80 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
          @for (b of bank(); track b.id) {
            <label class="flex items-start gap-3 px-3 py-2 text-sm" [class.opacity-50]="used().has(b.id)">
              <input type="checkbox" class="mt-1 size-4 accent-brand-600" [disabled]="used().has(b.id)" [checked]="picked().includes(b.id)" (change)="togglePick(b.id)" />
              <span class="flex-1">
                <span class="line-clamp-2">{{ b.text }}</span>
                <span class="text-xs text-slate-500">{{ typeLabels[b.type] }} · {{ diffLabels[b.difficulty] }}@if (b.chapter) { · {{ b.chapter }} }@if (used().has(b.id)) { · قبلاً اضافه شده }</span>
              </span>
              <span class="text-xs text-slate-500">{{ fa(b.default_points) }} نمره</span>
            </label>
          } @empty {
            <p class="px-3 py-6 text-center text-sm text-slate-500">@if (bankLoading()) { در حال بارگذاری… } @else { سؤالی برای این درس پیدا نشد. }</p>
          }
        </div>
        <div class="flex items-center justify-between gap-2">
          <span class="text-sm text-slate-500">{{ fa(picked().length) }} سؤال انتخاب شده</span>
          <button type="button" class="btn btn-primary" [disabled]="!picked().length || busy()" (click)="addPicked()">افزودن به آزمون</button>
        </div>
      </section>
    }

    @if (panel() === 'random') {
      <section class="card mb-4 grid gap-3 p-4 sm:grid-cols-3" aria-label="ساخت تصادفی">
        <div>
          <label class="label" for="rn-count">تعداد سؤال</label>
          <input id="rn-count" type="number" min="1" max="100" class="input" [ngModel]="rCount()" (ngModelChange)="rCount.set($event)" />
        </div>
        <div>
          <label class="label" for="rn-points">بارم هر سؤال (اختیاری)</label>
          <input id="rn-points" type="number" min="0.25" step="0.25" class="input" placeholder="بارم پیش‌فرض خود سؤال" [ngModel]="rPoints()" (ngModelChange)="rPoints.set($event)" />
        </div>
        <div>
          <label class="label" for="rn-diff">دشواری</label>
          <select id="rn-diff" class="input" [ngModel]="rDiff()" (ngModelChange)="rDiff.set($event)">
            <option value="">همه سطوح</option>
            @for (d of diffKeys; track d) { <option [value]="d">{{ diffLabels[d] }}</option> }
          </select>
        </div>
        <div>
          <label class="label" for="rn-ch">فصل</label>
          <input id="rn-ch" type="text" class="input" [ngModel]="rChapter()" (ngModelChange)="rChapter.set($event)" />
        </div>
        <div>
          <label class="label" for="rn-tp">مبحث</label>
          <input id="rn-tp" type="text" class="input" [ngModel]="rTopic()" (ngModelChange)="rTopic.set($event)" />
        </div>
        <fieldset class="sm:col-span-3">
          <legend class="label">انواع سؤال (هیچ‌کدام = همه)</legend>
          <div class="flex flex-wrap gap-3 text-sm">
            @for (t of typeKeys; track t) {
              <label class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-brand-600" [checked]="rTypes().includes(t)" (change)="toggleType(t)" /> {{ typeLabels[t] }}</label>
            }
          </div>
        </fieldset>
        <div class="sm:col-span-3">
          <button type="button" class="btn btn-primary" [disabled]="busy()" (click)="addRandom()">انتخاب تصادفی و افزودن</button>
          <span class="ms-3 text-xs text-slate-500">سؤال‌هایی که قبلاً در آزمون هستند دوباره انتخاب نمی‌شوند.</span>
        </div>
      </section>
    }

    <ol class="space-y-3">
      @for (q of questions(); track q.id; let i = $index) {
        <li class="card p-4">
          <div class="flex flex-wrap items-start gap-3">
            <span class="mt-1 text-sm font-bold text-slate-500">{{ fa(i + 1) }}.</span>
            <div class="min-w-0 flex-1">
              <p class="whitespace-pre-line">{{ q.text }}</p>
              <p class="mt-1 text-xs text-slate-500"><span class="badge">{{ typeLabels[q.type] }}</span></p>
              @if (q.has_media) { <div class="mt-2"><app-q-media [url]="mediaUrl(q.id)" [mime]="q.media_mime" /></div> }
              @if (q.type !== 'essay') {
                <p class="mt-2 whitespace-pre-line text-sm text-emerald-700 dark:text-emerald-400">پاسخ صحیح: {{ correct(q) }}</p>
              }
            </div>
            <div class="flex items-center gap-1">
              <label class="text-xs text-slate-500" [attr.for]="'pt' + q.id">بارم</label>
              <input [id]="'pt' + q.id" type="number" min="0.25" step="0.25" class="input w-20 py-1" [ngModel]="q.points" [disabled]="locked()" (change)="setPoints(q, $any($event.target).value)" [ngModelOptions]="{ standalone: true }" />
              @if (!locked()) {
                <button type="button" class="btn btn-ghost px-2 py-1" [disabled]="i === 0" (click)="move(i, -1)" [attr.aria-label]="'انتقال سؤال ' + (i + 1) + ' به بالا'">↑</button>
                <button type="button" class="btn btn-ghost px-2 py-1" [disabled]="i === questions().length - 1" (click)="move(i, 1)" [attr.aria-label]="'انتقال سؤال ' + (i + 1) + ' به پایین'">↓</button>
                <button type="button" class="btn btn-ghost px-2 py-1 text-red-600" (click)="remove(q)" [attr.aria-label]="'حذف سؤال ' + (i + 1)">✕</button>
              }
            </div>
          </div>
        </li>
      } @empty {
        <li class="card px-4 py-10 text-center text-slate-500">هنوز سؤالی به این آزمون اضافه نشده است.</li>
      }
    </ol>
  `,
})
export class ExamQuestionsTabComponent implements OnInit {
  private api = inject(ExamsService);
  private toast = inject(ToastService);

  examId = input.required<number>();
  subjectId = input.required<number>();
  questions = input.required<ExamQuestionFull[]>();
  locked = input.required<boolean>();
  totalPoints = input.required<number>();
  changed = output<void>();

  fa = faDigits;
  typeKeys = Object.keys(QTYPE_LABELS) as QType[];
  typeLabels = QTYPE_LABELS;
  diffKeys = Object.keys(DIFF_LABELS) as (keyof typeof DIFF_LABELS)[];
  diffLabels = DIFF_LABELS;

  panel = signal<'bank' | 'random' | null>(null);
  busy = signal(false);

  bank = signal<BankQuestion[]>([]);
  bankLoading = signal(false);
  picked = signal<number[]>([]);
  bq = signal('');
  bType = signal('');
  bDiff = signal('');
  bChapter = signal('');
  bTopic = signal('');

  rCount = signal<number>(5);
  rPoints = signal<number | null>(null);
  rDiff = signal('');
  rChapter = signal('');
  rTopic = signal('');
  rTypes = signal<QType[]>([]);

  ngOnInit(): void {}

  used = () => new Set(this.questions().map((q) => q.question_id).filter((x): x is number => !!x));

  mediaUrl(id: number): string {
    return this.api.examMediaUrl(id);
  }

  correct(q: ExamQuestionFull): string {
    return correctText(q);
  }

  loadBank(): void {
    if (this.panel() !== 'bank') return;
    this.bankLoading.set(true);
    this.api
      .bankList({ subject_id: this.subjectId(), per_page: 50, q: this.bq().trim(), type: this.bType(), difficulty: this.bDiff(), chapter: this.bChapter().trim(), topic: this.bTopic().trim() })
      .subscribe({
        next: (r) => {
          this.bank.set(r.data);
          this.bankLoading.set(false);
        },
        error: () => {
          this.bankLoading.set(false);
          this.toast.error('دریافت بانک سؤال انجام نشد.');
        },
      });
  }

  togglePick(id: number): void {
    this.picked.update((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  }

  toggleType(t: QType): void {
    this.rTypes.update((r) => (r.includes(t) ? r.filter((x) => x !== t) : [...r, t]));
  }

  addPicked(): void {
    this.busy.set(true);
    this.api.addQuestions(this.examId(), this.picked()).subscribe({
      next: (r) => {
        this.busy.set(false);
        this.picked.set([]);
        this.toast.success(`${faDigits(r.added)} سؤال اضافه شد.`);
        this.changed.emit();
      },
      error: (e) => {
        this.busy.set(false);
        this.toast.error(extractError(e, 'افزودن سؤال انجام نشد.'));
      },
    });
  }

  addRandom(): void {
    this.busy.set(true);
    this.api
      .randomQuestions(this.examId(), {
        count: this.rCount() || 1,
        points: this.rPoints() || null,
        difficulty: this.rDiff() || null,
        chapter: this.rChapter().trim() || null,
        topic: this.rTopic().trim() || null,
        types: this.rTypes().length ? this.rTypes() : null,
      })
      .subscribe({
        next: (r) => {
          this.busy.set(false);
          if (r.added < r.requested) this.toast.error(`فقط ${faDigits(r.added)} سؤال از ${faDigits(r.requested)} سؤال درخواستی در بانک پیدا شد.`);
          else this.toast.success(`${faDigits(r.added)} سؤال اضافه شد.`);
          this.changed.emit();
        },
        error: (e) => {
          this.busy.set(false);
          this.toast.error(extractError(e, 'افزودن تصادفی انجام نشد.'));
        },
      });
  }

  setPoints(q: ExamQuestionFull, raw: string): void {
    const points = Number(raw);
    if (!points || points < 0.25 || points === q.points) return;
    this.api.updateQuestions(this.examId(), [{ id: q.id, points }]).subscribe({
      next: () => this.changed.emit(),
      error: (e) => this.toast.error(extractError(e, 'تغییر بارم انجام نشد.')),
    });
  }

  move(i: number, dir: -1 | 1): void {
    const list = [...this.questions()];
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    this.api.updateQuestions(this.examId(), list.map((q, idx) => ({ id: q.id, sort_order: idx }))).subscribe({
      next: () => this.changed.emit(),
      error: (e) => this.toast.error(extractError(e, 'تغییر ترتیب انجام نشد.')),
    });
  }

  remove(q: ExamQuestionFull): void {
    if (!confirm('این سؤال از آزمون حذف شود؟')) return;
    this.api.removeQuestion(this.examId(), q.id).subscribe({
      next: () => this.changed.emit(),
      error: (e) => this.toast.error(extractError(e, 'حذف انجام نشد.')),
    });
  }
}
