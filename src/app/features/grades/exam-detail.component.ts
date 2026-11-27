import { HttpErrorResponse } from '@angular/common/http';
import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon.component';
import { faDigits } from '../../shared/jalali';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { EXAM_STATUS_LABELS, Exam, KIND_LABELS, SCORE_STATUS_LABELS, Scheme, ScoreStatus, examStatusClass } from './grades.models';
import { GradesService } from './grades.service';

interface Row {
  id: number;
  name: string;
  code: string;
  status: ScoreStatus;
  score: string;
  level_id: number | null;
  makeup: string;
  note: string;
}

@Component({
  selector: 'app-exam-detail',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent, JalaliPipe],
  template: `
    <div class="mx-auto max-w-4xl pb-24">
      <a routerLink="/grades/exams" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← بازگشت به آزمون‌ها</a>

      @if (exam(); as e) {
        <header class="mt-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 class="text-xl font-bold">{{ e.title }}</h1>
            <p class="mt-1 text-sm text-slate-500">
              {{ e.classroom?.name }} — {{ e.subject?.name }} · {{ e.type?.name }} · {{ e.term?.title }} ({{ kinds[e.period] }})
              · ضریب {{ fa(e.weight) }} · از {{ fa(e.max_score) }}@if (e.exam_date) { · {{ e.exam_date | jalali }} }
            </p>
            <p class="text-xs text-slate-500">معیار: {{ scheme()?.name }} ({{ scheme()?.type === 'numeric' ? 'عددی' : scheme()?.type === 'descriptive' ? 'توصیفی' : 'کیفی' }}) · حد نصاب {{ fa(scheme()?.pass ?? 0) }}</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <span [class]="badge(e.status)">{{ statusLabels[e.status] }}</span>
            @if (canMeta()) { <a [routerLink]="['/grades/exams', e.id, 'edit']" class="btn btn-secondary">ویرایش مشخصات</a> }
            @if (canDelete()) { <button type="button" class="btn btn-danger" (click)="remove()">حذف</button> }
          </div>
        </header>

        @if (e.status === 'returned' && e.return_note) {
          <p class="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200" role="status">برگشت‌خورده از طرف مدیر: {{ e.return_note }}</p>
        }
        @if (e.status === 'submitted' && !manager()) {
          <p class="mt-4 rounded-lg bg-sky-50 px-3 py-2 text-sm text-sky-900 dark:bg-sky-950/40 dark:text-sky-200" role="status">این آزمون برای تأیید ارسال شده و تا بررسی مدیر قابل ویرایش نیست.</p>
        }
        @if (e.status === 'approved' && manager()) {
          <p class="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200" role="status">آزمون تأیید شده است. هر اصلاح نمره نیاز به «دلیل» دارد و در تاریخچه ثبت می‌شود.</p>
        }

        <ul class="card mt-5 divide-y divide-slate-100 dark:divide-slate-800">
          @for (r of rows(); track r.id) {
            <li class="space-y-2 p-3">
              <div class="flex flex-wrap items-center gap-2">
                <span class="min-w-0 flex-1 text-sm font-medium">{{ r.name }} <span class="text-xs font-normal text-slate-500">({{ r.code }})</span></span>
                @if (e.status === 'approved' && canObject()) { <button type="button" class="btn btn-ghost px-2 py-1 text-xs" (click)="objectFor.set(r)">ثبت اعتراض</button> }
              </div>

              <div class="grid gap-2 sm:grid-cols-[10rem_1fr_1fr]">
                <select class="input py-1.5" [attr.aria-label]="'وضعیت ' + r.name" [disabled]="!editable()" [ngModel]="r.status" (ngModelChange)="patch(r, { status: $event })" [name]="'st' + r.id">
                  @for (s of statusList; track s[0]) { <option [value]="s[0]">{{ s[1] }}</option> }
                </select>

                @if (r.status === 'scored') {
                  @if (scheme()?.type === 'numeric') {
                    <input type="number" inputmode="decimal" step="0.25" min="0" [max]="e.max_score" class="input py-1.5" placeholder="نمره از {{ e.max_score }}" [attr.aria-label]="'نمره ' + r.name" [disabled]="!editable()" [ngModel]="r.score" (ngModelChange)="patch(r, { score: $event })" [name]="'sc' + r.id" />
                  } @else {
                    <select class="input py-1.5" [attr.aria-label]="'سطح ' + r.name" [disabled]="!editable()" [ngModel]="r.level_id" (ngModelChange)="patch(r, { level_id: $event })" [name]="'lv' + r.id">
                      <option [ngValue]="null">سطح</option>
                      @for (l of scheme()?.levels ?? []; track l.id) { <option [ngValue]="l.id">{{ l.label }}</option> }
                    </select>
                  }
                } @else if (r.status === 'absent_excused') {
                  <select class="input py-1.5" [attr.aria-label]="'جبرانی ' + r.name" [disabled]="!editable()" [ngModel]="r.makeup" (ngModelChange)="patch(r, { makeup: $event })" [name]="'mk' + r.id">
                    <option value="pending">آزمون جبرانی در انتظار</option>
                    <option value="done">جبرانی برگزار شد</option>
                    <option value="none">بدون جبرانی</option>
                  </select>
                } @else {
                  <span class="self-center text-xs text-slate-500">{{ r.status === 'absent_unexcused' ? 'نمره صفر حساب می‌شود' : 'در محاسبه لحاظ نمی‌شود' }}</span>
                }

                <input type="text" class="input py-1.5" placeholder="توضیح" [attr.aria-label]="'توضیح ' + r.name" [disabled]="!editable()" [ngModel]="r.note" (ngModelChange)="patch(r, { note: $event })" [name]="'nt' + r.id" />
              </div>
            </li>
          } @empty {
            <li class="p-6 text-center text-sm text-slate-500">دانش‌آموز فعالی در این کلاس نیست.</li>
          }
        </ul>

        @if (error()) { <p class="field-error mt-3" role="alert">{{ error() }}</p> }

        @if (changes().length) {
          <section class="card mt-6 p-5" aria-labelledby="ch-h">
            <h2 id="ch-h" class="mb-3 font-bold">تاریخچه اصلاح نمره</h2>
            <ul class="divide-y divide-slate-100 text-sm dark:divide-slate-800">
              @for (c of changes(); track c.id) {
                <li class="py-2">
                  <strong>{{ c.student }}</strong>: {{ show(c.old_score, c.old_status) }} ← {{ show(c.new_score, c.new_status) }}
                  <span class="block text-xs text-slate-500">{{ c.reason }} — {{ c.by }} — {{ c.at | jalali }}</span>
                </li>
              }
            </ul>
          </section>
        }
      } @else if (loadError()) {
        <p class="card mt-4 p-6 text-center text-slate-500">{{ loadError() }}</p>
      } @else {
        <p class="mt-6 text-center text-slate-500">در حال بارگذاری…</p>
      }
    </div>

    @if (exam(); as e) {
      @if (editable() || (manager() && e.status === 'submitted')) {
        <div class="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/90 p-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90 lg:start-64 print:hidden" style="padding-bottom:max(0.75rem,env(safe-area-inset-bottom))">
          <div class="mx-auto flex max-w-4xl flex-wrap items-center justify-end gap-2">
            @if (e.status === 'approved') {
              <input type="text" class="input min-w-0 flex-1 py-1.5" placeholder="دلیل اصلاح نمره (الزامی)" aria-label="دلیل اصلاح" [ngModel]="reason()" (ngModelChange)="reason.set($event)" name="reason" />
            }
            @if (editable()) { <button type="button" class="btn btn-secondary" [disabled]="busy()" (click)="save()">ذخیره نمره‌ها</button> }
            @if (!manager() && (e.status === 'draft' || e.status === 'returned')) { <button type="button" class="btn btn-primary" [disabled]="busy()" (click)="submit()">ارسال برای تأیید</button> }
            @if (manager() && e.status !== 'approved') {
              <button type="button" class="btn btn-primary" [disabled]="busy()" (click)="approve()">تأیید نهایی</button>
              @if (e.status === 'submitted') { <button type="button" class="btn btn-danger" [disabled]="busy()" (click)="giveBack()">برگرداندن به معلم</button> }
            }
          </div>
        </div>
      }
    }

    @if (objectFor(); as o) {
      <div class="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 sm:items-center sm:p-4" (click)="objectFor.set(null)">
        <div class="card w-full max-w-md rounded-b-none p-5 shadow-xl sm:rounded-b-xl" role="dialog" aria-modal="true" aria-label="ثبت اعتراض" style="padding-bottom:max(1.25rem,env(safe-area-inset-bottom))" (click)="$event.stopPropagation()">
          <div class="mb-3 flex items-center justify-between"><h2 class="text-lg font-bold">اعتراض به نمره — {{ o.name }}</h2><button type="button" class="btn-icon btn-ghost" (click)="objectFor.set(null)" aria-label="بستن"><app-icon name="x" [size]="18" /></button></div>
          <textarea rows="4" class="input" placeholder="دلیل اعتراض" aria-label="دلیل اعتراض" [ngModel]="objReason()" (ngModelChange)="objReason.set($event)" name="objreason"></textarea>
          @if (objError()) { <p class="field-error" role="alert">{{ objError() }}</p> }
          <div class="mt-3 flex justify-end gap-2"><button type="button" class="btn btn-secondary" (click)="objectFor.set(null)">انصراف</button><button type="button" class="btn btn-primary" [disabled]="!objReason().trim()" (click)="sendObjection()">ثبت اعتراض</button></div>
        </div>
      </div>
    }
  `,
})
export class ExamDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api = inject(GradesService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  fa = faDigits;
  kinds = KIND_LABELS;
  statusLabels = EXAM_STATUS_LABELS;
  badge = examStatusClass;
  statusList = Object.entries(SCORE_STATUS_LABELS);

  exam = signal<Exam | null>(null);
  scheme = signal<Scheme | null>(null);
  rows = signal<Row[]>([]);
  changes = signal<any[]>([]);
  loadError = signal('');
  error = signal('');
  busy = signal(false);
  reason = signal('');
  objectFor = signal<Row | null>(null);
  objReason = signal('');
  objError = signal('');

  manager = computed(() => this.auth.can('grades.approve'));

  private get id(): number {
    return Number(this.route.snapshot.paramMap.get('id'));
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.objectFor.set(null);
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.exam(this.id).subscribe({
      next: (r) => {
        this.exam.set(r.exam);
        this.scheme.set(r.scheme);
        this.changes.set(r.changes);
        this.rows.set(
          r.rows.map((x: any): Row => ({
            id: x.student.id,
            name: x.student.full_name,
            code: x.student.student_code,
            status: x.score?.status ?? 'scored',
            score: x.score?.score === null || x.score?.score === undefined ? '' : String(x.score.score),
            level_id: x.score?.level_id ?? null,
            makeup: x.score?.makeup_status ?? 'none',
            note: x.score?.note ?? '',
          })),
        );
      },
      error: (e: HttpErrorResponse) => this.loadError.set(e.status === 403 ? 'دسترسی به این آزمون مجاز نیست.' : e.status === 404 ? 'این آزمون پیدا نشد.' : 'دریافت اطلاعات انجام نشد.'),
    });
  }

  /** ویرایش نمره: پیش‌نویس/برگشتی، یا مدیر (ارسال‌شده و تأییدشده با دلیل) */
  editable(): boolean {
    const s = this.exam()?.status;
    if (!s) return false;
    if (s === 'draft' || s === 'returned') return true;
    return this.manager() && (s === 'submitted' || s === 'approved');
  }

  canMeta(): boolean {
    const s = this.exam()?.status;
    return s === 'draft' || s === 'returned' || (this.manager() && s === 'submitted');
  }

  canDelete(): boolean {
    const s = this.exam()?.status;
    return s === 'draft' || s === 'returned';
  }

  canObject(): boolean {
    return this.auth.can('grades.record|grades.approve');
  }

  patch(row: Row, p: Partial<Row>): void {
    this.rows.update((list) => list.map((r) => (r.id === row.id ? { ...r, ...p } : r)));
  }

  show(score: number | null, status: string | null): string {
    if (status && status !== 'scored') return this.statusList.find((s) => s[0] === status)?.[1] ?? status;
    return score === null ? '—' : faDigits(score);
  }

  private payload(): unknown[] {
    return this.rows().map((r) => ({
      student_id: r.id,
      status: r.status,
      score: r.status === 'scored' && r.score !== '' ? Number(r.score) : null,
      level_id: r.status === 'scored' ? r.level_id : null,
      makeup_status: r.status === 'absent_excused' ? r.makeup : 'none',
      note: r.note.trim() || null,
    }));
  }

  private persist(then: () => void): void {
    this.error.set('');
    const isApproved = this.exam()?.status === 'approved';
    if (isApproved && !this.reason().trim()) {
      this.error.set('برای اصلاح نمره بعد از تأیید، دلیل را بنویسید.');
      return;
    }

    this.busy.set(true);
    this.api.saveScores(this.id, this.payload(), isApproved ? this.reason().trim() : null).subscribe({
      next: () => {
        this.busy.set(false);
        then();
      },
      error: (e: HttpErrorResponse) => {
        this.busy.set(false);
        const first = e.error?.errors ? (Object.values(e.error.errors)[0] as string[])[0] : null;
        this.error.set(first ?? e.error?.message ?? 'ذخیره انجام نشد.');
      },
    });
  }

  save(): void {
    this.persist(() => {
      this.toast.success('نمره‌ها ذخیره شد.');
      this.reason.set('');
      this.load();
    });
  }

  submit(): void {
    this.persist(() =>
      this.api.examAction(this.id, 'submit').subscribe({
        next: () => {
          this.toast.success('برای تأیید مدیر ارسال شد.');
          this.load();
        },
        error: (e: HttpErrorResponse) => this.error.set(e.error?.message ?? 'ارسال انجام نشد.'),
      }),
    );
  }

  approve(): void {
    if (!confirm('نمره‌ها تأیید نهایی شود؟ بعد از تأیید، اصلاح فقط با دلیل ممکن است.')) return;
    const doApprove = () =>
      this.api.examAction(this.id, 'approve').subscribe({
        next: () => {
          this.toast.success('آزمون تأیید شد.');
          this.load();
        },
        error: (e: HttpErrorResponse) => this.error.set(e.error?.message ?? 'تأیید انجام نشد.'),
      });
    this.editable() && this.exam()?.status !== 'approved' ? this.persist(doApprove) : doApprove();
  }

  giveBack(): void {
    const note = prompt('دلیل برگرداندن به معلم:');
    if (!note?.trim()) return;
    this.api.returnExam(this.id, note.trim()).subscribe({
      next: () => {
        this.toast.success('به معلم برگردانده شد.');
        this.load();
      },
      error: (e: HttpErrorResponse) => this.error.set(e.error?.message ?? 'عملیات انجام نشد.'),
    });
  }

  remove(): void {
    if (!confirm('این آزمون حذف شود؟')) return;
    this.api.deleteExam(this.id).subscribe({
      next: () => {
        this.toast.success('حذف شد.');
        this.router.navigateByUrl('/grades/exams');
      },
      error: (e: HttpErrorResponse) => this.toast.error(e.error?.message ?? 'حذف انجام نشد.'),
    });
  }

  sendObjection(): void {
    const row = this.objectFor();
    if (!row) return;
    this.objError.set('');
    this.api.createObjection({ exam_id: this.id, student_id: row.id, reason: this.objReason().trim() }).subscribe({
      next: () => {
        this.toast.success('اعتراض ثبت شد.');
        this.objectFor.set(null);
        this.objReason.set('');
      },
      error: (e: HttpErrorResponse) => this.objError.set((e.error?.errors && (Object.values(e.error.errors)[0] as string[])[0]) || e.error?.message || 'ثبت انجام نشد.'),
    });
  }
}
