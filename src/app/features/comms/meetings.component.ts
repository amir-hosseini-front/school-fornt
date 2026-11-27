import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { JalaliDateInputComponent } from '../../shared/jalali-date-input.component';
import { faDigits } from '../../shared/jalali';
import { MEETING_STATUS, extractError } from './comms.models';
import { CommsService } from './comms.service';

const label = (iso: string) => {
  const d = String(iso).slice(0, 10).split('-').map(Number);
  return new Intl.DateTimeFormat('fa-IR-u-ca-persian', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }).format(new Date(d[0], d[1] - 1, d[2]));
};

/** جلسات ملاقات والدین و معلم: معلم نوبت می‌سازد و صورت‌جلسه ثبت می‌کند؛ ولی نوبت رزرو می‌کند */
@Component({
  selector: 'app-meetings',
  standalone: true,
  imports: [FormsModule, JalaliDateInputComponent],
  template: `
    <div class="mx-auto max-w-4xl">
      <h1 class="mb-4 text-xl font-bold">جلسات ملاقات والدین و معلم</h1>

      @if (isStaff()) {
        <form class="card mb-6 grid gap-3 p-4 sm:grid-cols-4" (ngSubmit)="createSlots()">
          <h2 class="font-bold sm:col-span-4">ایجاد نوبت‌های ملاقات</h2>
          <div class="sm:col-span-2">
            <span class="label">تاریخ</span>
            <app-jalali-date-input name="mt-date" [ngModel]="date()" (ngModelChange)="date.set($event)" [ngModelOptions]="{ standalone: true }" />
          </div>
          <div>
            <label class="label" for="mt-from">از ساعت</label>
            <input id="mt-from" type="time" dir="ltr" class="input" [ngModel]="from()" (ngModelChange)="from.set($event)" [ngModelOptions]="{ standalone: true }" />
          </div>
          <div>
            <label class="label" for="mt-to">تا ساعت</label>
            <input id="mt-to" type="time" dir="ltr" class="input" [ngModel]="to()" (ngModelChange)="to.set($event)" [ngModelOptions]="{ standalone: true }" />
          </div>
          <div>
            <label class="label" for="mt-dur">مدت هر نوبت (دقیقه)</label>
            <input id="mt-dur" type="number" min="10" max="120" class="input" [ngModel]="duration()" (ngModelChange)="duration.set($event)" [ngModelOptions]="{ standalone: true }" />
          </div>
          <div>
            <label class="label" for="mt-mode">نوع</label>
            <select id="mt-mode" class="input" [ngModel]="mode()" (ngModelChange)="mode.set($event)" [ngModelOptions]="{ standalone: true }">
              <option value="in_person">حضوری</option>
              <option value="online">آنلاین</option>
            </select>
          </div>
          <div class="sm:col-span-2">
            <label class="label" for="mt-loc">مکان یا لینک</label>
            <input id="mt-loc" type="text" class="input" [ngModel]="location()" (ngModelChange)="location.set($event)" [ngModelOptions]="{ standalone: true }" />
          </div>
          @if (error()) { <p class="field-error sm:col-span-4" role="alert">{{ error() }}</p> }
          <div class="sm:col-span-4"><button type="submit" class="btn btn-primary" [disabled]="busy()">ایجاد نوبت‌ها</button></div>
        </form>
      }

      @if (!isStaff() && available().length) {
        <section class="mb-6" aria-labelledby="av-h">
          <h2 id="av-h" class="mb-2 font-bold">نوبت‌های آزاد معلم‌های فرزندان شما</h2>
          <ul class="space-y-2">
            @for (m of available(); track m.id) {
              <li class="card flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                <span><strong>{{ m.staff_name }}</strong> — {{ lab(m.date) }}، {{ fa(m.start_time) }} تا {{ fa(m.end_time) }} ({{ m.mode === 'online' ? 'آنلاین' : 'حضوری' }}@if (m.location) { : {{ m.location }} })</span>
                <button type="button" class="btn btn-primary px-3 py-1" (click)="startBook(m)">رزرو</button>
              </li>
            }
          </ul>
        </section>
      }

      @if (booking(); as b) {
        <div class="fixed inset-0 z-30 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="bk-h">
          <form class="card w-full max-w-sm space-y-3 p-5" (ngSubmit)="book()">
            <h2 id="bk-h" class="font-bold">رزرو نوبت {{ b.staff_name }}</h2>
            <div>
              <label class="label" for="bk-st">دانش‌آموز</label>
              <input id="bk-st" type="number" class="input" placeholder="شناسه دانش‌آموز" [ngModel]="studentId()" (ngModelChange)="studentId.set($event)" [ngModelOptions]="{ standalone: true }" />
            </div>
            <div>
              <label class="label" for="bk-pu">موضوع ملاقات</label>
              <input id="bk-pu" type="text" class="input" [ngModel]="purpose()" (ngModelChange)="purpose.set($event)" [ngModelOptions]="{ standalone: true }" />
            </div>
            @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
            <div class="flex justify-end gap-2">
              <button type="button" class="btn btn-secondary" (click)="booking.set(null)">انصراف</button>
              <button type="submit" class="btn btn-primary" [disabled]="busy()">تأیید رزرو</button>
            </div>
          </form>
        </div>
      }

      @if (minutesFor(); as mf) {
        <div class="fixed inset-0 z-30 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="mn-h">
          <form class="card w-full max-w-lg space-y-3 p-5" (ngSubmit)="saveMinutes()">
            <h2 id="mn-h" class="font-bold">صورت‌جلسه — {{ mf.student_name }}</h2>
            <div>
              <label class="label" for="mn-t">شرح جلسه</label>
              <textarea id="mn-t" rows="5" class="input" [ngModel]="minutes()" (ngModelChange)="minutes.set($event)" [ngModelOptions]="{ standalone: true }"></textarea>
            </div>
            <div>
              <label class="label" for="mn-d">تصمیم‌ها و اقدام‌های بعدی</label>
              <textarea id="mn-d" rows="3" class="input" [ngModel]="decisions()" (ngModelChange)="decisions.set($event)" [ngModelOptions]="{ standalone: true }"></textarea>
            </div>
            @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
            <div class="flex justify-end gap-2">
              <button type="button" class="btn btn-secondary" (click)="minutesFor.set(null)">انصراف</button>
              <button type="submit" class="btn btn-primary" [disabled]="busy()">ثبت صورت‌جلسه</button>
            </div>
          </form>
        </div>
      }

      <h2 class="mb-2 font-bold">{{ isStaff() ? 'نوبت‌ها و جلسات' : 'جلسات من' }}</h2>
      <ul class="space-y-2">
        @for (m of rows(); track m.id) {
          <li class="card p-3 text-sm">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <span>
                <strong>{{ lab(m.date) }}</strong> · {{ fa(m.start_time) }} تا {{ fa(m.end_time) }}
                <span class="badge ms-2">{{ sts[m.status] }}</span>
                <span class="block text-slate-600 dark:text-slate-400">معلم: {{ m.staff_name }}@if (m.student_name) { · دانش‌آموز: {{ m.student_name }} }@if (m.guardian_name) { · ولی: {{ m.guardian_name }} }@if (m.location) { · {{ m.location }} }</span>
                @if (m.purpose) { <span class="block text-xs text-slate-500">موضوع: {{ m.purpose }}</span> }
              </span>
              <span class="flex flex-wrap gap-1">
                @if (isStaff() && m.status === 'booked') { <button type="button" class="btn btn-secondary px-3 py-1" (click)="openMinutes(m)">ثبت صورت‌جلسه</button> }
                @if (isStaff() && m.status === 'done') { <button type="button" class="btn btn-ghost px-3 py-1" (click)="openMinutes(m)">ویرایش صورت‌جلسه</button> }
                @if (m.status === 'booked' || (isStaff() && m.status === 'open')) { <button type="button" class="btn btn-ghost px-3 py-1 text-red-600" (click)="cancel(m)">{{ m.status === 'open' ? 'لغو نوبت' : 'لغو' }}</button> }
                @if (isStaff() && (m.status === 'open' || m.status === 'cancelled')) { <button type="button" class="btn btn-ghost px-2 py-1" (click)="remove(m)" [attr.aria-label]="'حذف نوبت'">حذف</button> }
              </span>
            </div>
            @if (m.minutes) {
              <div class="mt-2 rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-900/60">
                <p class="whitespace-pre-line"><strong>صورت‌جلسه:</strong> {{ m.minutes }}</p>
                @if (m.decisions) { <p class="mt-1 whitespace-pre-line"><strong>تصمیم‌ها:</strong> {{ m.decisions }}</p> }
              </div>
            }
          </li>
        } @empty {
          <li class="card px-4 py-10 text-center text-slate-500">جلسه‌ای ثبت نشده است.</li>
        }
      </ul>
    </div>
  `,
})
export class MeetingsComponent implements OnInit {
  private api = inject(CommsService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  fa = faDigits;
  sts = MEETING_STATUS;
  lab = label;
  isStaff = computed(() => this.auth.can('comms.send|comms.manage'));

  rows = signal<any[]>([]);
  available = signal<any[]>([]);
  date = signal<string | null>(null);
  from = signal('16:00');
  to = signal('18:00');
  duration = signal(15);
  mode = signal('in_person');
  location = signal('');
  busy = signal(false);
  error = signal('');

  booking = signal<any>(null);
  studentId = signal<number | null>(null);
  purpose = signal('');
  minutesFor = signal<any>(null);
  minutes = signal('');
  decisions = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.meetings().subscribe({
      next: (r) => {
        this.rows.set(r.data);
        this.available.set(r.available);
      },
      error: (e) => this.toast.error(extractError(e, 'دریافت جلسات انجام نشد.')),
    });
  }

  createSlots(): void {
    this.error.set('');
    if (!this.date()) {
      this.error.set('تاریخ را انتخاب کنید.');
      return;
    }
    this.busy.set(true);
    this.api.createSlots({ date: this.date(), from: this.from(), to: this.to(), duration: this.duration(), mode: this.mode(), location: this.location().trim() || null }).subscribe({
      next: (r) => {
        this.busy.set(false);
        this.toast.success(`${faDigits(r.created)} نوبت ساخته شد.`);
        this.load();
      },
      error: (e) => {
        this.busy.set(false);
        this.error.set(extractError(e, 'ایجاد نوبت انجام نشد.'));
      },
    });
  }

  startBook(m: any): void {
    this.error.set('');
    this.studentId.set(null);
    this.purpose.set('');
    this.booking.set(m);
  }

  book(): void {
    this.error.set('');
    if (!this.studentId()) {
      this.error.set('شناسه دانش‌آموز (فرزند) را وارد کنید.');
      return;
    }
    this.busy.set(true);
    this.api.bookMeeting(this.booking().id, { student_id: this.studentId(), purpose: this.purpose().trim() || null }).subscribe({
      next: () => {
        this.busy.set(false);
        this.booking.set(null);
        this.toast.success('نوبت رزرو شد.');
        this.load();
      },
      error: (e) => {
        this.busy.set(false);
        this.error.set(extractError(e, 'رزرو انجام نشد.'));
      },
    });
  }

  cancel(m: any): void {
    if (!confirm('این نوبت/جلسه لغو شود؟')) return;
    this.api.cancelMeeting(m.id).subscribe({ next: () => this.load(), error: (e) => this.toast.error(extractError(e, 'لغو انجام نشد.')) });
  }

  remove(m: any): void {
    this.api.deleteMeeting(m.id).subscribe({ next: () => this.load(), error: (e) => this.toast.error(extractError(e, 'حذف انجام نشد.')) });
  }

  openMinutes(m: any): void {
    this.error.set('');
    this.minutes.set(m.minutes ?? '');
    this.decisions.set(m.decisions ?? '');
    this.minutesFor.set(m);
  }

  saveMinutes(): void {
    if (!this.minutes().trim()) {
      this.error.set('شرح جلسه را بنویسید.');
      return;
    }
    this.busy.set(true);
    this.api.saveMinutes(this.minutesFor().id, { minutes: this.minutes().trim(), decisions: this.decisions().trim() || null }).subscribe({
      next: () => {
        this.busy.set(false);
        this.minutesFor.set(null);
        this.toast.success('صورت‌جلسه ثبت شد.');
        this.load();
      },
      error: (e) => {
        this.busy.set(false);
        this.error.set(extractError(e, 'ثبت انجام نشد.'));
      },
    });
  }
}
