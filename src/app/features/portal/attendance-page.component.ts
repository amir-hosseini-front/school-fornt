import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliDateInputComponent } from '../../shared/jalali-date-input.component';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { ChildPickerComponent } from './child-picker.component';
import { ATTENDANCE_LABELS, AttendancePayload, REQUEST_STATUS_LABELS, statusBadge } from './portal.models';
import { PortalService } from './portal.service';
import { PortalStore } from './portal.store';

/** حضور و غیاب دانش‌آموز + ثبت درخواست موجه‌سازی توسط والدین */
@Component({
  selector: 'app-portal-attendance',
  standalone: true,
  imports: [FormsModule, JalaliPipe, JalaliDateInputComponent, ChildPickerComponent],
  template: `
    <div class="mx-auto max-w-5xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">حضور و غیاب</h1>
          <p class="mt-1 text-sm text-slate-500">رکوردهای ۶۰ روز گذشته و درخواست‌های موجه‌سازی</p>
        </div>
        <app-child-picker />
      </div>

      @if (loading()) {
        <p class="card p-10 text-center text-slate-500">در حال بارگذاری…</p>
      } @else if (data(); as d) {
        <div class="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div class="card p-4">
            <p class="text-xs text-slate-500">درصد حضور</p>
            <p class="mt-1 text-2xl font-bold">{{ d.summary.rate !== null ? fa(d.summary.rate) + '٪' : '—' }}</p>
          </div>
          <div class="card p-4">
            <p class="text-xs text-slate-500">حاضر / تأخیر</p>
            <p class="mt-1 text-2xl font-bold">{{ fa(d.summary.present) }} <span class="text-sm font-normal text-slate-500">/ {{ fa(d.summary.late) }}</span></p>
          </div>
          <div class="card p-4">
            <p class="text-xs text-slate-500">غیبت موجه</p>
            <p class="mt-1 text-2xl font-bold">{{ fa(d.summary.excused) }}</p>
          </div>
          <div class="card p-4">
            <p class="text-xs text-slate-500">غیبت غیرموجه</p>
            <p class="mt-1 text-2xl font-bold text-red-600">{{ fa(d.summary.unexcused) }}</p>
          </div>
        </div>

        @if (canRequest()) {
          <div class="card mb-4 p-4">
            <h2 class="mb-3 font-bold">ثبت درخواست موجه‌سازی غیبت</h2>
            <div class="grid gap-3 sm:grid-cols-2">
              <div>
                <label class="label">از تاریخ</label>
                <app-jalali-date-input [(ngModel)]="form.from_date" name="from" />
              </div>
              <div>
                <label class="label">تا تاریخ</label>
                <app-jalali-date-input [(ngModel)]="form.to_date" name="to" />
              </div>
            </div>
            <label class="label mt-3">علت</label>
            <textarea class="input" rows="2" [(ngModel)]="form.reason" name="reason" placeholder="مثلاً: مراجعه به پزشک"></textarea>
            <div class="mt-3 flex items-center gap-2">
              <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="submitRequest()">ارسال درخواست</button>
              <span class="text-xs text-slate-500">درخواست برای بررسی به مدرسه ارسال می‌شود.</span>
            </div>
          </div>
        }

        <div class="card mb-4 overflow-hidden">
          <h2 class="border-b border-slate-200 px-4 py-3 font-bold dark:border-slate-800">درخواست‌های موجه‌سازی</h2>
          <div class="overflow-x-auto">
            <table class="rtable w-full min-w-[36rem] text-sm">
              <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
                <tr>
                  <th class="px-4 py-3 text-start font-medium">بازه</th>
                  <th class="px-4 py-3 text-start font-medium">علت</th>
                  <th class="px-4 py-3 text-start font-medium">وضعیت</th>
                  <th class="px-4 py-3 text-start font-medium">پاسخ مدرسه</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                @for (r of d.requests; track r.id) {
                  <tr>
                    <td class="px-4 py-3" data-label="بازه">{{ r.from_date | jalali }}@if (r.to_date !== r.from_date) { تا {{ r.to_date | jalali }}}</td>
                    <td class="px-4 py-3 text-slate-600 dark:text-slate-400" data-label="علت">{{ r.reason }}</td>
                    <td class="px-4 py-3" data-label="وضعیت"><span [class]="badge(r.status)">{{ statusLabels[r.status] || r.status }}</span></td>
                    <td class="px-4 py-3 text-slate-600 dark:text-slate-400" data-label="پاسخ">{{ r.decision_note || '—' }}</td>
                  </tr>
                } @empty {
                  <tr><td colspan="4" class="px-4 py-8 text-center text-slate-500">درخواستی ثبت نشده است.</td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <div class="card overflow-hidden">
          <h2 class="border-b border-slate-200 px-4 py-3 font-bold dark:border-slate-800">رکوردهای حضور</h2>
          <div class="max-h-[28rem] overflow-auto">
            <table class="rtable w-full min-w-[36rem] text-sm">
              <thead class="sticky top-0 bg-slate-50 text-slate-600 dark:bg-slate-900 dark:text-slate-400">
                <tr>
                  <th class="px-4 py-3 text-start font-medium">تاریخ</th>
                  <th class="px-4 py-3 text-start font-medium">وضعیت</th>
                  <th class="px-4 py-3 text-start font-medium">ورود / خروج</th>
                  <th class="px-4 py-3 text-start font-medium">توضیح</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                @for (r of d.records; track r.date) {
                  <tr>
                    <td class="px-4 py-3" data-label="تاریخ">{{ r.date | jalali }}</td>
                    <td class="px-4 py-3" data-label="وضعیت">
                      <span [class]="badge(r.status)">{{ attLabels[r.status] }}</span>
                      @if (r.early_leave) { <span class="badge ms-1">خروج زودهنگام</span> }
                    </td>
                    <td class="px-4 py-3 text-slate-500" data-label="ورود/خروج">
                      {{ r.arrival_time || '—' }} / {{ r.departure_time || '—' }}
                      @if (r.late_minutes) { <span class="text-xs">({{ fa(r.late_minutes) }} دقیقه تأخیر)</span> }
                    </td>
                    <td class="px-4 py-3 text-slate-600 dark:text-slate-400" data-label="توضیح">{{ r.reason || '—' }}</td>
                  </tr>
                } @empty {
                  <tr><td colspan="4" class="px-4 py-8 text-center text-slate-500">رکوردی در این بازه نیست.</td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    </div>
  `,
})
export class PortalAttendanceComponent {
  store = inject(PortalStore);
  private api = inject(PortalService);
  private toast = inject(ToastService);
  private auth = inject(AuthService);

  fa = faDigits;
  badge = statusBadge;
  attLabels = ATTENDANCE_LABELS;
  statusLabels = REQUEST_STATUS_LABELS;

  data = signal<AttendancePayload | null>(null);
  loading = signal(true);
  saving = signal(false);

  form = { from_date: null as string | null, to_date: null as string | null, reason: '' };

  constructor() {
    effect(() => {
      const id = this.store.current()?.id;
      if (id) this.load(id);
    });
    this.store.load();
  }

  canRequest(): boolean {
    return this.auth.can('portal.request');
  }

  private load(id: number): void {
    this.loading.set(true);
    this.api.attendance(id).subscribe({
      next: (d) => {
        this.data.set(d);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت حضور و غیاب انجام نشد.');
      },
    });
  }

  submitRequest(): void {
    const id = this.store.current()?.id;
    if (!id) return;
    if (!this.form.from_date || !this.form.to_date) {
      this.toast.error('تاریخ شروع و پایان را انتخاب کنید.');
      return;
    }
    if (!this.form.reason.trim()) {
      this.toast.error('علت غیبت را بنویسید.');
      return;
    }

    this.saving.set(true);
    this.api.absenceRequest(id, {
      from_date: this.form.from_date,
      to_date: this.form.to_date,
      reason: this.form.reason.trim(),
    }).subscribe({
      next: () => {
        this.toast.success('درخواست ثبت شد و برای بررسی به مدرسه ارسال شد.');
        this.saving.set(false);
        this.form = { from_date: null, to_date: null, reason: '' };
        this.load(id);
      },
      error: (e) => {
        this.saving.set(false);
        this.toast.error(e?.error?.message ?? 'ثبت درخواست انجام نشد.');
      },
    });
  }
}
