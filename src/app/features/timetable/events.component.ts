import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { JalaliDateInputComponent } from '../../shared/jalali-date-input.component';
import { faDigits } from '../../shared/jalali';
import { DAY_NAMES, EVENT_LABELS, addDays, extractError, jalaliLabel, timeFa, toIso, weekdayOf } from './timetable.models';
import { TimetableService } from './timetable.service';

/** امتحانات، جلسه اولیا، فوق‌برنامه، کلاس آنلاین و سایر رویدادها */
@Component({
  selector: 'app-events',
  standalone: true,
  imports: [FormsModule, JalaliDateInputComponent],
  template: `
    <div class="mx-auto max-w-4xl">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-xl font-bold">امتحانات و رویدادها</h1>
        @if (manager() && !formOpen()) { <button type="button" class="btn btn-primary" (click)="newEvent()">رویداد جدید</button> }
      </div>

      @if (formOpen()) {
        <form class="card mb-6 space-y-4 p-5" (ngSubmit)="save()">
          <h2 class="font-bold">{{ editId() ? 'ویرایش رویداد' : 'رویداد جدید' }}</h2>
          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label class="label" for="ev-type">نوع</label>
              <select id="ev-type" class="input" [ngModel]="type()" (ngModelChange)="type.set($event)" [ngModelOptions]="{ standalone: true }">
                @for (t of typeKeys; track t) { <option [value]="t">{{ labels[t] }}</option> }
              </select>
            </div>
            <div>
              <label class="label" for="ev-title">عنوان <span class="text-red-600">*</span></label>
              <input id="ev-title" type="text" class="input" [ngModel]="title()" (ngModelChange)="title.set($event)" [ngModelOptions]="{ standalone: true }" />
            </div>
            <div>
              <span class="label">تاریخ <span class="text-red-600">*</span></span>
              <app-jalali-date-input name="ev-date" [ngModel]="date()" (ngModelChange)="date.set($event)" [ngModelOptions]="{ standalone: true }" />
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="label" for="ev-from">از ساعت</label>
                <input id="ev-from" type="time" dir="ltr" class="input" [ngModel]="from()" (ngModelChange)="from.set($event)" [ngModelOptions]="{ standalone: true }" />
              </div>
              <div>
                <label class="label" for="ev-to">تا ساعت</label>
                <input id="ev-to" type="time" dir="ltr" class="input" [ngModel]="to()" (ngModelChange)="to.set($event)" [ngModelOptions]="{ standalone: true }" />
              </div>
            </div>
            <div>
              <label class="label" for="ev-aud">مخاطب</label>
              <select id="ev-aud" class="input" [ngModel]="audience()" (ngModelChange)="audience.set($event)" [ngModelOptions]="{ standalone: true }">
                <option value="school">کل مدرسه</option>
                <option value="grade">یک پایه</option>
                <option value="classroom">یک کلاس</option>
              </select>
            </div>
            @if (audience() === 'grade') {
              <div>
                <label class="label" for="ev-grade">پایه</label>
                <select id="ev-grade" class="input" [ngModel]="gradeId()" (ngModelChange)="gradeId.set($event)" [ngModelOptions]="{ standalone: true }">
                  <option [ngValue]="null">انتخاب کنید</option>
                  @for (g of grades(); track g.id) { <option [ngValue]="g.id">{{ g.name }}</option> }
                </select>
              </div>
            }
            @if (audience() === 'classroom') {
              <div>
                <label class="label" for="ev-class">کلاس</label>
                <select id="ev-class" class="input" [ngModel]="classroomId()" (ngModelChange)="classroomId.set($event)" [ngModelOptions]="{ standalone: true }">
                  <option [ngValue]="null">انتخاب کنید</option>
                  @for (c of classrooms(); track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
                </select>
              </div>
            }
            <div>
              <label class="label" for="ev-subj">درس (اختیاری)</label>
              <select id="ev-subj" class="input" [ngModel]="subjectId()" (ngModelChange)="subjectId.set($event)" [ngModelOptions]="{ standalone: true }">
                <option [ngValue]="null">—</option>
                @for (s of subjects(); track s.id) { <option [ngValue]="s.id">{{ s.name }}</option> }
              </select>
            </div>
            <div>
              <label class="label" for="ev-staff">مسئول / معلم (اختیاری)</label>
              <select id="ev-staff" class="input" [ngModel]="staffId()" (ngModelChange)="staffId.set($event)" [ngModelOptions]="{ standalone: true }">
                <option [ngValue]="null">—</option>
                @for (s of staff(); track s.id) { <option [ngValue]="s.id">{{ s.full_name }}</option> }
              </select>
            </div>
            <div>
              <label class="label" for="ev-room">مکان</label>
              <input id="ev-room" type="text" class="input" [ngModel]="room()" (ngModelChange)="room.set($event)" [ngModelOptions]="{ standalone: true }" />
            </div>
            <div>
              <label class="label" for="ev-link">لینک ورود (کلاس آنلاین){{ type() === 'online_class' ? ' *' : '' }}</label>
              <input id="ev-link" type="url" dir="ltr" class="input" placeholder="https://" [ngModel]="link()" (ngModelChange)="link.set($event)" [ngModelOptions]="{ standalone: true }" />
            </div>
            <div>
              <label class="label" for="ev-rep">تکرار</label>
              <select id="ev-rep" class="input" [ngModel]="repeat()" (ngModelChange)="repeat.set($event)" [ngModelOptions]="{ standalone: true }">
                <option value="none">یک‌بار</option>
                <option value="weekly">هر هفته (مثلاً کلاس فوق‌برنامه)</option>
              </select>
            </div>
            @if (repeat() === 'weekly') {
              <div>
                <span class="label">تا تاریخ (خالی = بدون پایان)</span>
                <app-jalali-date-input name="ev-until" [ngModel]="until()" (ngModelChange)="until.set($event)" [ngModelOptions]="{ standalone: true }" />
              </div>
            }
          </div>
          <div>
            <label class="label" for="ev-notes">توضیحات</label>
            <textarea id="ev-notes" rows="2" class="input" [ngModel]="notes()" (ngModelChange)="notes.set($event)" [ngModelOptions]="{ standalone: true }"></textarea>
          </div>
          <label class="flex items-center gap-2 text-sm"><input type="checkbox" class="size-4 accent-brand-600" [ngModel]="notify()" (ngModelChange)="notify.set($event)" [ngModelOptions]="{ standalone: true }" /> ارسال اعلان به مخاطبان</label>

          @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
          @if (warnings().length) { <p class="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200" role="status">{{ warnings().join(' ') }}</p> }
          <div class="flex gap-2">
            <button type="submit" class="btn btn-primary" [disabled]="saving()">{{ saving() ? 'در حال ثبت…' : 'ذخیره' }}</button>
            <button type="button" class="btn btn-secondary" (click)="formOpen.set(false)">بستن</button>
          </div>
        </form>
      }

      <div class="mb-3 flex flex-wrap gap-2">
        <select class="input w-auto" aria-label="فیلتر نوع" [ngModel]="filter()" (ngModelChange)="filter.set($event); load()">
          <option value="">همه انواع</option>
          @for (t of typeKeys; track t) { <option [value]="t">{{ labels[t] }}</option> }
        </select>
      </div>

      <ul class="space-y-2">
        @for (e of rows(); track e.id) {
          <li class="card flex flex-wrap items-start justify-between gap-3 p-4">
            <div>
              <p class="font-bold">{{ e.title }} <span class="badge ms-1">{{ labels[e.type] }}</span>@if (e.repeat === 'weekly') { <span class="badge ms-1">هفتگی</span> }</p>
              <p class="text-sm text-slate-600 dark:text-slate-400">
                {{ dayName(e.date) }} {{ label(e.date) }}@if (e.start_time) { · ساعت {{ time(e.start_time) }}@if (e.end_time) { تا {{ time(e.end_time) }} } }
                @if (e.classroom_name) { · {{ e.classroom_name }} }@if (e.room) { · {{ e.room }} }
              </p>
              @if (e.notes) { <p class="mt-1 text-xs text-slate-500">{{ e.notes }}</p> }
            </div>
            @if (manager()) {
              <div class="flex gap-1">
                <button type="button" class="btn btn-ghost px-2 py-1" (click)="edit(e)" [attr.aria-label]="'ویرایش ' + e.title">ویرایش</button>
                <button type="button" class="btn btn-ghost px-2 py-1 text-red-600" (click)="remove(e)" [attr.aria-label]="'حذف ' + e.title">حذف</button>
              </div>
            }
          </li>
        } @empty {
          <li class="card px-4 py-10 text-center text-slate-500">رویدادی ثبت نشده است.</li>
        }
      </ul>
    </div>
  `,
})
export class EventsComponent implements OnInit {
  private api = inject(TimetableService);
  private lookups = inject(ApiService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  labels = EVENT_LABELS;
  typeKeys = Object.keys(EVENT_LABELS);
  fa = faDigits;
  time = (t: string) => timeFa(t);
  label = (iso: string) => jalaliLabel(iso.slice(0, 10), true);
  dayName = (iso: string) => DAY_NAMES[weekdayOf(iso.slice(0, 10))];

  manager = computed(() => this.auth.can('timetable.manage'));
  rows = signal<any[]>([]);
  classrooms = signal<{ id: number; name: string }[]>([]);
  staff = signal<{ id: number; full_name: string }[]>([]);
  subjects = signal<{ id: number; name: string }[]>([]);
  grades = signal<{ id: number; name: string }[]>([]);
  filter = signal('');

  formOpen = signal(false);
  editId = signal<number | null>(null);
  type = signal('exam');
  title = signal('');
  date = signal<string | null>(null);
  from = signal('');
  to = signal('');
  audience = signal<'school' | 'grade' | 'classroom'>('classroom');
  gradeId = signal<number | null>(null);
  classroomId = signal<number | null>(null);
  subjectId = signal<number | null>(null);
  staffId = signal<number | null>(null);
  room = signal('');
  link = signal('');
  repeat = signal<'none' | 'weekly'>('none');
  until = signal<string | null>(null);
  notes = signal('');
  notify = signal(false);
  saving = signal(false);
  error = signal('');
  warnings = signal<string[]>([]);

  ngOnInit(): void {
    if (this.manager()) {
      this.api.meta().subscribe({ next: (m) => { this.classrooms.set(m.classrooms); this.staff.set(m.staff); }, error: () => {} });
      this.lookups.all('structure/subjects').subscribe({ next: (r) => this.subjects.set(r.data), error: () => {} });
      this.lookups.all('structure/grades').subscribe({ next: (r) => this.grades.set(r.data), error: () => {} });
    }
    this.load();
  }

  load(): void {
    this.api.events(addDays(toIso(new Date()), -7), addDays(toIso(new Date()), 180), this.filter()).subscribe({
      next: (r) => this.rows.set(r.data),
      error: () => this.toast.error('دریافت رویدادها انجام نشد.'),
    });
  }

  newEvent(): void {
    this.editId.set(null);
    this.title.set('');
    this.date.set(null);
    this.from.set('');
    this.to.set('');
    this.room.set('');
    this.link.set('');
    this.notes.set('');
    this.subjectId.set(null);
    this.staffId.set(null);
    this.repeat.set('none');
    this.until.set(null);
    this.error.set('');
    this.warnings.set([]);
    this.formOpen.set(true);
  }

  edit(e: any): void {
    this.newEvent();
    this.editId.set(e.id);
    this.type.set(e.type);
    this.title.set(e.title);
    this.date.set(String(e.date).slice(0, 10));
    this.from.set(e.start_time ?? '');
    this.to.set(e.end_time ?? '');
    this.audience.set(e.classroom_id ? 'classroom' : e.grade_id ? 'grade' : 'school');
    this.classroomId.set(e.classroom_id ?? null);
    this.gradeId.set(e.grade_id ?? null);
    this.subjectId.set(e.subject_id ?? null);
    this.staffId.set(e.staff_id ?? null);
    this.room.set(e.room ?? '');
    this.link.set(e.online_link ?? '');
    this.repeat.set(e.repeat);
    this.until.set(e.repeat_until ? String(e.repeat_until).slice(0, 10) : null);
    this.notes.set(e.notes ?? '');
  }

  save(): void {
    this.error.set('');
    this.warnings.set([]);
    if (!this.title().trim() || !this.date()) {
      this.error.set('عنوان و تاریخ را وارد کنید.');
      return;
    }
    if (this.audience() === 'classroom' && !this.classroomId()) {
      this.error.set('کلاس را انتخاب کنید.');
      return;
    }
    if (this.audience() === 'grade' && !this.gradeId()) {
      this.error.set('پایه را انتخاب کنید.');
      return;
    }
    const body = {
      type: this.type(), title: this.title().trim(), date: this.date(), start_time: this.from() || null, end_time: this.to() || null,
      classroom_id: this.audience() === 'classroom' ? this.classroomId() : null, grade_id: this.audience() === 'grade' ? this.gradeId() : null,
      subject_id: this.subjectId(), staff_id: this.staffId(), room: this.room().trim() || null, online_link: this.link().trim() || null,
      repeat: this.repeat(), repeat_until: this.repeat() === 'weekly' ? this.until() : null, notes: this.notes().trim() || null, notify: this.notify(),
    };
    this.saving.set(true);
    const id = this.editId();
    (id ? this.api.updateEvent(id, body) : this.api.createEvent(body)).subscribe({
      next: (r) => {
        this.saving.set(false);
        this.toast.success('رویداد ذخیره شد.' + (r.queued_notifications ? ` ${faDigits(r.queued_notifications)} اعلان در صف قرار گرفت.` : ''));
        if (r.warnings?.length) {
          this.warnings.set(r.warnings);
          this.toast.error(r.warnings[0]);
        }
        this.formOpen.set(false);
        this.load();
      },
      error: (e) => {
        this.saving.set(false);
        this.error.set(extractError(e, 'ذخیره انجام نشد.'));
      },
    });
  }

  remove(e: any): void {
    if (!confirm(`«${e.title}» حذف شود؟`)) return;
    this.api.deleteEvent(e.id).subscribe({
      next: () => {
        this.toast.success('رویداد حذف شد.');
        this.load();
      },
      error: (err) => this.toast.error(extractError(err, 'حذف انجام نشد.')),
    });
  }
}
