import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { DIFF_LABELS, Difficulty, QTYPE_LABELS, QType, extractError } from './exams.models';
import { ExamsService } from './exams.service';
import { QuestionMediaComponent } from './question-media.component';

@Component({
  selector: 'app-question-form',
  standalone: true,
  imports: [FormsModule, RouterLink, QuestionMediaComponent],
  template: `
    <div class="mx-auto max-w-3xl">
      <a routerLink="/exams/bank" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← بانک سؤال</a>
      <h1 class="mb-4 mt-2 text-xl font-bold">{{ editId ? 'ویرایش سؤال' : 'سؤال جدید' }}</h1>

      @if (meta(); as m) {
        <form class="space-y-5" (ngSubmit)="save()">
          <section class="card grid gap-4 p-5 sm:grid-cols-2">
            <div>
              <label class="label" for="q-subject">درس <span class="text-red-600">*</span></label>
              <select id="q-subject" class="input" [ngModel]="subjectId()" (ngModelChange)="subjectId.set($event)" [ngModelOptions]="{ standalone: true }">
                <option [ngValue]="null">انتخاب کنید</option>
                @for (s of m.subjects; track s.id) { <option [ngValue]="s.id">{{ s.name }}</option> }
              </select>
              @if (err('subject_id'); as e) { <p class="field-error">{{ e }}</p> }
            </div>
            <div>
              <label class="label" for="q-grade">پایه</label>
              <select id="q-grade" class="input" [ngModel]="gradeId()" (ngModelChange)="gradeId.set($event)" [ngModelOptions]="{ standalone: true }">
                <option [ngValue]="null">بدون پایه مشخص</option>
                @for (g of m.grades; track g.id) { <option [ngValue]="g.id">{{ g.name }}</option> }
              </select>
            </div>
            <div>
              <label class="label" for="q-chapter">فصل</label>
              <input id="q-chapter" type="text" list="q-chapters" class="input" [ngModel]="chapter()" (ngModelChange)="chapter.set($event)" [ngModelOptions]="{ standalone: true }" />
              <datalist id="q-chapters">@for (c of m.chapters; track c) { <option [value]="c"></option> }</datalist>
            </div>
            <div>
              <label class="label" for="q-topic">مبحث</label>
              <input id="q-topic" type="text" list="q-topics" class="input" [ngModel]="topic()" (ngModelChange)="topic.set($event)" [ngModelOptions]="{ standalone: true }" />
              <datalist id="q-topics">@for (t of m.topics; track t) { <option [value]="t"></option> }</datalist>
            </div>
            <div>
              <label class="label" for="q-diff">دشواری (برچسب معلم)</label>
              <select id="q-diff" class="input" [ngModel]="difficulty()" (ngModelChange)="difficulty.set($event)" [ngModelOptions]="{ standalone: true }">
                @for (d of diffKeys; track d) { <option [value]="d">{{ diffLabels[d] }}</option> }
              </select>
            </div>
            <div>
              <label class="label" for="q-points">بارم پیش‌فرض</label>
              <input id="q-points" type="number" min="0.25" step="0.25" class="input" [ngModel]="points()" (ngModelChange)="points.set($event)" [ngModelOptions]="{ standalone: true }" />
            </div>
          </section>

          <section class="card space-y-4 p-5">
            <fieldset>
              <legend class="label">نوع سؤال</legend>
              <div class="flex flex-wrap gap-3 text-sm">
                @for (t of typeKeys; track t) {
                  <label class="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 dark:border-slate-700" [class.border-brand-500]="type() === t">
                    <input type="radio" class="accent-brand-600" name="qtype" [value]="t" [checked]="type() === t" (change)="type.set(t)" [disabled]="!!editId" /> {{ typeLabels[t] }}
                  </label>
                }
              </div>
              @if (editId) { <p class="mt-1 text-xs text-slate-500">نوع سؤال بعد از ثبت قابل تغییر نیست.</p> }
            </fieldset>

            <div>
              <label class="label" for="q-text">متن سؤال <span class="text-red-600">*</span></label>
              <textarea id="q-text" rows="3" class="input" [ngModel]="text()" (ngModelChange)="text.set($event)" [ngModelOptions]="{ standalone: true }"></textarea>
              @if (type() === 'fill_blank') {
                <p class="mt-1 text-xs text-slate-500">جای هر جای خالی را با سه زیرخط «___» مشخص کنید. تعداد جای‌خالی‌های فعلی: {{ fa(blankCount()) }}</p>
              }
              @if (err('text'); as e) { <p class="field-error">{{ e }}</p> }
            </div>

            @switch (type()) {
              @case ('mcq') {
                <div>
                  <span class="label">گزینه‌ها (گزینه صحیح را با دکمه رادیویی مشخص کنید)</span>
                  @for (o of options(); track $index; let i = $index) {
                    <div class="mb-1 flex items-center gap-2">
                      <input type="radio" class="accent-brand-600" name="mcq-correct" [checked]="correct() === i" (change)="correct.set(i)" [attr.aria-label]="'گزینه صحیح: گزینه ' + (i + 1)" />
                      <input type="text" class="input py-1.5" [placeholder]="'گزینه ' + fa(i + 1)" [ngModel]="o" (ngModelChange)="setOption(i, $event)" [ngModelOptions]="{ standalone: true }" />
                      @if (options().length > 2) { <button type="button" class="btn btn-ghost px-2 py-1" (click)="removeOption(i)" [attr.aria-label]="'حذف گزینه ' + (i + 1)">✕</button> }
                    </div>
                  }
                  @if (options().length < 6) { <button type="button" class="btn btn-ghost px-2 py-1 text-xs" (click)="addOption()">افزودن گزینه</button> }
                  @if (err('data.options') ?? err('data.correct'); as e) { <p class="field-error">{{ e }}</p> }
                </div>
              }
              @case ('true_false') {
                <fieldset>
                  <legend class="label">پاسخ صحیح</legend>
                  <div class="flex gap-4 text-sm">
                    <label class="flex items-center gap-2"><input type="radio" class="accent-brand-600" name="tf" [checked]="tfCorrect() === true" (change)="tfCorrect.set(true)" /> درست</label>
                    <label class="flex items-center gap-2"><input type="radio" class="accent-brand-600" name="tf" [checked]="tfCorrect() === false" (change)="tfCorrect.set(false)" /> غلط</label>
                  </div>
                </fieldset>
              }
              @case ('fill_blank') {
                <div>
                  <span class="label">پاسخ‌های قابل قبول برای هر جای خالی</span>
                  @for (b of blankInputs(); track $index; let i = $index) {
                    <div class="mb-1 flex items-center gap-2">
                      <span class="w-20 shrink-0 text-xs text-slate-500">جای خالی {{ fa(i + 1) }}</span>
                      <input type="text" class="input py-1.5" placeholder="چند پاسخ را با | از هم جدا کنید" [ngModel]="b" (ngModelChange)="setBlank(i, $event)" [ngModelOptions]="{ standalone: true }" />
                    </div>
                  } @empty {
                    <p class="text-sm text-slate-500">ابتدا در متن سؤال جای خالی (___) بگذارید.</p>
                  }
                  <p class="mt-1 text-xs text-slate-500">فاصله‌ها، نیم‌فاصله، ارقام فارسی/لاتین و «ی/ک» عربی هنگام تصحیح یکسان‌سازی می‌شوند.</p>
                  @if (err('data.blanks'); as e) { <p class="field-error">{{ e }}</p> }
                </div>
              }
              @case ('matching') {
                <div>
                  <span class="label">جفت‌های درست (ستون راست به‌صورت درهم‌ریخته به دانش‌آموز نمایش داده می‌شود)</span>
                  @for (p of pairs(); track $index; let i = $index) {
                    <div class="mb-1 flex items-center gap-2">
                      <input type="text" class="input py-1.5" [placeholder]="'مورد ' + fa(i + 1)" [ngModel]="p.left" (ngModelChange)="setPair(i, 'left', $event)" [ngModelOptions]="{ standalone: true }" />
                      <span aria-hidden="true">↔</span>
                      <input type="text" class="input py-1.5" [placeholder]="'مورد مرتبط ' + fa(i + 1)" [ngModel]="p.right" (ngModelChange)="setPair(i, 'right', $event)" [ngModelOptions]="{ standalone: true }" />
                      @if (pairs().length > 2) { <button type="button" class="btn btn-ghost px-2 py-1" (click)="removePair(i)" [attr.aria-label]="'حذف جفت ' + (i + 1)">✕</button> }
                    </div>
                  }
                  @if (pairs().length < 8) { <button type="button" class="btn btn-ghost px-2 py-1 text-xs" (click)="addPair()">افزودن جفت</button> }
                  @if (err('data.pairs'); as e) { <p class="field-error">{{ e }}</p> }
                </div>
              }
              @case ('essay') {
                <div>
                  <label class="label" for="q-guide">راهنمای تصحیح (فقط برای معلم)</label>
                  <textarea id="q-guide" rows="3" class="input" [ngModel]="guide()" (ngModelChange)="guide.set($event)" [ngModelOptions]="{ standalone: true }"></textarea>
                </div>
              }
            }

            <div>
              <label class="label" for="q-exp">توضیح آموزشی پاسخ</label>
              <textarea id="q-exp" rows="2" class="input" [ngModel]="explanation()" (ngModelChange)="explanation.set($event)" [ngModelOptions]="{ standalone: true }"></textarea>
              <p class="mt-1 text-xs text-slate-500">بعد از اعلام نتیجه (در صورت فعال‌بودن نمایش پاسخ‌ها) به دانش‌آموز نشان داده می‌شود.</p>
            </div>
          </section>

          <section class="card space-y-3 p-5" aria-labelledby="q-media-h">
            <h2 id="q-media-h" class="font-bold">تصویر، صوت یا ویدئو (اختیاری)</h2>
            @if (editId && hasMedia() && !removeMedia()) {
              <app-q-media [url]="mediaUrl()" [mime]="mediaMime()" />
              <button type="button" class="btn btn-danger" (click)="removeMedia.set(true)">حذف فایل فعلی</button>
            }
            <input type="file" class="block text-sm" accept="image/*,audio/*,video/mp4,video/webm" aria-label="فایل پیوست سؤال" (change)="pick($event)" />
            <p class="text-xs text-slate-500">حداکثر ۲۰ مگابایت؛ فرمت‌های تصویر، mp3/m4a/wav/ogg و mp4/webm.</p>
          </section>

          @if (general()) { <p class="field-error" role="alert">{{ general() }}</p> }
          <div class="flex justify-end gap-2">
            <a routerLink="/exams/bank" class="btn btn-secondary">انصراف</a>
            <button type="submit" class="btn btn-primary" [disabled]="saving()">{{ saving() ? 'در حال ذخیره…' : 'ذخیره سؤال' }}</button>
          </div>
        </form>
      } @else {
        <p class="text-center text-slate-500">{{ general() || 'در حال بارگذاری…' }}</p>
      }
    </div>
  `,
})
export class QuestionFormComponent implements OnInit {
  private api = inject(ExamsService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(ToastService);

  fa = faDigits;
  typeKeys = Object.keys(QTYPE_LABELS) as QType[];
  typeLabels = QTYPE_LABELS;
  diffKeys = Object.keys(DIFF_LABELS) as Difficulty[];
  diffLabels = DIFF_LABELS;
  editId = Number(this.route.snapshot.paramMap.get('id')) || null;

  meta = signal<any>(null);
  subjectId = signal<number | null>(null);
  gradeId = signal<number | null>(null);
  chapter = signal('');
  topic = signal('');
  difficulty = signal<Difficulty>('medium');
  points = signal<number | null>(1);
  type = signal<QType>('mcq');
  text = signal('');
  explanation = signal('');

  options = signal<string[]>(['', '', '', '']);
  correct = signal(0);
  tfCorrect = signal<boolean>(true);
  blanks = signal<string[]>([]);
  pairs = signal<{ left: string; right: string }[]>([
    { left: '', right: '' },
    { left: '', right: '' },
    { left: '', right: '' },
  ]);
  guide = signal('');

  hasMedia = signal(false);
  mediaMime = signal<string | null>(null);
  removeMedia = signal(false);
  pendingFile = signal<File | null>(null);

  saving = signal(false);
  errors = signal<Record<string, string[]>>({});
  general = signal('');

  blankCount = computed(() => (this.text().match(/_{3,}/g) ?? []).length);
  blankInputs = computed(() => Array.from({ length: this.blankCount() }, (_, i) => this.blanks()[i] ?? ''));

  mediaUrl = computed(() => this.api.bankMediaUrl(this.editId ?? 0));

  ngOnInit(): void {
    this.api.bankMeta().subscribe({
      next: (m) => {
        this.meta.set(m);
        if (this.editId) this.load();
        else if (m.subjects.length === 1) this.subjectId.set(m.subjects[0].id);
      },
      error: () => this.general.set('دریافت اطلاعات فرم انجام نشد.'),
    });
  }

  private load(): void {
    this.api.bankGet(this.editId!).subscribe({
      next: (q) => {
        this.subjectId.set(q.subject_id);
        this.gradeId.set(q.grade_id);
        this.chapter.set(q.chapter ?? '');
        this.topic.set(q.topic ?? '');
        this.difficulty.set(q.difficulty);
        this.points.set(q.default_points);
        this.type.set(q.type);
        this.text.set(q.text);
        this.explanation.set(q.explanation ?? '');
        this.hasMedia.set(q.has_media);
        this.mediaMime.set(q.media_mime);
        const d = q.data;
        if (q.type === 'mcq') {
          this.options.set([...(d.options ?? [])]);
          this.correct.set(Number(d.correct ?? 0));
        } else if (q.type === 'true_false') {
          this.tfCorrect.set(!!d.correct);
        } else if (q.type === 'fill_blank') {
          this.blanks.set((d.blanks ?? []).map((b) => b.join(' | ')));
        } else if (q.type === 'matching') {
          this.pairs.set((d.pairs ?? []).map((p) => ({ ...p })));
        } else {
          this.guide.set(d.guide ?? '');
        }
      },
      error: () => this.general.set('این سؤال پیدا نشد یا دسترسی ندارید.'),
    });
  }

  err(key: string): string | null {
    return this.errors()[key]?.[0] ?? null;
  }

  pick(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    this.pendingFile.set(input.files?.[0] ?? null);
  }

  // ---------- گزینه‌ها ----------
  setOption(i: number, v: string): void {
    this.options.update((o) => o.map((x, k) => (k === i ? v : x)));
  }
  addOption(): void {
    this.options.update((o) => [...o, '']);
  }
  removeOption(i: number): void {
    this.options.update((o) => o.filter((_, k) => k !== i));
    this.correct.update((c) => Math.min(c > i ? c - 1 : c, this.options().length - 1));
  }

  setBlank(i: number, v: string): void {
    this.blanks.update((b) => {
      const copy = [...b];
      while (copy.length <= i) copy.push('');
      copy[i] = v;
      return copy;
    });
  }

  setPair(i: number, side: 'left' | 'right', v: string): void {
    this.pairs.update((p) => p.map((x, k) => (k === i ? { ...x, [side]: v } : x)));
  }
  addPair(): void {
    this.pairs.update((p) => [...p, { left: '', right: '' }]);
  }
  removePair(i: number): void {
    this.pairs.update((p) => p.filter((_, k) => k !== i));
  }

  private buildData(): any {
    switch (this.type()) {
      case 'mcq':
        return { options: this.options(), correct: this.correct() };
      case 'true_false':
        return { correct: this.tfCorrect() };
      case 'fill_blank':
        return { blanks: this.blankInputs().map((b) => b.split(/[|،]/).map((x) => x.trim()).filter(Boolean)) };
      case 'matching':
        return { pairs: this.pairs() };
      default:
        return { guide: this.guide().trim() || null };
    }
  }

  save(): void {
    this.errors.set({});
    this.general.set('');

    const missing: Record<string, string[]> = {};
    if (!this.subjectId()) missing['subject_id'] = ['درس را انتخاب کنید.'];
    if (!this.text().trim()) missing['text'] = ['متن سؤال را بنویسید.'];
    if (Object.keys(missing).length) {
      this.errors.set(missing);
      return;
    }

    const body = {
      subject_id: this.subjectId(),
      grade_id: this.gradeId(),
      chapter: this.chapter().trim() || null,
      topic: this.topic().trim() || null,
      type: this.type(),
      text: this.text().trim(),
      data: this.buildData(),
      explanation: this.explanation().trim() || null,
      default_points: this.points() ?? 1,
      difficulty: this.difficulty(),
    };

    this.saving.set(true);
    const req = this.editId ? this.api.bankUpdate(this.editId, body) : this.api.bankCreate(body);
    req.subscribe({
      next: (q) => this.afterSave(q.id),
      error: (e) => {
        this.saving.set(false);
        if (e.status === 422 && e.error?.errors) this.errors.set(e.error.errors);
        else this.general.set(extractError(e, 'ذخیره انجام نشد.'));
      },
    });
  }

  /** پس از ذخیره سؤال: حذف/بارگذاری فایل پیوست و بازگشت به فهرست */
  private afterSave(id: number): void {
    const finish = () => {
      this.saving.set(false);
      this.toast.success('سؤال ذخیره شد.');
      this.router.navigate(['/exams/bank']);
    };
    const upload = () => {
      const file = this.pendingFile();
      if (!file) return finish();
      this.api.bankUploadMedia(id, file).subscribe({
        next: () => finish(),
        error: (e) => {
          this.saving.set(false);
          this.toast.error(extractError(e, 'سؤال ذخیره شد ولی بارگذاری فایل انجام نشد.'));
          this.router.navigate(['/exams/bank', id, 'edit']);
        },
      });
    };

    if (this.editId && this.removeMedia() && !this.pendingFile()) {
      this.api.bankDeleteMedia(id).subscribe({ next: () => finish(), error: () => finish() });
    } else {
      upload();
    }
  }
}
