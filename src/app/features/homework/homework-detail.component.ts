import { HttpErrorResponse } from '@angular/common/http';
import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon.component';
import { JalaliDateInputComponent } from '../../shared/jalali-date-input.component';
import { faDigits } from '../../shared/jalali';
import { JalaliTimePipe } from '../../shared/jalali.pipe';
import { HwFilesComponent } from './files-panel.component';
import { Homework, HwFile, HwState, STATE_LABELS, stateClass } from './homework.models';
import { HomeworkService } from './homework.service';

@Component({
  selector: 'app-homework-detail',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent, JalaliDateInputComponent, JalaliTimePipe, HwFilesComponent],
  template: `
    <div class="mx-auto max-w-4xl">
      <a routerLink="/homework" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← بازگشت به تکالیف</a>

      @if (hw(); as h) {
        <header class="mt-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 class="text-xl font-bold">{{ h.title }}</h1>
            <p class="mt-1 text-sm text-slate-500">
              {{ h.classroom?.name }} — {{ h.subject?.name }} · مهلت {{ h.due_at | jalaliTime }}
              @if (h.max_score) { · نمره کامل {{ fa(h.max_score) }} } · {{ h.target === 'class' ? 'کل کلاس' : 'دانش‌آموزان مشخص' }}
              @if (h.kind === 'quiz') { · چندگزینه‌ای } @if (h.remind_hours) { · یادآوری {{ fa(h.remind_hours) }} ساعت قبل }
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <a [routerLink]="['/homework', h.id, 'edit']" class="btn btn-secondary">ویرایش</a>
            <button type="button" class="btn btn-danger" (click)="remove()"><app-icon name="trash" [size]="18" /> حذف</button>
          </div>
        </header>

        @if (h.description) { <section class="card mt-4 p-5"><p class="whitespace-pre-line text-sm">{{ h.description }}</p></section> }

        <section class="card mt-4 p-5" aria-labelledby="hf-h">
          <h2 id="hf-h" class="mb-2 font-bold">پیوست‌های تکلیف</h2>
          <app-hw-files [files]="files()" [canDelete]="true" [uploader]="uploader" (changed)="load()" emptyText="پیوستی اضافه نشده است." />
        </section>

        @if (h.kind === 'quiz' && h.questions?.length) {
          <section class="card mt-4 p-5" aria-labelledby="qz-h">
            <h2 id="qz-h" class="mb-2 font-bold">سؤال‌ها و پاسخ صحیح</h2>
            <ol class="space-y-2 text-sm">
              @for (q of h.questions; track q.id) {
                <li>{{ q.text }} — <strong class="text-brand-700 dark:text-brand-400">{{ q.options[q.correct_index ?? 0] }}</strong></li>
              }
            </ol>
          </section>
        }

        <section class="mt-5" aria-labelledby="st-h">
          <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 id="st-h" class="font-bold">وضعیت دانش‌آموزان ({{ fa(delivered()) }} از {{ fa(rows().length) }} تحویل داده‌اند)</h2>
            @if (h.kind === 'regular') {
              <button type="button" class="btn btn-secondary" (click)="checkSimilarity()">بررسی شباهت پاسخ‌ها</button>
            }
          </div>

          @if (similarity(); as s) {
            <div class="card mb-3 p-4 text-sm" role="status">
              <p class="mb-2 text-xs text-slate-500">{{ fa(s.checked) }} پاسخ متنی بررسی شد. شباهت بالا فقط نشانه‌ای برای بررسی معلم است و اثبات تقلب نیست.</p>
              @for (p of s.pairs; track $index) {
                <p class="py-0.5"><strong>{{ p.a }}</strong> و <strong>{{ p.b }}</strong> — شباهت {{ fa(round(p.score * 100)) }}٪</p>
              } @empty {
                <p>موردی با شباهت بالا پیدا نشد.</p>
              }
            </div>
          }

          <ul class="card divide-y divide-slate-100 dark:divide-slate-800">
            @for (r of rows(); track r.student.id) {
              <li class="flex flex-wrap items-center justify-between gap-2 p-3">
                <div class="min-w-0">
                  <p class="text-sm font-medium">{{ r.student.full_name }} <span class="text-xs font-normal text-slate-500">({{ r.student.student_code }})</span></p>
                  <p class="text-xs text-slate-500">
                    @if (r.submission?.submitted_at) { ارسال: {{ r.submission.submitted_at | jalaliTime }} }
                    @if (r.submission?.is_late) { · با تأخیر } @if (r.submission?.files_count) { · {{ fa(r.submission.files_count) }} فایل }
                    @if (r.submission?.extension_until) { · تمدید تا {{ r.submission.extension_until | jalaliTime }} }
                  </p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                  @if (r.submission?.score !== null && r.submission?.score !== undefined) { <span class="text-xs font-bold">{{ fa(r.submission.score) }}@if (h.max_score) { / {{ fa(h.max_score) }} }</span> }
                  <span [class]="badge(r.state)">{{ labels[r.state] }}</span>
                  @if (r.submission && r.submission.status !== 'not_done') { <button type="button" class="btn btn-primary px-3 py-1 text-xs" (click)="openGrade(r)">{{ h.kind === 'quiz' ? 'مشاهده' : 'بررسی' }}</button> }
                  @if (r.state !== 'reviewed') { <button type="button" class="btn btn-ghost px-2 py-1 text-xs" (click)="openExtend(r)">تمدید مهلت</button> }
                </div>
              </li>
            } @empty {
              <li class="p-6 text-center text-sm text-slate-500">دانش‌آموزی برای این تکلیف تعریف نشده است.</li>
            }
          </ul>
        </section>
      } @else if (loadError()) {
        <p class="card mt-4 p-6 text-center text-slate-500">{{ loadError() }}</p>
      } @else {
        <p class="mt-6 text-center text-slate-500">در حال بارگذاری…</p>
      }
    </div>

    @if (grading(); as g) {
      <div class="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 sm:items-center sm:p-4" (click)="grading.set(null)">
        <div class="card max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-b-none p-5 shadow-xl sm:rounded-b-xl" role="dialog" aria-modal="true" [attr.aria-label]="'بررسی پاسخ ' + g.student.full_name" style="padding-bottom:max(1.25rem,env(safe-area-inset-bottom))" (click)="$event.stopPropagation()">
          <div class="mb-3 flex items-center justify-between"><h2 class="text-lg font-bold">{{ g.student.full_name }}</h2><button type="button" class="btn-icon btn-ghost" (click)="grading.set(null)" aria-label="بستن"><app-icon name="x" [size]="18" /></button></div>

          @if (g.submission.answer_text) { <p class="mb-3 whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-800/50">{{ g.submission.answer_text }}</p> }
          @if (hw()?.kind === 'quiz') { <p class="mb-3 text-sm">نمره خودکار: <strong>{{ fa(g.submission.score ?? 0) }}</strong> از {{ fa(hw()?.max_score ?? 0) }}</p> }
          <h3 class="mb-1 text-sm font-bold">فایل‌های ارسالی</h3>
          <app-hw-files [files]="subFiles()" emptyText="فایلی ارسال نشده است." />

          <div class="mt-4 space-y-3">
            <div class="grid gap-3 sm:grid-cols-2">
              <div>
                <label class="label" for="gr-score">نمره</label>
                <input id="gr-score" type="number" step="0.25" min="0" [max]="hw()?.max_score ?? 1000" class="input" [ngModel]="score()" (ngModelChange)="score.set($event)" name="score" />
              </div>
              <div>
                <label class="label" for="gr-status">وضعیت</label>
                <select id="gr-status" class="input" [ngModel]="status()" (ngModelChange)="status.set($event)" name="status"><option value="reviewed">بررسی‌شده</option><option value="needs_revision">نیازمند اصلاح</option></select>
              </div>
            </div>
            <div><label class="label" for="gr-fb">بازخورد</label><textarea id="gr-fb" rows="3" class="input" [ngModel]="feedback()" (ngModelChange)="feedback.set($event)" name="fb"></textarea></div>
            @if (dialogError()) { <p class="field-error" role="alert">{{ dialogError() }}</p> }
            <div class="flex justify-end gap-2"><button type="button" class="btn btn-secondary" (click)="grading.set(null)">بستن</button><button type="button" class="btn btn-primary" (click)="saveGrade()">ذخیره</button></div>
          </div>
        </div>
      </div>
    }

    @if (extending(); as x) {
      <div class="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 sm:items-center sm:p-4" (click)="extending.set(null)">
        <div class="card w-full max-w-md rounded-b-none p-5 shadow-xl sm:rounded-b-xl" role="dialog" aria-modal="true" aria-label="تمدید مهلت" style="padding-bottom:max(1.25rem,env(safe-area-inset-bottom))" (click)="$event.stopPropagation()">
          <h2 class="mb-3 text-lg font-bold">تمدید مهلت — {{ x.student.full_name }}</h2>
          <span class="label">تا تاریخ</span>
          <app-jalali-date-input name="until" [ngModel]="untilDate()" (ngModelChange)="untilDate.set($event)" />
          <label class="label mt-3" for="ex-time">ساعت</label>
          <input id="ex-time" type="time" dir="ltr" class="input" [ngModel]="untilTime()" (ngModelChange)="untilTime.set($event)" name="untiltime" />
          @if (dialogError()) { <p class="field-error" role="alert">{{ dialogError() }}</p> }
          <div class="mt-4 flex justify-end gap-2"><button type="button" class="btn btn-secondary" (click)="extending.set(null)">انصراف</button><button type="button" class="btn btn-primary" [disabled]="!untilDate()" (click)="saveExtension()">ثبت تمدید</button></div>
        </div>
      </div>
    }
  `,
})
export class HomeworkDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api = inject(HomeworkService);
  private toast = inject(ToastService);
  private auth = inject(AuthService);

  fa = faDigits;
  labels = STATE_LABELS;
  badge = stateClass;

  hw = signal<Homework | null>(null);
  files = signal<HwFile[]>([]);
  rows = signal<any[]>([]);
  loadError = signal('');
  similarity = signal<{ checked: number; pairs: { a: string; b: string; score: number }[] } | null>(null);

  grading = signal<any | null>(null);
  subFiles = signal<HwFile[]>([]);
  score = signal<number | null>(null);
  status = signal<'reviewed' | 'needs_revision'>('reviewed');
  feedback = signal('');

  extending = signal<any | null>(null);
  untilDate = signal<string | null>(null);
  untilTime = signal('23:59');
  dialogError = signal('');

  delivered = computed(() => this.rows().filter((r) => ['submitted', 'reviewed', 'needs_revision'].includes(r.state as HwState)).length);

  private get id(): number {
    return Number(this.route.snapshot.paramMap.get('id'));
  }

  uploader = (file: File) => this.api.uploadHomeworkFile(this.id, file);

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.grading.set(null);
    this.extending.set(null);
  }

  ngOnInit(): void {
    this.load();
  }

  round(n: number): number {
    return Math.round(n);
  }

  load(): void {
    this.api.get(this.id).subscribe({
      next: (r) => {
        this.hw.set(r.homework);
        this.files.set(r.files);
        this.rows.set(r.rows);
      },
      error: (e: HttpErrorResponse) => this.loadError.set(e.status === 403 ? 'دسترسی به این تکلیف مجاز نیست.' : e.status === 404 ? 'این تکلیف پیدا نشد.' : 'دریافت اطلاعات انجام نشد.'),
    });
  }

  remove(): void {
    if (!confirm('این تکلیف با همه پاسخ‌ها و فایل‌هایش حذف شود؟')) return;
    this.api.remove(this.id).subscribe({
      next: () => {
        this.toast.success('حذف شد.');
        this.router.navigateByUrl('/homework');
      },
      error: (e: HttpErrorResponse) => this.toast.error(e.error?.message ?? 'حذف انجام نشد.'),
    });
  }

  checkSimilarity(): void {
    this.api.similarity(this.id, 0.8).subscribe({ next: (r) => this.similarity.set(r), error: () => this.toast.error('بررسی انجام نشد.') });
  }

  // ---------- تصحیح ----------
  openGrade(row: any): void {
    this.dialogError.set('');
    this.grading.set(row);
    this.score.set(row.submission.score);
    this.status.set(row.submission.status === 'needs_revision' ? 'needs_revision' : 'reviewed');
    this.feedback.set(row.submission.feedback ?? '');
    this.subFiles.set([]);
    this.api.submissionFiles(row.submission.id).subscribe({ next: (r) => this.subFiles.set(r.data), error: () => {} });
  }

  saveGrade(): void {
    const g = this.grading();
    if (!g) return;
    this.dialogError.set('');
    this.api.grade(g.submission.id, { status: this.status(), score: this.score(), feedback: this.feedback().trim() || null }).subscribe({
      next: () => {
        this.toast.success('ذخیره شد.');
        this.grading.set(null);
        this.load();
      },
      error: (e: HttpErrorResponse) => this.dialogError.set((e.error?.errors && (Object.values(e.error.errors)[0] as string[])[0]) || e.error?.message || 'ذخیره انجام نشد.'),
    });
  }

  // ---------- تمدید ----------
  openExtend(row: any): void {
    this.dialogError.set('');
    this.untilDate.set(null);
    this.untilTime.set('23:59');
    this.extending.set(row);
  }

  saveExtension(): void {
    const x = this.extending();
    if (!x) return;
    this.dialogError.set('');
    this.api.extend(this.id, { student_id: x.student.id, until_date: this.untilDate(), until_time: this.untilTime() }).subscribe({
      next: () => {
        this.toast.success('مهلت تمدید شد.');
        this.extending.set(null);
        this.load();
      },
      error: (e: HttpErrorResponse) => this.dialogError.set((e.error?.errors && (Object.values(e.error.errors)[0] as string[])[0]) || e.error?.message || 'تمدید انجام نشد.'),
    });
  }
}
