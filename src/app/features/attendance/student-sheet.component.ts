import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { JalaliDateInputComponent } from '../../shared/jalali-date-input.component';
import { faDigits } from '../../shared/jalali';
import { AttendanceAttachmentsComponent } from './attachments-dialog.component';
import { SheetRow } from './attendance.models';
import { AttendanceService } from './attendance.service';
import { SheetEditorComponent } from './sheet-editor.component';

function todayIso(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

@Component({
  selector: 'app-student-sheet',
  standalone: true,
  imports: [FormsModule, JalaliDateInputComponent, SheetEditorComponent, AttendanceAttachmentsComponent],
  template: `
    <div class="mx-auto max-w-3xl pb-24">
      <h1 class="mb-4 text-xl font-bold">حضور و غیاب روزانه دانش‌آموزان</h1>

      <div class="card mb-4 grid gap-4 p-4 sm:grid-cols-2">
        <div>
          <label class="label" for="ss-class">کلاس</label>
          <select id="ss-class" class="input" [ngModel]="classroomId()" (ngModelChange)="classroomId.set($event); load()">
            <option [ngValue]="null">انتخاب کنید</option>
            @for (c of classrooms(); track c.id) { <option [ngValue]="c.id">{{ c.name }}{{ c.grade ? ' — ' + c.grade.name : '' }}{{ c.academic_year ? ' (' + c.academic_year.title + ')' : '' }}</option> }
          </select>
        </div>
        <div>
          <span class="label">تاریخ</span>
          <app-jalali-date-input name="date" [ngModel]="date()" (ngModelChange)="date.set($event); load()" />
        </div>
      </div>

      @if (error()) { <p class="field-error mb-3" role="alert">{{ error() }}</p> }

      @if (!classroomId()) {
        <p class="card p-6 text-center text-sm text-slate-500">
          @if (loadingClasses()) { در حال بارگذاری… } @else if (!classrooms().length) { کلاسی برای شما تعریف یا تخصیص داده نشده است. } @else { کلاس را انتخاب کنید. }
        </p>
      } @else if (loading()) {
        <p class="text-center text-sm text-slate-500">در حال بارگذاری…</p>
      } @else {
        @if (taken()) { <p class="mb-3 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-900 dark:bg-brand-900/30 dark:text-brand-200">حضور و غیاب این روز قبلاً ثبت شده است؛ تغییرات را ذخیره کنید تا به‌روز شود.</p> }
        <app-sheet-editor [(rows)]="rows" (attach)="attachFor.set($event.recordId)" />
      }
    </div>

    @if (classroomId() && rows().length && canRecord) {
      <div class="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/90 p-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90 lg:start-64 print:hidden" style="padding-bottom:max(0.75rem,env(safe-area-inset-bottom))">
        <div class="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <span class="text-xs text-slate-500">{{ fa(rows().length) }} دانش‌آموز</span>
          <button type="button" class="btn btn-primary flex-1 sm:flex-none" [disabled]="saving()" (click)="save()">{{ saving() ? 'در حال ذخیره…' : 'ذخیره حضور و غیاب' }}</button>
        </div>
      </div>
    }

    @if (attachFor(); as id) {
      <app-attendance-attachments type="record" [targetId]="id" [canEdit]="canRecord" (closed)="attachFor.set(null)" />
    }
  `,
})
export class StudentSheetComponent implements OnInit {
  private api = inject(AttendanceService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  fa = faDigits;
  classrooms = signal<any[]>([]);
  loadingClasses = signal(true);
  classroomId = signal<number | null>(null);
  date = signal<string | null>(todayIso());
  rows = signal<SheetRow[]>([]);
  taken = signal(false);
  loading = signal(false);
  saving = signal(false);
  error = signal('');
  attachFor = signal<number | null>(null);

  get canRecord(): boolean {
    return this.auth.can('attendance.record|attendance.manage');
  }

  ngOnInit(): void {
    this.api.classrooms().subscribe({
      next: (r) => {
        this.classrooms.set(r.data);
        this.loadingClasses.set(false);
        if (r.data.length === 1) {
          this.classroomId.set(r.data[0].id);
          this.load();
        }
      },
      error: () => this.loadingClasses.set(false),
    });
  }

  load(): void {
    this.error.set('');
    const classroom = this.classroomId();
    const date = this.date();
    if (!classroom || !date) {
      this.rows.set([]);
      return;
    }

    this.loading.set(true);
    this.api.studentSheet(classroom, date).subscribe({
      next: (r) => {
        this.taken.set(r.taken);
        this.rows.set(
          r.rows.map((x: any): SheetRow => ({
            key: x.student.id,
            name: x.student.full_name,
            code: x.student.student_code,
            photo: x.student.photo_url,
            recordId: x.record?.id ?? null,
            status: x.record?.status ?? 'present',
            late_minutes: x.record?.late_minutes ?? null,
            arrival_time: x.record?.arrival_time ?? null,
            early_leave: !!x.record?.early_leave,
            departure_time: x.record?.departure_time ?? null,
            reason: x.record?.reason ?? '',
            request: x.request ?? null,
            leave: null,
          })),
        );
        this.loading.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.loading.set(false);
        this.rows.set([]);
        this.error.set(e.error?.message ?? 'دریافت برگه انجام نشد.');
      },
    });
  }

  save(): void {
    const classroom = this.classroomId();
    const date = this.date();
    if (!classroom || !date) return;

    this.error.set('');
    this.saving.set(true);
    const rows = this.rows().map((r) => ({
      student_id: r.key,
      status: r.status,
      late_minutes: r.status === 'late' ? r.late_minutes : null,
      arrival_time: r.status === 'late' ? r.arrival_time || null : null,
      early_leave: r.early_leave,
      departure_time: r.early_leave ? r.departure_time || null : null,
      reason: r.reason?.trim() || null,
    }));

    this.api.saveStudentSheet({ classroom_id: classroom, date, rows }).subscribe({
      next: (r) => {
        this.saving.set(false);
        this.toast.success(`${faDigits(r.saved)} رکورد ذخیره شد${r.notifications ? ` و ${faDigits(r.notifications)} اعلان برای والدین صف شد` : ''}.`);
        this.load();
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        const first = e.error?.errors ? (Object.values(e.error.errors)[0] as string[])[0] : null;
        this.error.set(first ?? e.error?.message ?? 'ذخیره انجام نشد.');
      },
    });
  }
}
