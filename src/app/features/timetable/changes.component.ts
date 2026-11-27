import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliDateInputComponent } from '../../shared/jalali-date-input.component';
import { DAY_NAMES, DayItem, Period, addDays, extractError, jalaliLabel, timeFa, toIso, weekdayOf } from './timetable.models';
import { TimetableService } from './timetable.service';

const TYPE_LABELS: Record<string, string> = { cancel: 'لغو کلاس', change: 'تغییر (معلم/درس/مکان/ساعت)', extra: 'کلاس اضافه' };

/** تغییر اضطراری برنامه برای یک تاریخ مشخص + اعلان به دانش‌آموزان، والدین و معلم‌ها */
@Component({
  selector: 'app-changes',
  standalone: true,
  imports: [FormsModule, RouterLink, JalaliDateInputComponent],
  template: `
    <div class="mx-auto max-w-4xl">
      <a routerLink="/timetable/editor" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← ویرایش برنامه هفتگی</a>
      <h1 class="mb-4 mt-2 text-xl font-bold">تغییرات اضطراری برنامه</h1>

      <form class="card mb-6 space-y-4 p-5" (ngSubmit)="save()">
        <div class="grid gap-3 sm:grid-cols-3">
          <div>
            <span class="label">تاریخ</span>
            <app-jalali-date-input name="chg-date" [ngModel]="date()" (ngModelChange)="date.set($event); lookup()" [ngModelOptions]="{ standalone: true }" />
          </div>
          <div>
            <label class="label" for="chg-class">کلاس</label>
            <select id="chg-class" class="input" [ngModel]="classroomId()" (ngModelChange)="classroomId.set($event); lookup()" [ngModelOptions]="{ standalone: true }">
              <option [ngValue]="null">انتخاب کنید</option>
              @for (c of classrooms(); track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
            </select>
          </div>
          <div>
            <label class="label" for="chg-period">زنگ</label>
            <select id="chg-period" class="input" [ngModel]="periodId()" (ngModelChange)="periodId.set($event); lookup()" [ngModelOptions]="{ standalone: true }">
              <option [ngValue]="null">انتخاب کنید</option>
              @for (p of lessonPeriods(); track p.id) { <option [ngValue]="p.id">{{ p.name }} ({{ time(p.start_time) }})</option> }
            </select>
          </div>
        </div>

        @if (current(); as c) {
          <p class="rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-slate-900/60">برنامه فعلی این زنگ: <strong>{{ c.subject?.name }}</strong> — {{ c.staff?.name }}@if (c.room) { — {{ c.room }} }@if (c.status !== 'normal') { <span class="badge ms-2">قبلاً تغییر کرده</span> }</p>
        } @else if (date() && classroomId() && periodId() && lookedUp()) {
          <p class="rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-slate-900/60">در این زنگ درسی ثبت نشده است؛ فقط «کلاس اضافه» ممکن است.</p>
        }

        <fieldset>
          <legend class="label">نوع تغییر</legend>
          <div class="flex flex-wrap gap-4 text-sm">
            @for (t of typeKeys; track t) {
              <label class="flex items-center gap-2"><input type="radio" class="accent-brand-600" name="chg-type" [checked]="type() === t" (change)="type.set(t)" /> {{ typeLabels[t] }}</label>
            }
          </div>
        </fieldset>

        @if (type() !== 'cancel') {
          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label class="label" for="chg-staff">معلم{{ type() === 'change' ? ' جایگزین' : '' }}</label>
              <select id="chg-staff" class="input" [ngModel]="staffId()" (ngModelChange)="staffId.set($event)" [ngModelOptions]="{ standalone: true }">
                <option [ngValue]="null">{{ type() === 'change' ? 'بدون تغییر' : 'انتخاب کنید' }}</option>
                @for (s of staff(); track s.id) { <option [ngValue]="s.id">{{ s.full_name }}</option> }
              </select>
            </div>
            <div>
              <label class="label" for="chg-subj">درس{{ type() === 'change' ? ' جایگزین' : '' }}</label>
              <select id="chg-subj" class="input" [ngModel]="subjectId()" (ngModelChange)="subjectId.set($event)" [ngModelOptions]="{ standalone: true }">
                <option [ngValue]="null">{{ type() === 'change' ? 'بدون تغییر' : 'انتخاب کنید' }}</option>
                @for (s of subjects(); track s.id) { <option [ngValue]="s.id">{{ s.name }}</option> }
              </select>
            </div>
            <div>
              <label class="label" for="chg-room">مکان جدید</label>
              <input id="chg-room" type="text" class="input" [ngModel]="room()" (ngModelChange)="room.set($event)" [ngModelOptions]="{ standalone: true }" />
            </div>
            <div>
              <label class="label" for="chg-link">لینک کلاس آنلاین</label>
              <input id="chg-link" type="url" dir="ltr" class="input" placeholder="https://" [ngModel]="link()" (ngModelChange)="link.set($event)" [ngModelOptions]="{ standalone: true }" />
            </div>
            <div>
              <label class="label" for="chg-from">ساعت شروع جدید (اختیاری)</label>
              <input id="chg-from" type="time" dir="ltr" class="input" [ngModel]="from()" (ngModelChange)="from.set($event)" [ngModelOptions]="{ standalone: true }" />
            </div>
            <div>
              <label class="label" for="chg-to">ساعت پایان جدید (اختیاری)</label>
              <input id="chg-to" type="time" dir="ltr" class="input" [ngModel]="to()" (ngModelChange)="to.set($event)" [ngModelOptions]="{ standalone: true }" />
            </div>
          </div>
        }
        <div>
          <label class="label" for="chg-reason">دلیل (در پیام اعلان آمده می‌شود)</label>
          <input id="chg-reason" type="text" class="input" [ngModel]="reason()" (ngModelChange)="reason.set($event)" [ngModelOptions]="{ standalone: true }" />
        </div>
        <label class="flex items-center gap-2 text-sm"><input type="checkbox" class="size-4 accent-brand-600" [ngModel]="notify()" (ngModelChange)="notify.set($event)" [ngModelOptions]="{ standalone: true }" /> ارسال اعلان به دانش‌آموزان، والدین (دارای «دریافت پیامک») و معلم‌های درگیر</label>

        @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
        <button type="submit" class="btn btn-primary" [disabled]="saving()">{{ saving() ? 'در حال ثبت…' : 'ثبت تغییر' }}</button>
      </form>

      <h2 class="mb-2 font-bold">تغییرات اخیر و آینده</h2>
      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[40rem] text-sm">
            <caption class="sr-only">فهرست تغییرات</caption>
            <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr><th scope="col" class="px-4 py-3 text-start font-medium">تاریخ</th><th scope="col" class="px-4 py-3 text-start font-medium">کلاس / زنگ</th><th scope="col" class="px-4 py-3 text-start font-medium">تغییر</th><th scope="col" class="px-4 py-3"><span class="sr-only">عملیات</span></th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (r of rows(); track r.id) {
                <tr>
                  <td class="px-4 py-3" data-label="تاریخ">{{ dayName(r.date) }} {{ label(r.date) }}</td>
                  <td class="px-4 py-3" data-label="کلاس / زنگ">{{ r.classroom_name }} — {{ r.period_name }}</td>
                  <td class="px-4 py-3" data-label="تغییر">
                    <strong>{{ typeLabels[r.type] }}</strong>
                    @if (r.staff_name) { · {{ r.staff_name }} }@if (r.subject_name) { · {{ r.subject_name }} }@if (r.room) { · {{ r.room }} }
                    @if (r.reason) { <span class="block text-xs text-slate-500">{{ r.reason }}</span> }
                  </td>
                  <td class="px-4 py-3 text-end" data-label="عملیات"><button type="button" class="btn btn-ghost px-2 py-1 text-red-600" (click)="remove(r.id)" [attr.aria-label]="'حذف تغییر ' + r.classroom_name">حذف</button></td>
                </tr>
              } @empty {
                <tr><td colspan="4" class="px-4 py-10 text-center text-slate-500">تغییری ثبت نشده است.</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class ChangesComponent implements OnInit {
  private api = inject(TimetableService);
  private lookups = inject(ApiService);
  private toast = inject(ToastService);

  fa = faDigits;
  typeKeys = ['cancel', 'change', 'extra'];
  typeLabels = TYPE_LABELS;
  time = (t: string) => timeFa(t);
  label = (iso: string) => jalaliLabel(iso, true);
  dayName = (iso: string) => DAY_NAMES[weekdayOf(iso.slice(0, 10))];

  classrooms = signal<{ id: number; name: string }[]>([]);
  staff = signal<{ id: number; full_name: string }[]>([]);
  subjects = signal<{ id: number; name: string }[]>([]);
  periods = signal<Period[]>([]);
  rows = signal<any[]>([]);

  date = signal<string | null>(addDays(toIso(new Date()), 1));
  classroomId = signal<number | null>(null);
  periodId = signal<number | null>(null);
  type = signal('cancel');
  staffId = signal<number | null>(null);
  subjectId = signal<number | null>(null);
  room = signal('');
  link = signal('');
  from = signal('');
  to = signal('');
  reason = signal('');
  notify = signal(true);
  saving = signal(false);
  error = signal('');
  current = signal<DayItem | null>(null);
  lookedUp = signal(false);

  lessonPeriods = computed(() => this.periods().filter((p) => p.kind === 'lesson'));

  ngOnInit(): void {
    this.api.meta().subscribe({
      next: (m) => {
        this.classrooms.set(m.classrooms);
        this.staff.set(m.staff);
        this.periods.set(m.periods);
      },
      error: () => this.toast.error('دریافت اطلاعات فرم انجام نشد.'),
    });
    this.lookups.all('structure/subjects').subscribe({ next: (r) => this.subjects.set(r.data), error: () => {} });
    this.load();
  }

  load(): void {
    this.api.changes(addDays(toIso(new Date()), -14), addDays(toIso(new Date()), 60)).subscribe({
      next: (r) => this.rows.set(r.data),
      error: () => this.toast.error('دریافت فهرست تغییرات انجام نشد.'),
    });
  }

  /** نمایش درس فعلی آن زنگ برای تصمیم‌گیری */
  lookup(): void {
    this.current.set(null);
    this.lookedUp.set(false);
    const d = this.date();
    const c = this.classroomId();
    const p = this.periodId();
    if (!d || !c || !p) return;
    this.api.view('classroom', c, d, d).subscribe({
      next: (r) => {
        this.current.set(r.days[0]?.items.find((i) => i.kind === 'lesson' && i.period_id === p) ?? null);
        this.lookedUp.set(true);
      },
      error: () => this.lookedUp.set(true),
    });
  }

  save(): void {
    this.error.set('');
    if (!this.date() || !this.classroomId() || !this.periodId()) {
      this.error.set('تاریخ، کلاس و زنگ را انتخاب کنید.');
      return;
    }
    this.saving.set(true);
    this.api
      .saveChange({
        date: this.date(), classroom_id: this.classroomId(), period_id: this.periodId(), type: this.type(),
        staff_id: this.staffId(), subject_id: this.subjectId(), room: this.room().trim() || null, online_link: this.link().trim() || null,
        start_time: this.from() || null, end_time: this.to() || null, reason: this.reason().trim() || null, notify: this.notify(),
      })
      .subscribe({
        next: (r) => {
          this.saving.set(false);
          this.toast.success('تغییر ثبت شد.' + (r.queued_notifications ? ` ${faDigits(r.queued_notifications)} اعلان در صف قرار گرفت.` : ''));
          this.staffId.set(null);
          this.subjectId.set(null);
          this.room.set('');
          this.link.set('');
          this.from.set('');
          this.to.set('');
          this.reason.set('');
          this.load();
          this.lookup();
        },
        error: (e) => {
          this.saving.set(false);
          this.error.set(extractError(e, 'ثبت تغییر انجام نشد.'));
        },
      });
  }

  remove(id: number): void {
    if (!confirm('این تغییر حذف شود و برنامه به حالت عادی برگردد؟')) return;
    this.api.deleteChange(id).subscribe({
      next: () => {
        this.toast.success('تغییر حذف شد.');
        this.load();
      },
      error: (e) => this.toast.error(extractError(e, 'حذف انجام نشد.')),
    });
  }
}
