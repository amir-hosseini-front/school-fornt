import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { ToastService } from '../../core/toast.service';
import { JalaliDateInputComponent } from '../../shared/jalali-date-input.component';
import { faDigits } from '../../shared/jalali';
import {
  ATTENDANCE_LABELS, ATTENDANCE_STATUSES, AttendanceStatus, ClassSession, MyContext, Roster,
} from './classbook.models';
import { ClassbookService } from './classbook.service';
import { OfflineService } from './offline.service';

interface Row {
  status: AttendanceStatus;
  participation: number | null;
  note: string;
}

function todayIso(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function newUuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

@Component({
  selector: 'app-session-form',
  standalone: true,
  imports: [FormsModule, RouterLink, JalaliDateInputComponent],
  template: `
    <div class="mx-auto max-w-4xl">
      <a routerLink="/classbook" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← بازگشت</a>
      <h1 class="mb-4 mt-2 text-xl font-bold">{{ editId ? 'ویرایش جلسه' : 'ثبت جلسه جدید' }}</h1>

      @if (!offline.online()) {
        <p class="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200" role="status">
          اینترنت قطع است. جلسه جدید در دستگاه ذخیره می‌شود و با برگشت اینترنت خودکار ارسال می‌شود.
        </p>
      }

      @if (ctx(); as c) {
        @if (!c.is_manager && !c.staff) {
          <p class="card p-6 text-center text-sm text-slate-600 dark:text-slate-400">
            حساب شما به پرونده کارمندی متصل نیست. از مدیر بخواهید در «پرونده شما ← حساب کاربری» حساب را بسازد.
          </p>
        } @else {
          <form class="space-y-5" (ngSubmit)="save()">
            <section class="card grid gap-4 p-5 sm:grid-cols-2">
              <div>
                <label class="label" for="sf-class">کلاس <span class="text-red-600">*</span></label>
                <select id="sf-class" class="input" name="classroom" [ngModel]="classroomId()" (ngModelChange)="onClassroom($event)" [disabled]="!!editId">
                  <option [ngValue]="null">انتخاب کنید</option>
                  @for (o of classroomOptions(); track o.id) { <option [ngValue]="o.id">{{ o.label }}</option> }
                </select>
                @if (err('classroom_id'); as e) { <p class="field-error">{{ e }}</p> }
              </div>
              <div>
                <label class="label" for="sf-subject">درس <span class="text-red-600">*</span></label>
                <select id="sf-subject" class="input" name="subject" [ngModel]="subjectId()" (ngModelChange)="onSubject($event)">
                  <option [ngValue]="null">انتخاب کنید</option>
                  @for (o of subjectOptions(); track o.id) { <option [ngValue]="o.id">{{ o.name }}</option> }
                </select>
                @if (err('subject_id'); as e) { <p class="field-error">{{ e }}</p> }
              </div>

              @if (c.is_manager) {
                <div class="sm:col-span-2">
                  <label class="label" for="sf-staff">معلم</label>
                  <select id="sf-staff" class="input" name="staff" [ngModel]="staffId()" (ngModelChange)="staffId.set($event)">
                    <option [ngValue]="null">{{ c.staff ? 'خودم (' + c.staff.full_name + ')' : 'انتخاب کنید' }}</option>
                    @for (s of allStaff(); track s.id) { <option [ngValue]="s.id">{{ s.full_name }}</option> }
                  </select>
                  @if (err('staff_id'); as e) { <p class="field-error">{{ e }}</p> }
                </div>
              }

              <div class="sm:col-span-2">
                <span class="label">تاریخ <span class="text-red-600">*</span></span>
                <app-jalali-date-input name="date" [ngModel]="date()" (ngModelChange)="date.set($event)" />
                @if (err('session_date'); as e) { <p class="field-error">{{ e }}</p> }
              </div>
              <div>
                <label class="label" for="sf-start">ساعت شروع</label>
                <input id="sf-start" type="time" class="input" dir="ltr" name="start" [ngModel]="startTime()" (ngModelChange)="startTime.set($event)" />
                @if (err('start_time'); as e) { <p class="field-error">{{ e }}</p> }
              </div>
              <div>
                <label class="label" for="sf-end">ساعت پایان</label>
                <input id="sf-end" type="time" class="input" dir="ltr" name="end" [ngModel]="endTime()" (ngModelChange)="endTime.set($event)" />
                @if (err('end_time'); as e) { <p class="field-error">{{ e }}</p> }
              </div>

              <fieldset class="sm:col-span-2">
                <legend class="label">وضعیت جلسه</legend>
                <div class="flex gap-4 text-sm">
                  <label class="flex items-center gap-2"><input type="radio" class="accent-brand-600" name="status" value="held" [ngModel]="status()" (ngModelChange)="status.set($event)" /> برگزار شد</label>
                  <label class="flex items-center gap-2"><input type="radio" class="accent-brand-600" name="status" value="not_held" [ngModel]="status()" (ngModelChange)="status.set($event)" /> برگزار نشد</label>
                </div>
              </fieldset>
            </section>

            @if (status() === 'not_held') {
              <section class="card p-5">
                <label class="label" for="sf-reason">دلیل برگزارنشدن <span class="text-red-600">*</span></label>
                <input id="sf-reason" type="text" class="input" name="reason" placeholder="مثلاً غیبت معلم، تعطیلی، امتحان" [ngModel]="reason()" (ngModelChange)="reason.set($event)" />
                @if (err('not_held_reason'); as e) { <p class="field-error">{{ e }}</p> }
              </section>
            } @else {
              <section class="card space-y-4 p-5">
                <div>
                  <label class="label" for="sf-topic">موضوع جلسه <span class="text-red-600">*</span></label>
                  <input id="sf-topic" type="text" class="input" name="topic" [ngModel]="topic()" (ngModelChange)="topic.set($event)" />
                  @if (err('topic'); as e) { <p class="field-error">{{ e }}</p> }
                </div>
                <div>
                  <label class="label" for="sf-content">محتوا و توضیحات</label>
                  <textarea id="sf-content" rows="4" class="input" name="content" [ngModel]="content()" (ngModelChange)="content.set($event)"></textarea>
                </div>
                @if (curriculum().length) {
                  <div>
                    <label class="label" for="sf-cur">سرفصل برنامه مصوب</label>
                    <select id="sf-cur" class="input" name="cur" [ngModel]="curriculumItemId()" (ngModelChange)="curriculumItemId.set($event)">
                      <option [ngValue]="null">خارج از برنامه مصوب</option>
                      @for (i of curriculum(); track i.id) { <option [ngValue]="i.id">{{ i.title }}</option> }
                    </select>
                    <p class="mt-1 text-xs text-slate-500">برای مقایسه تدریس‌شده‌ها با برنامه مصوب، سرفصل را انتخاب کنید.</p>
                  </div>
                }
              </section>

              <section class="card p-5" aria-labelledby="att-title">
                <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 id="att-title" class="font-bold">حضور و غیاب و مشارکت</h2>
                  @if (roster().length) {
                    <div class="flex items-center gap-3 text-xs text-slate-500">
                      <span>حاضر {{ fa(count('present')) }}</span><span>غایب {{ fa(count('absent')) }}</span><span>تأخیر {{ fa(count('late')) }}</span>
                      <button type="button" class="btn btn-secondary px-2 py-1" (click)="markAll('present')">همه حاضر</button>
                    </div>
                  }
                </div>

                @if (err('attendances'); as e) { <p class="field-error mb-2">{{ e }}</p> }

                @if (!classroomId()) {
                  <p class="text-sm text-slate-500">ابتدا کلاس را انتخاب کنید.</p>
                } @else if (rosterLoading()) {
                  <p class="text-sm text-slate-500">در حال دریافت فهرست دانش‌آموزان…</p>
                } @else if (!roster().length) {
                  <p class="text-sm text-slate-500">دانش‌آموز فعالی در این کلاس ثبت نشده است.</p>
                } @else {
                  <ul class="divide-y divide-slate-100 dark:divide-slate-800">
                    @for (s of roster(); track s.id) {
                      <li class="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
                        <span class="w-full text-sm font-medium sm:w-auto sm:min-w-32 sm:flex-1">{{ s.full_name }}</span>
                        <div class="flex w-full gap-1 sm:w-auto" role="radiogroup" [attr.aria-label]="'وضعیت ' + s.full_name">
                          @for (st of statuses; track st) {
                            <button
                              type="button" role="radio" [attr.aria-checked]="rows()[s.id]?.status === st"
                              class="flex-1 rounded-md border px-3 py-2 text-xs font-medium sm:flex-none sm:px-2.5 sm:py-1"
                              [class]="rows()[s.id]?.status === st ? activeClass(st) : 'border-slate-300 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'"
                              (click)="setStatus(s.id, st)"
                            >{{ labels[st] }}</button>
                          }
                        </div>
                        <select class="input w-auto py-1" [attr.aria-label]="'مشارکت ' + s.full_name" [ngModel]="rows()[s.id]?.participation ?? null" (ngModelChange)="setParticipation(s.id, $event)" [name]="'p' + s.id">
                          <option [ngValue]="null">مشارکت</option>
                          @for (n of [1, 2, 3, 4, 5]; track n) { <option [ngValue]="n">{{ fa(n) }}</option> }
                        </select>
                        <input type="text" class="input min-w-0 flex-1 py-1 sm:w-40 sm:flex-none" placeholder="توضیح کوتاه" [attr.aria-label]="'توضیح ' + s.full_name" [ngModel]="rows()[s.id]?.note ?? ''" (ngModelChange)="setNote(s.id, $event)" [name]="'n' + s.id" />
                      </li>
                    }
                  </ul>
                }
              </section>
            }

            @if (generalError()) { <p class="field-error" role="alert">{{ generalError() }}</p> }

            <div class="flex justify-end gap-2">
              <a routerLink="/classbook" class="btn btn-secondary">انصراف</a>
              <button type="submit" class="btn btn-primary" [disabled]="saving()">{{ saving() ? 'در حال ذخیره…' : editId ? 'ذخیره تغییرات' : 'ثبت جلسه' }}</button>
            </div>
          </form>
        }
      } @else if (loadError()) {
        <p class="card p-6 text-center text-slate-500">{{ loadError() }}</p>
      } @else {
        <p class="text-center text-slate-500">در حال بارگذاری…</p>
      }
    </div>
  `,
})
export class SessionFormComponent implements OnInit {
  private api = inject(ClassbookService);
  private lookups = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(ToastService);
  offline = inject(OfflineService);

  fa = faDigits;
  statuses = ATTENDANCE_STATUSES;
  labels = ATTENDANCE_LABELS;

  editId = Number(this.route.snapshot.paramMap.get('id')) || null;
  private uuid = newUuid();

  ctx = signal<MyContext | null>(null);
  loadError = signal('');
  allClassrooms = signal<any[]>([]);
  allSubjects = signal<any[]>([]);
  allStaff = signal<any[]>([]);

  classroomId = signal<number | null>(null);
  subjectId = signal<number | null>(null);
  staffId = signal<number | null>(null);
  date = signal<string | null>(todayIso());
  startTime = signal<string | null>(null);
  endTime = signal<string | null>(null);
  status = signal<'held' | 'not_held'>('held');
  reason = signal('');
  topic = signal('');
  content = signal('');
  curriculumItemId = signal<number | null>(null);
  curriculum = signal<{ id: number; title: string }[]>([]);

  roster = signal<Roster[]>([]);
  rosterLoading = signal(false);
  rows = signal<Record<number, Row>>({});

  saving = signal(false);
  errors = signal<Record<string, string[]>>({});
  generalError = signal('');

  classroomOptions = computed(() => {
    const c = this.ctx();
    if (!c) return [];
    if (c.is_manager) {
      return this.allClassrooms().map((x) => ({ id: x.id as number, label: `${x.name}${x.grade ? ' — ' + x.grade.name : ''}${x.academic_year ? ' (' + x.academic_year.title + ')' : ''}` }));
    }
    const seen = new Map<number, string>();
    for (const a of c.assignments) if (a.classroom && !seen.has(a.classroom_id)) seen.set(a.classroom_id, a.classroom.name);
    return [...seen].map(([id, label]) => ({ id, label }));
  });

  subjectOptions = computed(() => {
    const c = this.ctx();
    if (!c) return [];
    if (c.is_manager) return this.allSubjects().map((s) => ({ id: s.id as number, name: s.name as string }));
    return c.assignments
      .filter((a) => a.classroom_id === this.classroomId() && a.subject)
      .map((a) => ({ id: a.subject_id, name: a.subject!.name }));
  });

  ngOnInit(): void {
    this.api.me().subscribe({
      next: (c) => {
        this.offline.cacheMe(c);
        this.init(c);
      },
      error: (e: HttpErrorResponse) => {
        const cached = this.offline.getMe();
        if (e.status === 0 && cached) this.init(cached);
        else this.loadError.set('دریافت اطلاعات انجام نشد. اتصال اینترنت را بررسی کنید.');
      },
    });
  }

  private init(c: MyContext): void {
    this.ctx.set(c);

    if (c.is_manager) {
      this.lookups.all('structure/classrooms').subscribe({ next: (r) => this.allClassrooms.set(r.data), error: () => {} });
      this.lookups.all('structure/subjects').subscribe({ next: (r) => this.allSubjects.set(r.data), error: () => {} });
      this.lookups.all('staff').subscribe({ next: (r) => this.allStaff.set(r.data.filter((s: any) => s.status !== 'left')), error: () => {} });
    }

    if (this.editId) {
      this.api.session(this.editId).subscribe({
        next: (s) => this.fill(s),
        error: () => this.loadError.set('این جلسه پیدا نشد یا دسترسی ندارید.'),
      });
    }
  }

  private fill(s: ClassSession): void {
    this.classroomId.set(s.classroom_id);
    this.subjectId.set(s.subject_id);
    this.staffId.set(s.staff_id);
    this.date.set(s.session_date);
    this.startTime.set(s.start_time);
    this.endTime.set(s.end_time);
    this.status.set(s.status);
    this.reason.set(s.not_held_reason ?? '');
    this.topic.set(s.topic ?? '');
    this.content.set(s.content ?? '');
    this.curriculumItemId.set(s.curriculum_item_id);

    const existing: Record<number, Row> = {};
    for (const a of s.attendances ?? []) existing[a.student_id] = { status: a.status, participation: a.participation, note: a.note ?? '' };
    this.rows.set(existing);

    this.loadRoster(s.classroom_id);
    this.loadCurriculum();
  }

  // ---------- انتخاب کلاس و درس ----------
  onClassroom(id: number | null): void {
    this.classroomId.set(id);
    this.curriculumItemId.set(null);
    const options = this.subjectOptions();
    this.subjectId.set(options.length === 1 ? options[0].id : null);
    this.roster.set([]);
    this.rows.set({});
    if (id) this.loadRoster(id);
    this.loadCurriculum();
  }

  onSubject(id: number | null): void {
    this.subjectId.set(id);
    this.curriculumItemId.set(null);
    this.loadCurriculum();
  }

  private loadRoster(classroomId: number): void {
    this.rosterLoading.set(true);
    this.api.roster(classroomId).subscribe({
      next: (r) => {
        this.offline.cacheRoster(classroomId, r.data);
        this.setRoster(r.data);
      },
      error: (e: HttpErrorResponse) => {
        const cached = this.offline.getRoster(classroomId);
        if (cached) {
          this.setRoster(cached);
          this.toast.success('فهرست دانش‌آموزان از حافظه دستگاه خوانده شد.');
        } else {
          this.rosterLoading.set(false);
          this.generalError.set(e.status === 403 ? 'این کلاس به شما تخصیص داده نشده است.' : 'فهرست دانش‌آموزان دریافت نشد.');
        }
      },
    });
  }

  private setRoster(list: Roster[]): void {
    this.roster.set(list);
    const rows = { ...this.rows() };
    for (const s of list) rows[s.id] ??= { status: 'present', participation: null, note: '' };
    this.rows.set(rows);
    this.rosterLoading.set(false);
  }

  private loadCurriculum(): void {
    const c = this.ctx();
    const cls = this.classroomOptions().length ? this.findClassroom() : null;
    const subject = this.subjectId();
    if (!c || !cls || !subject || !navigator.onLine) {
      this.curriculum.set([]);
      return;
    }
    this.api
      .curriculum({ academic_year_id: cls.academic_year_id, grade_id: cls.grade_id, subject_id: subject })
      .subscribe({ next: (r) => this.curriculum.set(r.data), error: () => this.curriculum.set([]) });
  }

  private findClassroom(): { grade_id: number; academic_year_id: number } | null {
    const id = this.classroomId();
    const c = this.ctx();
    if (!id || !c) return null;
    if (c.is_manager) {
      const x = this.allClassrooms().find((k) => k.id === id);
      return x ? { grade_id: x.grade_id, academic_year_id: x.academic_year_id } : null;
    }
    const a = c.assignments.find((k) => k.classroom_id === id);
    return a?.classroom && c.academic_year ? { grade_id: a.classroom.grade_id, academic_year_id: c.academic_year.id } : null;
  }

  // ---------- حضور و غیاب ----------
  setStatus(id: number, st: AttendanceStatus): void {
    this.rows.update((r) => ({ ...r, [id]: { ...r[id], status: st } }));
  }

  setParticipation(id: number, v: number | null): void {
    this.rows.update((r) => ({ ...r, [id]: { ...r[id], participation: v } }));
  }

  setNote(id: number, v: string): void {
    this.rows.update((r) => ({ ...r, [id]: { ...r[id], note: v } }));
  }

  markAll(st: AttendanceStatus): void {
    this.rows.update((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, { ...(v as Row), status: st }])));
  }

  count(st: AttendanceStatus): number {
    return this.roster().filter((s) => this.rows()[s.id]?.status === st).length;
  }

  activeClass(st: AttendanceStatus): string {
    switch (st) {
      case 'present':
        return 'border-brand-600 bg-brand-600 text-white dark:border-brand-500 dark:bg-brand-500 dark:text-slate-950';
      case 'absent':
        return 'border-red-600 bg-red-600 text-white';
      case 'late':
        return 'border-amber-500 bg-amber-500 text-white';
      default:
        return 'border-sky-600 bg-sky-600 text-white';
    }
  }

  err(key: string): string | null {
    return this.errors()[key]?.[0] ?? null;
  }

  // ---------- ذخیره ----------
  save(): void {
    this.errors.set({});
    this.generalError.set('');

    const missing: Record<string, string[]> = {};
    if (!this.classroomId()) missing['classroom_id'] = ['کلاس را انتخاب کنید.'];
    if (!this.subjectId()) missing['subject_id'] = ['درس را انتخاب کنید.'];
    if (!this.date()) missing['session_date'] = ['تاریخ را انتخاب کنید.'];
    if (this.status() === 'held' && !this.topic().trim()) missing['topic'] = ['موضوع جلسه را بنویسید.'];
    if (this.status() === 'not_held' && !this.reason().trim()) missing['not_held_reason'] = ['دلیل برگزارنشدن را بنویسید.'];
    if (Object.keys(missing).length) {
      this.errors.set(missing);
      return;
    }

    const held = this.status() === 'held';
    const payload: any = {
      classroom_id: this.classroomId(),
      subject_id: this.subjectId(),
      staff_id: this.ctx()?.is_manager ? this.staffId() : null,
      session_date: this.date(),
      start_time: this.startTime() || null,
      end_time: this.endTime() || null,
      status: this.status(),
      not_held_reason: held ? null : this.reason().trim(),
      topic: held ? this.topic().trim() : null,
      content: held ? this.content().trim() || null : null,
      curriculum_item_id: held ? this.curriculumItemId() : null,
      attendances: held
        ? this.roster().map((s) => ({
            student_id: s.id,
            status: this.rows()[s.id]?.status ?? 'present',
            participation: this.rows()[s.id]?.participation ?? null,
            note: this.rows()[s.id]?.note?.trim() || null,
          }))
        : [],
    };

    if (this.editId) {
      this.send(this.api.updateSession(this.editId, payload), payload);
      return;
    }

    payload.client_uuid = this.uuid;
    if (!navigator.onLine) {
      this.queue(payload);
      return;
    }
    this.send(this.api.createSession(payload), payload);
  }

  private send(req: any, payload: any): void {
    this.saving.set(true);
    req.subscribe({
      next: (s: ClassSession) => {
        this.saving.set(false);
        this.toast.success('جلسه ثبت شد.');
        this.router.navigate(['/classbook/sessions', s.id]);
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        if (e.status === 0 && !this.editId) {
          this.queue(payload);
        } else if (e.status === 422 && e.error?.errors) {
          this.errors.set(e.error.errors);
        } else {
          this.generalError.set(e.error?.message ?? 'ثبت انجام نشد. دوباره تلاش کنید.');
        }
      },
    });
  }

  private queue(payload: any): void {
    const cls = this.classroomOptions().find((o) => o.id === payload.classroom_id)?.label ?? '';
    const subj = this.subjectOptions().find((o) => o.id === payload.subject_id)?.name ?? '';
    this.offline.enqueue(payload, `${cls} — ${subj} — ${payload.session_date}`);
    this.toast.success('جلسه در دستگاه ذخیره شد و با برگشت اینترنت ارسال می‌شود.');
    this.router.navigateByUrl('/classbook');
  }
}
