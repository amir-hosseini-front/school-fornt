import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliDateInputComponent } from '../../shared/jalali-date-input.component';
import { extractError } from './exams.models';
import { ExamsService } from './exams.service';

const pad = (n: number) => String(n).padStart(2, '0');
const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const isoTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

@Component({
  selector: 'app-exam-form',
  standalone: true,
  imports: [FormsModule, RouterLink, JalaliDateInputComponent],
  template: `
    <div class="mx-auto max-w-3xl">
      <a [routerLink]="editId ? ['/exams', editId] : ['/exams']" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← بازگشت</a>
      <h1 class="mb-4 mt-2 text-xl font-bold">{{ editId ? 'ویرایش آزمون' : 'آزمون جدید' }}</h1>

      @if (meta(); as m) {
        @if (locked()) {
          <p class="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200" role="status">این آزمون شرکت‌کننده دارد؛ فقط عنوان، توضیحات، پایان آزمون و نحوه نمایش نتیجه قابل تغییر است.</p>
        }
        <form class="space-y-5" (ngSubmit)="save()">
          <section class="card grid gap-4 p-5 sm:grid-cols-2">
            <div class="sm:col-span-2">
              <label class="label" for="ef-title">عنوان <span class="text-red-600">*</span></label>
              <input id="ef-title" type="text" class="input" [ngModel]="title()" (ngModelChange)="title.set($event)" [ngModelOptions]="{ standalone: true }" />
              @if (err('title'); as e) { <p class="field-error">{{ e }}</p> }
            </div>
            <div>
              <label class="label" for="ef-class">کلاس <span class="text-red-600">*</span></label>
              <select id="ef-class" class="input" [ngModel]="classroomId()" (ngModelChange)="onClassroom($event)" [ngModelOptions]="{ standalone: true }" [disabled]="!!editId">
                <option [ngValue]="null">انتخاب کنید</option>
                @for (c of classroomOptions(); track c.id) { <option [ngValue]="c.id">{{ c.label }}</option> }
              </select>
              @if (err('classroom_id'); as e) { <p class="field-error">{{ e }}</p> }
            </div>
            <div>
              <label class="label" for="ef-subject">درس <span class="text-red-600">*</span></label>
              <select id="ef-subject" class="input" [ngModel]="subjectId()" (ngModelChange)="subjectId.set($event)" [ngModelOptions]="{ standalone: true }" [disabled]="!!editId">
                <option [ngValue]="null">انتخاب کنید</option>
                @for (s of subjectOptions(); track s.id) { <option [ngValue]="s.id">{{ s.name }}</option> }
              </select>
              @if (err('subject_id'); as e) { <p class="field-error">{{ e }}</p> }
            </div>
            @if (m.is_manager && !editId) {
              <div class="sm:col-span-2">
                <label class="label" for="ef-staff">معلم</label>
                <select id="ef-staff" class="input" [ngModel]="staffId()" (ngModelChange)="staffId.set($event)" [ngModelOptions]="{ standalone: true }">
                  <option [ngValue]="null">خودم</option>
                  @for (s of allStaff(); track s.id) { <option [ngValue]="s.id">{{ s.full_name }}</option> }
                </select>
                @if (err('staff_id'); as e) { <p class="field-error">{{ e }}</p> }
              </div>
            }
            <div class="sm:col-span-2">
              <label class="label" for="ef-desc">توضیحات و راهنمای آزمون</label>
              <textarea id="ef-desc" rows="3" class="input" [ngModel]="description()" (ngModelChange)="description.set($event)" [ngModelOptions]="{ standalone: true }"></textarea>
            </div>
          </section>

          <section class="card space-y-4 p-5">
            <fieldset [disabled]="locked()">
              <legend class="label">نوع آزمون</legend>
              <div class="flex flex-wrap gap-4 text-sm">
                <label class="flex items-center gap-2"><input type="radio" class="accent-brand-600" name="mode" value="timed" [checked]="mode() === 'timed'" (change)="mode.set('timed')" /> زمان‌دار (با بازه برگزاری، مدت و تعداد دفعات)</label>
                <label class="flex items-center gap-2"><input type="radio" class="accent-brand-600" name="mode" value="practice" [checked]="mode() === 'practice'" (change)="mode.set('practice')" /> تمرینی (چندبار، نتیجه و پاسخ فوری)</label>
              </div>
            </fieldset>

            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <span class="label">تاریخ شروع @if (mode() === 'timed') { <span class="text-red-600">*</span> }</span>
                <app-jalali-date-input name="starts" [ngModel]="startsDate()" (ngModelChange)="startsDate.set($event)" [ngModelOptions]="{ standalone: true }" [disabled]="locked()" />
                @if (err('starts_date'); as e) { <p class="field-error">{{ e }}</p> }
              </div>
              <div>
                <label class="label" for="ef-st">ساعت شروع</label>
                <input id="ef-st" type="time" dir="ltr" class="input" [ngModel]="startsTime()" (ngModelChange)="startsTime.set($event)" [ngModelOptions]="{ standalone: true }" [disabled]="locked()" />
              </div>
              <div>
                <span class="label">تاریخ پایان بازه @if (mode() === 'timed') { <span class="text-red-600">*</span> }</span>
                <app-jalali-date-input name="ends" [ngModel]="endsDate()" (ngModelChange)="endsDate.set($event)" [ngModelOptions]="{ standalone: true }" />
                @if (err('ends_date'); as e) { <p class="field-error">{{ e }}</p> }
              </div>
              <div>
                <label class="label" for="ef-et">ساعت پایان بازه</label>
                <input id="ef-et" type="time" dir="ltr" class="input" [ngModel]="endsTime()" (ngModelChange)="endsTime.set($event)" [ngModelOptions]="{ standalone: true }" />
              </div>
              <div>
                <label class="label" for="ef-dur">مدت آزمون برای هر نفر (دقیقه)</label>
                <input id="ef-dur" type="number" min="1" max="600" class="input" [ngModel]="duration()" (ngModelChange)="duration.set($event)" [ngModelOptions]="{ standalone: true }" [disabled]="locked()" />
                <p class="mt-1 text-xs text-slate-500">خالی = تا پایان بازه برگزاری. اگر دانش‌آموز دیر شروع کند، زمان او از پایان بازه بیشتر نمی‌شود.</p>
                @if (err('duration_minutes'); as e) { <p class="field-error">{{ e }}</p> }
              </div>
              <div>
                <label class="label" for="ef-att">حداکثر دفعات شرکت</label>
                <input id="ef-att" type="number" min="1" max="20" class="input" [ngModel]="maxAttempts()" (ngModelChange)="maxAttempts.set($event)" [ngModelOptions]="{ standalone: true }" [disabled]="locked()" [placeholder]="mode() === 'practice' ? 'نامحدود' : '۱'" />
                <p class="mt-1 text-xs text-slate-500">{{ mode() === 'practice' ? 'خالی = نامحدود.' : 'خالی = یک بار. نمره نهایی، بهترین تلاش است.' }}</p>
              </div>
            </div>
          </section>

          <section class="card grid gap-4 p-5 sm:grid-cols-2">
            <div>
              <label class="label" for="ef-neg">نمره منفی (کسری از بارم برای پاسخ غلط)</label>
              <select id="ef-neg" class="input" [ngModel]="negative()" (ngModelChange)="negative.set($event)" [ngModelOptions]="{ standalone: true }" [disabled]="locked()">
                <option [ngValue]="0">ندارد</option>
                <option [ngValue]="0.25">یک‌چهارم بارم</option>
                <option [ngValue]="0.33">یک‌سوم بارم</option>
                <option [ngValue]="0.5">نصف بارم</option>
                <option [ngValue]="1">تمام بارم</option>
              </select>
              <p class="mt-1 text-xs text-slate-500">فقط برای چهارگزینه‌ای و درست/غلط؛ پاسخ نداده، نمره منفی ندارد. نمره کل هیچ‌گاه منفی نمی‌شود.</p>
            </div>
            @if (mode() === 'timed') {
              <div>
                <label class="label" for="ef-show">زمان اعلام نتیجه</label>
                <select id="ef-show" class="input" [ngModel]="showResult()" (ngModelChange)="showResult.set($event)" [ngModelOptions]="{ standalone: true }">
                  <option value="immediate">بلافاصله پس از ثبت (در صورت نداشتن سؤال تشریحی)</option>
                  <option value="after_review">پس از تأیید و انتشار توسط معلم</option>
                </select>
              </div>
            }
            <div class="space-y-2 text-sm sm:col-span-2">
              <label class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-brand-600" [ngModel]="shuffleQ()" (ngModelChange)="shuffleQ.set($event)" [ngModelOptions]="{ standalone: true }" [disabled]="locked()" /> ترتیب سؤال‌ها برای هر دانش‌آموز تصادفی باشد</label>
              <label class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-brand-600" [ngModel]="shuffleO()" (ngModelChange)="shuffleO.set($event)" [ngModelOptions]="{ standalone: true }" [disabled]="locked()" /> ترتیب گزینه‌های چهارگزینه‌ای تصادفی باشد</label>
              <label class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-brand-600" [ngModel]="showAnswers()" (ngModelChange)="showAnswers.set($event)" [ngModelOptions]="{ standalone: true }" /> پس از اعلام نتیجه، پاسخ صحیح و توضیح آموزشی نمایش داده شود</label>
              <label class="flex items-start gap-2"><input type="checkbox" class="mt-0.5 size-4 accent-brand-600" [ngModel]="track()" (ngModelChange)="track.set($event)" [ngModelOptions]="{ standalone: true }" [disabled]="locked()" />
                <span>ثبت رویدادهای خروج از صفحه و کپی/پیست در حین آزمون<span class="block text-xs text-slate-500">فقط تعداد رویدادها برای معلم ثبت می‌شود؛ دوربین، میکروفون و صفحه‌نمایش دانش‌آموز هرگز استفاده نمی‌شود و دانش‌آموز از این موضوع مطلع می‌شود.</span></span></label>
            </div>
          </section>

          @if (!editId) {
            <section class="card p-5">
              <fieldset>
                <legend class="label">برای چه کسانی؟</legend>
                <div class="flex flex-wrap gap-4 text-sm">
                  <label class="flex items-center gap-2"><input type="radio" class="accent-brand-600" name="target" value="class" [checked]="target() === 'class'" (change)="target.set('class')" /> کل کلاس</label>
                  <label class="flex items-center gap-2"><input type="radio" class="accent-brand-600" name="target" value="students" [checked]="target() === 'students'" (change)="target.set('students')" /> دانش‌آموزان منتخب</label>
                </div>
                @if (target() === 'students') {
                  <div class="mt-3 grid gap-1 sm:grid-cols-2">
                    @for (s of roster(); track s.id) {
                      <label class="flex items-center gap-2 text-sm"><input type="checkbox" class="size-4 accent-brand-600" [checked]="studentIds().includes(s.id)" (change)="toggleStudent(s.id)" /> {{ s.full_name }}</label>
                    } @empty {
                      <p class="text-sm text-slate-500">ابتدا کلاس را انتخاب کنید.</p>
                    }
                  </div>
                  @if (err('student_ids'); as e) { <p class="field-error">{{ e }}</p> }
                }
              </fieldset>
              <p class="mt-3 text-xs text-slate-500">بعد از ذخیره، سؤال‌ها را از بانک سؤال (دستی یا تصادفی) اضافه و آزمون را منتشر کنید.</p>
            </section>
          }

          @if (general()) { <p class="field-error" role="alert">{{ general() }}</p> }
          <div class="flex justify-end gap-2">
            <a [routerLink]="editId ? ['/exams', editId] : ['/exams']" class="btn btn-secondary">انصراف</a>
            <button type="submit" class="btn btn-primary" [disabled]="saving()">{{ saving() ? 'در حال ذخیره…' : 'ذخیره' }}</button>
          </div>
        </form>
      } @else {
        <p class="text-center text-slate-500">{{ general() || 'در حال بارگذاری…' }}</p>
      }
    </div>
  `,
})
export class ExamFormComponent implements OnInit {
  private api = inject(ExamsService);
  private lookups = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(ToastService);

  fa = faDigits;
  editId = Number(this.route.snapshot.paramMap.get('id')) || null;

  meta = signal<any>(null);
  allClassrooms = signal<any[]>([]);
  allSubjects = signal<any[]>([]);
  allStaff = signal<any[]>([]);
  roster = signal<{ id: number; full_name: string }[]>([]);
  locked = signal(false);

  title = signal('');
  description = signal('');
  classroomId = signal<number | null>(null);
  subjectId = signal<number | null>(null);
  staffId = signal<number | null>(null);
  mode = signal<'timed' | 'practice'>('timed');
  startsDate = signal<string | null>(null);
  startsTime = signal('08:00');
  endsDate = signal<string | null>(null);
  endsTime = signal('23:59');
  duration = signal<number | null>(30);
  maxAttempts = signal<number | null>(null);
  negative = signal(0);
  showResult = signal<'immediate' | 'after_review'>('immediate');
  shuffleQ = signal(true);
  shuffleO = signal(true);
  showAnswers = signal(false);
  track = signal(true);
  target = signal<'class' | 'students'>('class');
  studentIds = signal<number[]>([]);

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
        if (this.editId) this.loadExisting();
      },
      error: () => this.general.set('دریافت اطلاعات فرم انجام نشد.'),
    });
  }

  private loadExisting(): void {
    this.api.get(this.editId!).subscribe({
      next: (r) => {
        const e = r.exam;
        this.locked.set(r.locked);
        this.title.set(e.title);
        this.description.set(e.description ?? '');
        this.classroomId.set(e.classroom_id);
        this.subjectId.set(e.subject_id);
        this.mode.set(e.mode);
        if (e.starts_at) {
          const d = new Date(e.starts_at);
          this.startsDate.set(isoDate(d));
          this.startsTime.set(isoTime(d));
        }
        if (e.ends_at) {
          const d = new Date(e.ends_at);
          this.endsDate.set(isoDate(d));
          this.endsTime.set(isoTime(d));
        }
        this.duration.set(e.duration_minutes);
        this.maxAttempts.set(e.max_attempts);
        this.negative.set(Number(e.negative_ratio));
        this.showResult.set(e.show_result);
        this.shuffleQ.set(e.shuffle_questions);
        this.shuffleO.set(e.shuffle_options);
        this.showAnswers.set(e.show_answers);
        this.track.set(e.track_activity);
        this.target.set(e.target);
        this.studentIds.set(r.student_ids);
      },
      error: () => this.general.set('این آزمون پیدا نشد یا دسترسی ندارید.'),
    });
  }

  onClassroom(id: number | null): void {
    this.classroomId.set(id);
    const options = this.subjectOptions();
    this.subjectId.set(options.length === 1 ? options[0].id : null);
    this.studentIds.set([]);
    this.roster.set([]);
    if (id) this.api.roster(id).subscribe({ next: (r) => this.roster.set(r.data), error: () => {} });
  }

  toggleStudent(id: number): void {
    this.studentIds.update((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  err(key: string): string | null {
    return this.errors()[key]?.[0] ?? null;
  }

  save(): void {
    this.errors.set({});
    this.general.set('');

    const missing: Record<string, string[]> = {};
    if (!this.title().trim()) missing['title'] = ['عنوان را بنویسید.'];
    if (!this.editId && !this.classroomId()) missing['classroom_id'] = ['کلاس را انتخاب کنید.'];
    if (!this.editId && !this.subjectId()) missing['subject_id'] = ['درس را انتخاب کنید.'];
    if (this.mode() === 'timed' && !this.startsDate()) missing['starts_date'] = ['تاریخ شروع را انتخاب کنید.'];
    if (this.mode() === 'timed' && !this.endsDate()) missing['ends_date'] = ['تاریخ پایان بازه را انتخاب کنید.'];
    if (Object.keys(missing).length) {
      this.errors.set(missing);
      return;
    }

    const base: any = {
      title: this.title().trim(),
      description: this.description().trim() || null,
      mode: this.mode(),
      starts_date: this.startsDate(),
      starts_time: this.startsDate() ? this.startsTime() || '00:00' : null,
      ends_date: this.endsDate(),
      ends_time: this.endsDate() ? this.endsTime() || '23:59' : null,
      duration_minutes: this.duration() || null,
      max_attempts: this.maxAttempts() || null,
      negative_ratio: this.negative(),
      show_result: this.mode() === 'practice' ? 'immediate' : this.showResult(),
      show_answers: this.showAnswers(),
      shuffle_questions: this.shuffleQ(),
      shuffle_options: this.shuffleO(),
      track_activity: this.track(),
    };

    const body = this.editId
      ? base
      : {
          ...base,
          classroom_id: this.classroomId(),
          subject_id: this.subjectId(),
          staff_id: this.meta()?.is_manager ? this.staffId() : null,
          target: this.target(),
          student_ids: this.target() === 'students' ? this.studentIds() : [],
        };

    this.saving.set(true);
    const req = this.editId ? this.api.update(this.editId, body) : this.api.create(body);
    req.subscribe({
      next: (r) => {
        this.saving.set(false);
        this.toast.success('آزمون ذخیره شد.');
        this.router.navigate(['/exams', this.editId ?? r.id]);
      },
      error: (e) => {
        this.saving.set(false);
        if (e.status === 422 && e.error?.errors) this.errors.set(e.error.errors);
        else this.general.set(extractError(e, 'ذخیره انجام نشد.'));
      },
    });
  }
}
