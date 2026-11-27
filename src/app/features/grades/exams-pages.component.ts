import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon.component';
import { JalaliDateInputComponent } from '../../shared/jalali-date-input.component';
import { faDigits } from '../../shared/jalali';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { EXAM_STATUS_LABELS, Exam, KIND_LABELS, examStatusClass } from './grades.models';
import { GradesService } from './grades.service';

/** فهرست آزمون‌ها و ارزشیابی‌ها */
@Component({
  selector: 'app-exams-list',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent, JalaliPipe],
  template: `
    <div class="mx-auto max-w-5xl">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-xl font-bold">آزمون‌ها و نمرات</h1>
        @if (canRecord) { <a routerLink="/grades/exams/new" class="btn btn-primary"><app-icon name="plus" [size]="18" /> آزمون جدید</a> }
      </div>

      <div class="mb-4 flex flex-wrap gap-3">
        <select class="input w-auto" aria-label="وضعیت" [ngModel]="status()" (ngModelChange)="status.set($event); reload()">
          <option value="">همه وضعیت‌ها</option>
          @for (s of statuses; track s[0]) { <option [value]="s[0]">{{ s[1] }}</option> }
        </select>
        <select class="input w-auto" aria-label="ترم" [ngModel]="termId()" (ngModelChange)="termId.set($event); reload()">
          <option value="">همه ترم‌ها</option>
          @for (t of terms(); track t.id) { <option [value]="t.id">{{ t.academic_year?.title }} — {{ t.title }}</option> }
        </select>
      </div>

      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[44rem] text-sm">
            <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">آزمون</th>
                <th class="px-4 py-3 text-start font-medium">کلاس / درس</th>
                <th class="px-4 py-3 text-start font-medium">نوع / ترم</th>
                <th class="px-4 py-3 text-start font-medium">ضریب</th>
                <th class="px-4 py-3 text-start font-medium">نمره‌های ثبت‌شده</th>
                <th class="px-4 py-3 text-start font-medium">وضعیت</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (e of rows(); track e.id) {
                <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td class="px-4 py-3" data-label="آزمون">
                    <a [routerLink]="['/grades/exams', e.id]" class="font-medium hover:text-brand-700 dark:hover:text-brand-400">{{ e.title }}</a>
                    @if (e.exam_date) { <span class="block text-xs text-slate-500">{{ e.exam_date | jalali }}</span> }
                  </td>
                  <td class="px-4 py-3" data-label="کلاس / درس">{{ e.classroom?.name }} — {{ e.subject?.name }}@if (manager()) { <span class="block text-xs text-slate-500">{{ e.staff?.full_name }}</span> }</td>
                  <td class="px-4 py-3" data-label="نوع / ترم">{{ e.type?.name }}<span class="block text-xs text-slate-500">{{ e.term?.title }} · {{ kinds[e.period] }}</span></td>
                  <td class="px-4 py-3" data-label="ضریب">{{ fa(e.weight) }}</td>
                  <td class="px-4 py-3" data-label="نمره‌های ثبت‌شده">{{ fa(e.scored_count ?? 0) }}</td>
                  <td class="px-4 py-3" data-label="وضعیت"><span [class]="badge(e.status)">{{ statusLabels[e.status] }}</span></td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="px-4 py-12 text-center text-slate-500">@if (loading()) { در حال بارگذاری… } @else { آزمونی ثبت نشده است. }</td></tr>
              }
            </tbody>
          </table>
        </div>
        @if (lastPage() > 1) {
          <div class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-sm dark:border-slate-800">
            <span class="text-slate-500">صفحه {{ fa(page()) }} از {{ fa(lastPage()) }}</span>
            <div class="flex gap-2">
              <button type="button" class="btn btn-secondary" [disabled]="page() <= 1" (click)="go(page() - 1)">قبلی</button>
              <button type="button" class="btn btn-secondary" [disabled]="page() >= lastPage()" (click)="go(page() + 1)">بعدی</button>
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class ExamsListComponent implements OnInit {
  private api = inject(GradesService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  fa = faDigits;
  kinds = KIND_LABELS;
  statusLabels = EXAM_STATUS_LABELS;
  statuses = Object.entries(EXAM_STATUS_LABELS);
  badge = examStatusClass;

  rows = signal<Exam[]>([]);
  terms = signal<any[]>([]);
  loading = signal(false);
  page = signal(1);
  lastPage = signal(1);
  status = signal('');
  termId = signal('');

  get canRecord(): boolean {
    return this.auth.can('grades.record|grades.approve');
  }

  manager(): boolean {
    return this.auth.can('grades.approve');
  }

  ngOnInit(): void {
    this.api.meta().subscribe({ next: (m) => this.terms.set(m.terms), error: () => {} });
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.api.exams({ page: this.page(), status: this.status(), term_id: this.termId() }).subscribe({
      next: (r) => {
        this.rows.set(r.data);
        this.lastPage.set(r.last_page);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت فهرست انجام نشد.');
      },
    });
  }

  reload(): void {
    this.page.set(1);
    this.load();
  }

  go(p: number): void {
    this.page.set(p);
    this.load();
  }
}

/** ساخت یا ویرایش آزمون */
@Component({
  selector: 'app-exam-form',
  standalone: true,
  imports: [FormsModule, RouterLink, JalaliDateInputComponent],
  template: `
    <div class="mx-auto max-w-3xl">
      <a routerLink="/grades/exams" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← بازگشت</a>
      <h1 class="mb-4 mt-2 text-xl font-bold">{{ editId ? 'ویرایش آزمون' : 'آزمون جدید' }}</h1>

      @if (meta(); as m) {
        <form class="card grid gap-4 p-5 sm:grid-cols-2" (ngSubmit)="save()">
          <div class="sm:col-span-2">
            <label class="label" for="ef-title">عنوان <span class="text-red-600">*</span></label>
            <input id="ef-title" type="text" class="input" name="title" placeholder="مثلاً آزمون فصل ۲" [ngModel]="title()" (ngModelChange)="title.set($event)" />
            @if (err('title'); as e) { <p class="field-error">{{ e }}</p> }
          </div>

          <div>
            <label class="label" for="ef-class">کلاس <span class="text-red-600">*</span></label>
            <select id="ef-class" class="input" name="classroom" [ngModel]="classroomId()" (ngModelChange)="onClassroom($event)" [disabled]="!!editId">
              <option [ngValue]="null">انتخاب کنید</option>
              @for (c of classroomOptions(); track c.id) { <option [ngValue]="c.id">{{ c.label }}</option> }
            </select>
            @if (err('classroom_id'); as e) { <p class="field-error">{{ e }}</p> }
          </div>
          <div>
            <label class="label" for="ef-subject">درس <span class="text-red-600">*</span></label>
            <select id="ef-subject" class="input" name="subject" [ngModel]="subjectId()" (ngModelChange)="subjectId.set($event)">
              <option [ngValue]="null">انتخاب کنید</option>
              @for (s of subjectOptions(); track s.id) { <option [ngValue]="s.id">{{ s.name }}</option> }
            </select>
            @if (err('subject_id'); as e) { <p class="field-error">{{ e }}</p> }
          </div>

          <div>
            <label class="label" for="ef-term">ترم <span class="text-red-600">*</span></label>
            <select id="ef-term" class="input" name="term" [ngModel]="termId()" (ngModelChange)="termId.set($event)">
              <option [ngValue]="null">انتخاب کنید</option>
              @for (t of m.terms; track t.id) { <option [ngValue]="t.id">{{ t.academic_year?.title }} — {{ t.title }}</option> }
            </select>
            @if (err('term_id'); as e) { <p class="field-error">{{ e }}</p> }
          </div>
          <div>
            <label class="label" for="ef-type">نوع ارزشیابی <span class="text-red-600">*</span></label>
            <select id="ef-type" class="input" name="type" [ngModel]="typeId()" (ngModelChange)="onType($event)">
              <option [ngValue]="null">انتخاب کنید</option>
              @for (t of m.types; track t.id) { <option [ngValue]="t.id">{{ t.name }}</option> }
            </select>
            @if (!m.types.length) { <p class="mt-1 text-xs text-amber-700 dark:text-amber-400">انواع ارزشیابی تعریف نشده است؛ مدیر از «تنظیمات نمره‌دهی» تعریف کند.</p> }
            @if (err('assessment_type_id'); as e) { <p class="field-error">{{ e }}</p> }
          </div>

          <div>
            <label class="label" for="ef-weight">ضریب (وزن) آزمون</label>
            <input id="ef-weight" type="number" step="0.5" min="0.01" class="input" name="weight" [ngModel]="weight()" (ngModelChange)="weight.set($event)" />
            @if (err('weight'); as e) { <p class="field-error">{{ e }}</p> }
          </div>
          <div>
            <label class="label" for="ef-max">حداکثر نمره</label>
            <input id="ef-max" type="number" min="1" class="input" name="max" [ngModel]="maxScore()" (ngModelChange)="maxScore.set($event)" [disabled]="!!editId" />
            <p class="mt-1 text-xs text-slate-500">برای معیار توصیفی/کیفی، سقف معیار مقطع اعمال می‌شود.</p>
          </div>

          <div>
            <label class="label" for="ef-period">محاسبه در</label>
            <select id="ef-period" class="input" name="period" [ngModel]="period()" (ngModelChange)="period.set($event)">
              <option value="midterm">کارنامه میان‌ترم و پایان‌ترم</option>
              <option value="final">فقط کارنامه پایان‌ترم</option>
            </select>
          </div>
          <div>
            <span class="label">تاریخ آزمون</span>
            <app-jalali-date-input name="date" [ngModel]="date()" (ngModelChange)="date.set($event)" />
          </div>

          @if (m.is_manager) {
            <div class="sm:col-span-2">
              <label class="label" for="ef-staff">معلم</label>
              <select id="ef-staff" class="input" name="staff" [ngModel]="staffId()" (ngModelChange)="staffId.set($event)">
                <option [ngValue]="null">خودم</option>
                @for (s of allStaff(); track s.id) { <option [ngValue]="s.id">{{ s.full_name }}</option> }
              </select>
              @if (err('staff_id'); as e) { <p class="field-error">{{ e }}</p> }
            </div>
          }

          @if (general()) { <p class="field-error sm:col-span-2" role="alert">{{ general() }}</p> }
          <div class="flex justify-end gap-2 sm:col-span-2">
            <a routerLink="/grades/exams" class="btn btn-secondary">انصراف</a>
            <button type="submit" class="btn btn-primary" [disabled]="saving()">{{ saving() ? 'در حال ذخیره…' : 'ذخیره' }}</button>
          </div>
        </form>
      } @else {
        <p class="text-center text-slate-500">در حال بارگذاری…</p>
      }
    </div>
  `,
})
export class ExamFormComponent implements OnInit {
  private api = inject(GradesService);
  private lookups = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(ToastService);

  editId = Number(this.route.snapshot.paramMap.get('id')) || null;

  meta = signal<any>(null);
  allClassrooms = signal<any[]>([]);
  allSubjects = signal<any[]>([]);
  allStaff = signal<any[]>([]);

  title = signal('');
  classroomId = signal<number | null>(null);
  subjectId = signal<number | null>(null);
  termId = signal<number | null>(null);
  typeId = signal<number | null>(null);
  weight = signal<number | null>(1);
  maxScore = signal<number | null>(20);
  period = signal<'midterm' | 'final'>('midterm');
  date = signal<string | null>(null);
  staffId = signal<number | null>(null);

  saving = signal(false);
  errors = signal<Record<string, string[]>>({});
  general = signal('');

  classroomOptions = computed(() => {
    const m = this.meta();
    if (!m) return [];
    if (m.is_manager) return this.allClassrooms().map((c) => ({ id: c.id as number, label: `${c.name}${c.grade ? ' — ' + c.grade.name : ''}${c.academic_year ? ' (' + c.academic_year.title + ')' : ''}` }));
    const seen = new Map<number, string>();
    for (const a of m.assignments) if (a.classroom && !seen.has(a.classroom_id)) seen.set(a.classroom_id, a.classroom.name);
    return [...seen].map(([id, label]) => ({ id, label }));
  });

  subjectOptions = computed(() => {
    const m = this.meta();
    if (!m) return [];
    if (m.is_manager) return this.allSubjects().map((s) => ({ id: s.id as number, name: s.name as string }));
    return m.assignments.filter((a: any) => a.classroom_id === this.classroomId() && a.subject).map((a: any) => ({ id: a.subject_id as number, name: a.subject.name as string }));
  });

  ngOnInit(): void {
    this.api.meta().subscribe({
      next: (m) => {
        this.meta.set(m);
        if (m.is_manager) {
          this.lookups.all('structure/classrooms').subscribe({ next: (r) => this.allClassrooms.set(r.data), error: () => {} });
          this.lookups.all('structure/subjects').subscribe({ next: (r) => this.allSubjects.set(r.data), error: () => {} });
          this.lookups.all('staff').subscribe({ next: (r) => this.allStaff.set(r.data.filter((s: any) => s.status !== 'left')), error: () => {} });
        }
        if (this.editId) this.loadExam();
      },
      error: () => this.general.set('دریافت اطلاعات فرم انجام نشد.'),
    });
  }

  private loadExam(): void {
    this.api.exam(this.editId!).subscribe({
      next: (r) => {
        const e = r.exam;
        this.title.set(e.title);
        this.classroomId.set(e.classroom_id);
        this.subjectId.set(e.subject_id);
        this.termId.set(e.term_id);
        this.typeId.set(e.assessment_type_id);
        this.weight.set(e.weight);
        this.maxScore.set(e.max_score);
        this.period.set(e.period);
        this.date.set(e.exam_date);
      },
      error: () => this.general.set('این آزمون پیدا نشد یا دسترسی ندارید.'),
    });
  }

  onClassroom(id: number | null): void {
    this.classroomId.set(id);
    const options = this.subjectOptions();
    this.subjectId.set(options.length === 1 ? options[0].id : null);
  }

  /** با انتخاب نوع، ضریب و دوره پیش‌فرض آن نوع پر می‌شود */
  onType(id: number | null): void {
    this.typeId.set(id);
    const t = this.meta()?.types.find((x: any) => x.id === id);
    if (t && !this.editId) {
      this.weight.set(t.default_weight);
      this.period.set(t.period);
    }
  }

  err(key: string): string | null {
    return this.errors()[key]?.[0] ?? null;
  }

  save(): void {
    this.errors.set({});
    this.general.set('');

    const missing: Record<string, string[]> = {};
    if (!this.title().trim()) missing['title'] = ['عنوان را بنویسید.'];
    if (!this.classroomId()) missing['classroom_id'] = ['کلاس را انتخاب کنید.'];
    if (!this.subjectId()) missing['subject_id'] = ['درس را انتخاب کنید.'];
    if (!this.termId()) missing['term_id'] = ['ترم را انتخاب کنید.'];
    if (!this.typeId()) missing['assessment_type_id'] = ['نوع ارزشیابی را انتخاب کنید.'];
    if (Object.keys(missing).length) {
      this.errors.set(missing);
      return;
    }

    const body = {
      title: this.title().trim(),
      classroom_id: this.classroomId(),
      subject_id: this.subjectId(),
      term_id: this.termId(),
      assessment_type_id: this.typeId(),
      weight: this.weight(),
      max_score: this.maxScore(),
      period: this.period(),
      exam_date: this.date(),
      staff_id: this.meta()?.is_manager ? this.staffId() : null,
    };

    this.saving.set(true);
    const req = this.editId ? this.api.updateExam(this.editId, body) : this.api.createExam(body);
    req.subscribe({
      next: (e) => {
        this.saving.set(false);
        this.toast.success('آزمون ذخیره شد.');
        this.router.navigate(['/grades/exams', e.id]);
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        if (e.status === 422 && e.error?.errors) this.errors.set(e.error.errors);
        else this.general.set(e.error?.message ?? 'ذخیره انجام نشد.');
      },
    });
  }
}
