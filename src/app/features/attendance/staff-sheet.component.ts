import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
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
  selector: 'app-staff-sheet',
  standalone: true,
  imports: [FormsModule, JalaliDateInputComponent, SheetEditorComponent, AttendanceAttachmentsComponent],
  template: `
    <div class="mx-auto max-w-3xl pb-24">
      <h1 class="mb-4 text-xl font-bold">حضور و غیاب کارکنان</h1>

      <div class="card mb-4 p-4">
        <span class="label">تاریخ</span>
        <app-jalali-date-input name="date" [ngModel]="date()" (ngModelChange)="date.set($event); load()" />
        <p class="mt-2 text-xs text-slate-500">کارکنانی که مرخصی یا مأموریت تأییدشده در این روز دارند، به‌صورت «غیبت موجه» پیش‌فرض می‌شوند.</p>
      </div>

      @if (error()) { <p class="field-error mb-3" role="alert">{{ error() }}</p> }

      @if (loading()) {
        <p class="text-center text-sm text-slate-500">در حال بارگذاری…</p>
      } @else {
        @if (taken()) { <p class="mb-3 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-900 dark:bg-brand-900/30 dark:text-brand-200">حضور و غیاب این روز قبلاً ثبت شده است.</p> }
        <app-sheet-editor [(rows)]="rows" (attach)="attachFor.set($event.recordId)" />
      }
    </div>

    @if (rows().length) {
      <div class="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/90 p-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90 lg:start-64 print:hidden" style="padding-bottom:max(0.75rem,env(safe-area-inset-bottom))">
        <div class="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <span class="text-xs text-slate-500">{{ fa(rows().length) }} نفر</span>
          <button type="button" class="btn btn-primary flex-1 sm:flex-none" [disabled]="saving()" (click)="save()">{{ saving() ? 'در حال ذخیره…' : 'ذخیره حضور و غیاب' }}</button>
        </div>
      </div>
    }

    @if (attachFor(); as id) {
      <app-attendance-attachments type="record" [targetId]="id" (closed)="attachFor.set(null)" />
    }
  `,
})
export class StaffSheetComponent implements OnInit {
  private api = inject(AttendanceService);
  private toast = inject(ToastService);

  fa = faDigits;
  date = signal<string | null>(todayIso());
  rows = signal<SheetRow[]>([]);
  taken = signal(false);
  loading = signal(false);
  saving = signal(false);
  error = signal('');
  attachFor = signal<number | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.error.set('');
    const date = this.date();
    if (!date) {
      this.rows.set([]);
      return;
    }

    this.loading.set(true);
    this.api.staffSheet(date).subscribe({
      next: (r) => {
        this.taken.set(r.taken);
        this.rows.set(
          r.rows.map((x: any): SheetRow => ({
            key: x.staff.id,
            name: x.staff.full_name,
            code: x.staff.personnel_code,
            photo: null,
            recordId: x.record?.id ?? null,
            // بدون رکورد: مرخصی/مأموریت تأییدشده = موجه، در غیر این صورت حاضر
            status: x.record?.status ?? (x.leave ? 'excused' : 'present'),
            late_minutes: x.record?.late_minutes ?? null,
            arrival_time: x.record?.arrival_time ?? null,
            early_leave: !!x.record?.early_leave,
            departure_time: x.record?.departure_time ?? null,
            reason: x.record?.reason ?? '',
            request: null,
            leave: x.leave ?? null,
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
    const date = this.date();
    if (!date) return;

    this.error.set('');
    this.saving.set(true);
    const rows = this.rows().map((r) => ({
      staff_id: r.key,
      status: r.status,
      late_minutes: r.status === 'late' ? r.late_minutes : null,
      arrival_time: r.status === 'late' ? r.arrival_time || null : null,
      early_leave: r.early_leave,
      departure_time: r.early_leave ? r.departure_time || null : null,
      reason: r.reason?.trim() || null,
    }));

    this.api.saveStaffSheet({ date, rows }).subscribe({
      next: (r) => {
        this.saving.set(false);
        this.toast.success(`${faDigits(r.saved)} رکورد ذخیره شد.`);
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
