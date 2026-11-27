import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { AuthService } from '../../../core/auth.service';
import { ToastService } from '../../../core/toast.service';
import { FieldDef } from '../../../shared/crud.types';
import { DynamicFormComponent } from '../../../shared/dynamic-form.component';
import { faDigits } from '../../../shared/jalali';
import { JalaliPipe } from '../../../shared/jalali.pipe';
import { AttendanceAttachmentsComponent } from '../../attendance/attachments-dialog.component';
import {
  AbsenceRequest, AttendanceRecord, CHANNEL_LABELS, DAILY_LABELS, dailyBadgeClass, percentBadge,
} from '../../attendance/attendance.models';
import { AttendanceService } from '../../attendance/attendance.service';
import { Student } from '../student.models';

const REQUEST_FIELDS: FieldDef[] = [
  { key: 'from_date', label: 'از تاریخ', type: 'date', required: true },
  { key: 'to_date', label: 'تا تاریخ', type: 'date', required: true },
  { key: 'channel', label: 'روش دریافت درخواست', type: 'select', default: 'phone', options: [
    { value: 'phone', label: 'تماس تلفنی والدین' },
    { value: 'school', label: 'مراجعه حضوری / نامه' },
  ] },
  { key: 'reason', label: 'علت غیبت', type: 'textarea', required: true },
];

@Component({
  selector: 'app-student-attendance-tab',
  standalone: true,
  imports: [DynamicFormComponent, JalaliPipe, AttendanceAttachmentsComponent],
  template: `
    @if (data(); as d) {
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div class="card p-3"><p class="text-xs text-slate-500">درصد حضور (۹۰ روز اخیر)</p><p class="mt-1"><span [class]="pc(d.summary.percent)">{{ d.summary.percent === null ? '—' : fa(d.summary.percent) + '٪' }}</span></p></div>
        <div class="card p-3"><p class="text-xs text-slate-500">غیبت موجه</p><p class="text-xl font-bold">{{ fa(d.summary.excused) }}</p></div>
        <div class="card p-3"><p class="text-xs text-slate-500">غیبت غیرموجه</p><p class="text-xl font-bold text-red-700 dark:text-red-400">{{ fa(d.summary.unexcused) }}</p></div>
        <div class="card p-3"><p class="text-xs text-slate-500">تأخیر / خروج زودهنگام</p><p class="text-xl font-bold">{{ fa(d.summary.late) }} / {{ fa(d.summary.early_leave) }}</p></div>
      </div>

      <section class="card mt-5 overflow-hidden" aria-labelledby="at-h">
        <h2 id="at-h" class="border-b border-slate-200 px-5 py-3 font-bold dark:border-slate-800">سابقه حضور و غیاب</h2>
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[32rem] text-sm">
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (r of d.records; track r.id) {
                <tr>
                  <td class="px-5 py-2.5 font-medium" data-label="تاریخ">{{ r.attendance_date | jalali }}</td>
                  <td class="px-3 py-2.5" data-label="وضعیت"><span [class]="badge(r.status)">{{ labels[r.status] }}</span>@if (r.late_minutes) { <span class="ms-2 text-xs text-slate-500">{{ fa(r.late_minutes) }} دقیقه</span> }@if (r.early_leave) { <span class="badge ms-2">خروج زودهنگام</span> }</td>
                  <td class="px-3 py-2.5 text-xs text-slate-500" data-label="علت">{{ r.reason }}</td>
                  <td class="px-5 py-2.5 text-end" data-label=""><button type="button" class="btn btn-ghost px-2 py-1" (click)="attachFor.set({ type: 'record', id: r.id })">مدارک</button></td>
                </tr>
              } @empty {
                <tr><td class="px-5 py-8 text-center text-slate-500">رکوردی در این بازه ثبت نشده است.</td></tr>
              }
            </tbody>
          </table>
        </div>
      </section>

      <section class="card mt-5 p-5" aria-labelledby="rq-h">
        <h2 id="rq-h" class="mb-3 font-bold">درخواست‌های موجه‌سازی غیبت</h2>
        <ul class="divide-y divide-slate-100 text-sm dark:divide-slate-800">
          @for (q of d.requests; track q.id) {
            <li class="flex flex-wrap items-start justify-between gap-2 py-2">
              <div>
                <strong>{{ q.from_date | jalali }}</strong>@if (q.to_date !== q.from_date) { <span> تا <strong>{{ q.to_date | jalali }}</strong></span> }
                <span class="badge ms-2">{{ channels[q.channel] }}</span>
                <p class="mt-1 text-slate-600 dark:text-slate-400">{{ q.reason }}</p>
              </div>
              <span class="flex gap-1">
                <button type="button" class="btn btn-ghost px-2 py-1" (click)="attachFor.set({ type: 'request', id: q.id })">مدارک</button>
                @if (canRecord) { <button type="button" class="btn btn-danger px-2 py-1" (click)="removeRequest(q)">حذف</button> }
              </span>
            </li>
          } @empty {
            <li class="py-2 text-slate-500">درخواستی ثبت نشده است.</li>
          }
        </ul>

        @if (canRecord) {
          @if (formOpen()) {
            <div class="mt-4 rounded-lg border border-slate-200 p-4 dark:border-slate-800">
              <app-dynamic-form
                [fields]="requestFields" [errors]="errors()" [generalError]="generalError()" [saving]="saving()"
                [showCancel]="true" submitLabel="ثبت درخواست" (submitted)="addRequest($event)" (cancelled)="formOpen.set(false)"
              />
            </div>
          } @else {
            <button type="button" class="btn btn-secondary mt-3" (click)="formOpen.set(true)">ثبت درخواست موجه‌سازی</button>
          }
        }
      </section>
    } @else {
      <p class="text-center text-sm text-slate-500">{{ error() || 'در حال بارگذاری…' }}</p>
    }

    @if (attachFor(); as a) { <app-attendance-attachments [type]="a.type" [targetId]="a.id" [canEdit]="canRecord" (closed)="attachFor.set(null)" /> }
  `,
})
export class StudentAttendanceTabComponent implements OnInit {
  private api = inject(AttendanceService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  student = input.required<Student>();

  fa = faDigits;
  labels = DAILY_LABELS;
  channels = CHANNEL_LABELS;
  badge = dailyBadgeClass;
  pc = percentBadge;
  requestFields = REQUEST_FIELDS;

  data = signal<{ summary: any; records: AttendanceRecord[]; requests: AbsenceRequest[] } | null>(null);
  error = signal('');
  attachFor = signal<{ type: 'record' | 'request'; id: number } | null>(null);
  formOpen = signal(false);
  saving = signal(false);
  errors = signal<Record<string, string[]>>({});
  generalError = signal('');

  get canRecord(): boolean {
    return this.auth.can('attendance.record|attendance.manage');
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.history(this.student().id).subscribe({
      next: (d) => this.data.set(d),
      error: (e: HttpErrorResponse) => this.error.set(e.status === 403 ? 'دسترسی به حضور و غیاب این دانش‌آموز مجاز نیست.' : 'دریافت اطلاعات انجام نشد.'),
    });
  }

  addRequest(value: Record<string, any>): void {
    this.errors.set({});
    this.generalError.set('');
    this.saving.set(true);
    this.api.createRequest({ ...value, student_id: this.student().id }).subscribe({
      next: () => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.toast.success('درخواست ثبت شد.');
        this.load();
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        if (e.status === 422 && e.error?.errors) this.errors.set(e.error.errors);
        else this.generalError.set(e.error?.message ?? 'ثبت انجام نشد.');
      },
    });
  }

  removeRequest(q: AbsenceRequest): void {
    if (!confirm('این درخواست حذف شود؟')) return;
    this.api.deleteRequest(q.id).subscribe({
      next: () => this.load(),
      error: () => this.toast.error('حذف انجام نشد.'),
    });
  }
}
