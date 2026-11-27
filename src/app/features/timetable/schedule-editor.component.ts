import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { DAY_NAMES, Period, Slot, extractError, timeFa } from './timetable.models';
import { TimetableService } from './timetable.service';

interface Assignment { subject_id: number; subject: string | null; staff_id: number; staff: string | null; weekly_hours: number; placed: number }

/** ویرایشگر برنامه هفتگی کلاس: با کلیک روی هر خانه درس، معلم و مکان تعیین می‌شود */
@Component({
  selector: 'app-schedule-editor',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="mx-auto max-w-6xl">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-xl font-bold">ویرایش برنامه هفتگی</h1>
        <div class="flex gap-2">
          <a routerLink="/timetable/periods" class="btn btn-secondary">زنگ‌ها</a>
          <a routerLink="/timetable/changes" class="btn btn-secondary">تغییرات اضطراری</a>
        </div>
      </div>

      <div class="mb-4 flex flex-wrap items-center gap-2">
        <label class="sr-only" for="ed-class">کلاس</label>
        <select id="ed-class" class="input w-auto" [ngModel]="classroomId()" (ngModelChange)="pick($event)">
          <option [ngValue]="null">انتخاب کلاس</option>
          @for (c of classrooms(); track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
        </select>
        @if (classroomId()) {
          <label class="flex items-center gap-2 text-sm"><input type="checkbox" class="size-4 accent-brand-600" [ngModel]="showFriday()" (ngModelChange)="showFriday.set($event)" /> نمایش جمعه</label>
          <button type="button" class="btn btn-secondary ms-auto" (click)="copyOpen.set(!copyOpen())">کپی برنامه روی کلاس‌های دیگر</button>
        }
      </div>

      @if (copyOpen()) {
        <section class="card mb-4 p-4" aria-label="کپی برنامه">
          <p class="mb-2 text-sm">برنامه این کلاس روی کلاس‌های زیر کپی می‌شود (خانه‌های پرشده یا دارای تداخل معلم رد می‌شوند):</p>
          <div class="mb-3 flex flex-wrap gap-3 text-sm">
            @for (c of otherClasses(); track c.id) {
              <label class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-brand-600" [checked]="copyTargets().includes(c.id)" (change)="toggleTarget(c.id)" /> {{ c.name }}</label>
            }
          </div>
          <button type="button" class="btn btn-primary" [disabled]="!copyTargets().length" (click)="copy()">کپی</button>
        </section>
      }

      @if (!classroomId()) {
        <p class="card px-4 py-12 text-center text-slate-500">کلاس را انتخاب کنید تا برنامه هفتگی‌اش نمایش داده شود.</p>
      } @else if (loading()) {
        <p class="py-12 text-center text-slate-500">در حال بارگذاری…</p>
      } @else if (!periods().length) {
        <p class="card px-4 py-12 text-center text-slate-500">ابتدا زنگ‌ها را تعریف کنید. <a routerLink="/timetable/periods" class="text-brand-700 underline">تعریف زنگ‌ها</a></p>
      } @else {
        <div class="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table class="w-full min-w-[46rem] border-collapse text-sm">
            <caption class="sr-only">برنامه هفتگی کلاس</caption>
            <thead class="bg-slate-50 dark:bg-slate-900/60">
              <tr>
                <th scope="col" class="w-28 border-b border-slate-200 px-2 py-2 text-start font-medium dark:border-slate-800">زنگ</th>
                @for (d of days(); track d) { <th scope="col" class="border-b border-s border-slate-200 px-2 py-2 text-start font-medium dark:border-slate-800">{{ dayNames[d] }}</th> }
              </tr>
            </thead>
            <tbody>
              @for (p of periods(); track p.id) {
                @if (p.kind === 'break') {
                  <tr class="bg-slate-50/70 text-xs text-slate-500 dark:bg-slate-900/30">
                    <th scope="row" class="border-b border-slate-100 px-2 py-1 text-start font-normal dark:border-slate-800">{{ p.name }}</th>
                    <td [attr.colspan]="days().length" class="border-b border-slate-100 px-2 py-1 text-center dark:border-slate-800">استراحت</td>
                  </tr>
                } @else {
                  <tr>
                    <th scope="row" class="border-b border-slate-100 px-2 py-2 text-start align-top font-medium dark:border-slate-800">{{ p.name }}<span class="block text-xs font-normal text-slate-500">{{ time(p.start_time) }}–{{ time(p.end_time) }}</span></th>
                    @for (d of days(); track d) {
                      <td class="border-b border-s border-slate-100 p-1 dark:border-slate-800">
                        @if (slotAt(d, p.id); as s) {
                          <button type="button" class="w-full rounded-lg border border-brand-200 bg-brand-50 px-2 py-1.5 text-start text-xs hover:bg-brand-100 dark:border-brand-900 dark:bg-brand-900/30"
                            [attr.aria-label]="dayNames[d] + ' ' + p.name + ': ' + subjectName(s.subject_id) + '، ویرایش'" (click)="open(d, p, s)">
                            <span class="block font-bold">{{ subjectName(s.subject_id) }}</span>
                            <span class="block">{{ staffName(s.staff_id) }}</span>
                            @if (s.room) { <span class="block text-slate-500">{{ s.room }}</span> }
                            @if (s.kind === 'extracurricular') { <span class="badge mt-0.5">فوق‌برنامه</span> }
                          </button>
                        } @else {
                          <button type="button" class="w-full rounded-lg border border-dashed border-slate-300 px-2 py-3 text-xs text-slate-400 hover:border-brand-400 hover:text-brand-700 dark:border-slate-700"
                            [attr.aria-label]="'افزودن درس: ' + dayNames[d] + ' ' + p.name" (click)="open(d, p, null)">+ افزودن</button>
                        }
                      </td>
                    }
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>

        <section class="card mt-5 overflow-hidden" aria-label="تخصیص‌ها و ساعت‌های چیده‌شده">
          <table class="w-full text-sm">
            <caption class="border-b border-slate-100 px-4 py-2 text-start font-bold dark:border-slate-800">ساعت‌های هفتگی هر درس</caption>
            <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
              <tr><th scope="col" class="px-4 py-2 text-start font-medium">درس</th><th scope="col" class="px-4 py-2 text-start font-medium">معلم</th><th scope="col" class="px-4 py-2 text-start font-medium">چیده‌شده / تعریف‌شده</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (a of assignments(); track $index) {
                <tr>
                  <td class="px-4 py-2">{{ a.subject }}</td>
                  <td class="px-4 py-2">{{ a.staff }}</td>
                  <td class="px-4 py-2" [class.text-red-600]="a.placed > a.weekly_hours" [class.text-amber-600]="a.placed < a.weekly_hours">
                    {{ fa(a.placed) }} از {{ fa(a.weekly_hours) }}
                    @if (a.placed > a.weekly_hours) { (بیش از تعریف) } @else if (a.placed < a.weekly_hours) { (کمبود) } @else { ✓ }
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="3" class="px-4 py-6 text-center text-slate-500">برای این کلاس «تخصیص تدریس» ثبت نشده است (بخش معلمان).</td></tr>
              }
            </tbody>
          </table>
        </section>
      }
    </div>

    @if (dialog(); as dlg) {
      <div class="fixed inset-0 z-30 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="sl-h">
        <form class="card w-full max-w-md space-y-3 p-5" (ngSubmit)="saveSlot()">
          <h2 id="sl-h" class="font-bold">{{ dayNames[dlg.day] }} — {{ dlg.period.name }}</h2>
          <div>
            <label class="label" for="sl-sub">درس</label>
            <select id="sl-sub" class="input" [ngModel]="fSubject()" (ngModelChange)="onSubject($event)" [ngModelOptions]="{ standalone: true }">
              <option [ngValue]="null">انتخاب کنید</option>
              @for (s of subjectOptions(); track s.id) { <option [ngValue]="s.id">{{ s.name }}</option> }
            </select>
          </div>
          <div>
            <label class="label" for="sl-staff">معلم</label>
            <select id="sl-staff" class="input" [ngModel]="fStaff()" (ngModelChange)="fStaff.set($event)" [ngModelOptions]="{ standalone: true }">
              <option [ngValue]="null">انتخاب کنید</option>
              @for (t of staffOptions(); track t.id) { <option [ngValue]="t.id">{{ t.name }}</option> }
            </select>
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label class="label" for="sl-room">مکان</label>
              <input id="sl-room" type="text" class="input" [ngModel]="fRoom()" (ngModelChange)="fRoom.set($event)" [ngModelOptions]="{ standalone: true }" />
            </div>
            <div>
              <label class="label" for="sl-kind">نوع</label>
              <select id="sl-kind" class="input" [ngModel]="fKind()" (ngModelChange)="fKind.set($event)" [ngModelOptions]="{ standalone: true }">
                <option value="regular">درس معمولی</option>
                <option value="extracurricular">فوق‌برنامه</option>
              </select>
            </div>
          </div>
          <div>
            <label class="label" for="sl-link">لینک کلاس آنلاین (اختیاری)</label>
            <input id="sl-link" type="url" dir="ltr" class="input" placeholder="https://" [ngModel]="fLink()" (ngModelChange)="fLink.set($event)" [ngModelOptions]="{ standalone: true }" />
          </div>
          <div>
            <label class="label" for="sl-note">توضیح</label>
            <input id="sl-note" type="text" class="input" [ngModel]="fNote()" (ngModelChange)="fNote.set($event)" [ngModelOptions]="{ standalone: true }" />
          </div>
          @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
          @if (warnings().length) { <p class="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200" role="status">{{ warnings().join(' ') }}</p> }
          <div class="flex flex-wrap justify-between gap-2">
            <div>
              @if (dlg.slot) { <button type="button" class="btn btn-danger" [disabled]="saving()" (click)="removeSlot()">حذف از برنامه</button> }
            </div>
            <div class="flex gap-2">
              <button type="button" class="btn btn-secondary" (click)="dialog.set(null)">بستن</button>
              <button type="submit" class="btn btn-primary" [disabled]="saving()">{{ saving() ? 'در حال ذخیره…' : 'ذخیره' }}</button>
            </div>
          </div>
        </form>
      </div>
    }
  `,
})
export class ScheduleEditorComponent implements OnInit {
  private api = inject(TimetableService);
  private toast = inject(ToastService);

  fa = faDigits;
  dayNames = DAY_NAMES;
  time = (t: string) => timeFa(t);

  classrooms = signal<{ id: number; name: string }[]>([]);
  classroomId = signal<number | null>(null);
  periods = signal<Period[]>([]);
  slots = signal<Slot[]>([]);
  assignments = signal<Assignment[]>([]);
  loading = signal(false);
  showFriday = signal(false);
  copyOpen = signal(false);
  copyTargets = signal<number[]>([]);

  dialog = signal<{ day: number; period: Period; slot: Slot | null } | null>(null);
  fSubject = signal<number | null>(null);
  fStaff = signal<number | null>(null);
  fRoom = signal('');
  fKind = signal('regular');
  fLink = signal('');
  fNote = signal('');
  saving = signal(false);
  error = signal('');
  warnings = signal<string[]>([]);

  days = computed(() => (this.showFriday() ? [0, 1, 2, 3, 4, 5, 6] : [0, 1, 2, 3, 4, 5]));
  otherClasses = computed(() => this.classrooms().filter((c) => c.id !== this.classroomId()));

  subjectOptions = computed(() => {
    const seen = new Map<number, string>();
    for (const a of this.assignments()) if (!seen.has(a.subject_id)) seen.set(a.subject_id, a.subject ?? '—');
    return [...seen].map(([id, name]) => ({ id, name }));
  });

  staffOptions = computed(() => {
    const sid = this.fSubject();
    return this.assignments().filter((a) => a.subject_id === sid).map((a) => ({ id: a.staff_id, name: a.staff ?? '—' }));
  });

  ngOnInit(): void {
    this.api.meta().subscribe({
      next: (m) => this.classrooms.set(m.classrooms),
      error: () => this.toast.error('دریافت فهرست کلاس‌ها انجام نشد.'),
    });
  }

  pick(id: number | null): void {
    this.classroomId.set(id);
    this.copyOpen.set(false);
    if (id) this.load();
  }

  load(): void {
    const id = this.classroomId();
    if (!id) return;
    this.loading.set(true);
    this.api.classroom(id).subscribe({
      next: (r) => {
        this.periods.set(r.periods);
        this.slots.set(r.slots);
        this.assignments.set(r.assignments);
        if (r.slots.some((s) => s.day === 6)) this.showFriday.set(true);
        this.loading.set(false);
      },
      error: (e) => {
        this.loading.set(false);
        this.toast.error(extractError(e, 'دریافت برنامه کلاس انجام نشد.'));
      },
    });
  }

  slotAt(day: number, periodId: number): Slot | undefined {
    return this.slots().find((s) => s.day === day && s.period_id === periodId);
  }

  subjectName(id: number): string {
    return this.assignments().find((a) => a.subject_id === id)?.subject ?? '—';
  }

  staffName(id: number): string {
    return this.assignments().find((a) => a.staff_id === id)?.staff ?? '—';
  }

  open(day: number, period: Period, slot: Slot | null): void {
    this.error.set('');
    this.warnings.set([]);
    this.fSubject.set(slot?.subject_id ?? null);
    this.fStaff.set(slot?.staff_id ?? null);
    this.fRoom.set(slot?.room ?? '');
    this.fKind.set(slot?.kind ?? 'regular');
    this.fLink.set(slot?.online_link ?? '');
    this.fNote.set(slot?.note ?? '');
    this.dialog.set({ day, period, slot });
  }

  onSubject(id: number | null): void {
    this.fSubject.set(id);
    const opts = this.assignments().filter((a) => a.subject_id === id);
    this.fStaff.set(opts.length === 1 ? opts[0].staff_id : null);
  }

  saveSlot(): void {
    const dlg = this.dialog();
    if (!dlg) return;
    this.error.set('');
    if (!this.fSubject() || !this.fStaff()) {
      this.error.set('درس و معلم را انتخاب کنید.');
      return;
    }
    const body = {
      classroom_id: this.classroomId(), day: dlg.day, period_id: dlg.period.id, subject_id: this.fSubject(), staff_id: this.fStaff(),
      room: this.fRoom().trim() || null, online_link: this.fLink().trim() || null, kind: this.fKind(), note: this.fNote().trim() || null,
    };
    this.saving.set(true);
    (dlg.slot ? this.api.updateSlot(dlg.slot.id, body) : this.api.createSlot(body)).subscribe({
      next: (r) => {
        this.saving.set(false);
        if (r.warnings?.length) this.toast.error(r.warnings.join(' '));
        this.toast.success('برنامه ذخیره شد.');
        this.dialog.set(null);
        this.load();
      },
      error: (e) => {
        this.saving.set(false);
        this.error.set(extractError(e, 'ذخیره انجام نشد.'));
      },
    });
  }

  removeSlot(): void {
    const slot = this.dialog()?.slot;
    if (!slot || !confirm('این درس از برنامه هفتگی حذف شود؟')) return;
    this.saving.set(true);
    this.api.deleteSlot(slot.id).subscribe({
      next: () => {
        this.saving.set(false);
        this.dialog.set(null);
        this.load();
      },
      error: (e) => {
        this.saving.set(false);
        this.error.set(extractError(e, 'حذف انجام نشد.'));
      },
    });
  }

  toggleTarget(id: number): void {
    this.copyTargets.update((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));
  }

  copy(): void {
    const id = this.classroomId();
    if (!id) return;
    this.api.copyClassroom(id, this.copyTargets()).subscribe({
      next: (r) => {
        this.toast.success(`${faDigits(r.copied)} خانه کپی شد.` + (r.skipped_classrooms.length ? ` بعضی خانه‌ها به‌خاطر تداخل رد شد (${r.skipped_classrooms.join('، ')}).` : ''));
        this.copyOpen.set(false);
        this.copyTargets.set([]);
      },
      error: (e) => this.toast.error(extractError(e, 'کپی انجام نشد.')),
    });
  }
}
