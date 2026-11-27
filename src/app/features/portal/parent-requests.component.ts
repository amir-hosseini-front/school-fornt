import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliDateInputComponent } from '../../shared/jalali-date-input.component';
import { JalaliPipe, JalaliTimePipe } from '../../shared/jalali.pipe';
import { ChildPickerComponent } from './child-picker.component';
import { PortalRequestRow, REQUEST_STATUS_LABELS, REQUEST_TYPE_LABELS, statusBadge } from './portal.models';
import { PortalService } from './portal.service';
import { PortalStore } from './portal.store';

/** ثبت و پیگیری درخواست گواهی، مرخصی و وقت ملاقات توسط والدین */
@Component({
  selector: 'app-parent-requests',
  standalone: true,
  imports: [FormsModule, JalaliPipe, JalaliTimePipe, JalaliDateInputComponent, ChildPickerComponent],
  template: `
    <div class="mx-auto max-w-4xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">درخواست‌های من</h1>
          <p class="mt-1 text-sm text-slate-500">گواهی اشتغال به تحصیل، مرخصی و وقت ملاقات با معلم</p>
        </div>
        <app-child-picker />
      </div>

      <div class="card mb-5 p-4">
        <h2 class="mb-3 font-bold">درخواست جدید</h2>
        <div class="grid gap-3 sm:grid-cols-2">
          <div>
            <label class="label">نوع درخواست</label>
            <select class="input" [(ngModel)]="form.type" name="type">
              <option value="certificate">گواهی اشتغال به تحصیل</option>
              <option value="leave">مرخصی</option>
              <option value="meeting">وقت ملاقات با معلم</option>
            </select>
          </div>
          <div>
            <label class="label">موضوع</label>
            <input class="input" [(ngModel)]="form.subject" name="subject" placeholder="مثلاً: گواهی برای اداره" />
          </div>
        </div>

        @if (form.type === 'leave') {
          <div class="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label class="label">از تاریخ</label>
              <app-jalali-date-input [(ngModel)]="form.from_date" name="from" />
            </div>
            <div>
              <label class="label">تا تاریخ</label>
              <app-jalali-date-input [(ngModel)]="form.to_date" name="to" />
            </div>
          </div>
        }

        @if (form.type === 'meeting') {
          <div class="mt-3 grid gap-3 sm:grid-cols-3">
            <div>
              <label class="label">تاریخ دلخواه</label>
              <app-jalali-date-input [(ngModel)]="form.meeting_date" name="mdate" />
            </div>
            <div>
              <label class="label">ساعت دلخواه</label>
              <input class="input" type="time" [(ngModel)]="form.meeting_time" name="mtime" />
            </div>
          </div>
        }

        <label class="label mt-3">توضیحات</label>
        <textarea class="input" rows="2" [(ngModel)]="form.body" name="body" placeholder="توضیح تکمیلی (اختیاری)"></textarea>

        <div class="mt-3 flex items-center gap-2">
          <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="submit()">ثبت درخواست</button>
          <span class="text-xs text-slate-500">پاسخ مدرسه در همین صفحه و در «سوابق ارتباط» دیده می‌شود.</span>
        </div>
      </div>

      <div class="card overflow-hidden">
        <h2 class="border-b border-slate-200 px-4 py-3 font-bold dark:border-slate-800">درخواست‌های ثبت‌شده</h2>
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[42rem] text-sm">
            <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">نوع</th>
                <th class="px-4 py-3 text-start font-medium">موضوع</th>
                <th class="px-4 py-3 text-start font-medium">تاریخ ثبت</th>
                <th class="px-4 py-3 text-start font-medium">وضعیت</th>
                <th class="px-4 py-3"><span class="sr-only">عملیات</span></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (r of rows(); track r.id) {
                <tr>
                  <td class="px-4 py-3" data-label="نوع"><span class="badge">{{ types[r.type] }}</span></td>
                  <td class="px-4 py-3" data-label="موضوع">
                    <p class="font-medium">{{ r.subject }}</p>
                    @if (r.type === 'leave' && r.from_date) { <p class="text-xs text-slate-500">{{ r.from_date | jalali }} تا {{ r.to_date | jalali }}</p> }
                    @if (r.type === 'meeting' && r.preferred_at) { <p class="text-xs text-slate-500">{{ r.preferred_at | jalaliTime }}</p> }
                    @if (r.decision_note) { <p class="mt-1 text-xs text-slate-600 dark:text-slate-400">پاسخ: {{ r.decision_note }}</p> }
                  </td>
                  <td class="px-4 py-3 text-slate-500" data-label="تاریخ ثبت">{{ r.created_at | jalaliTime }}</td>
                  <td class="px-4 py-3" data-label="وضعیت"><span [class]="badge(r.status)">{{ statusLabels[r.status] }}</span></td>
                  <td class="px-4 py-2" data-label="">
                    @if (r.status === 'pending') {
                      <div class="flex justify-end"><button type="button" class="btn btn-danger px-2 py-1" (click)="cancel(r)">لغو</button></div>
                    }
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="5" class="px-4 py-10 text-center text-slate-500">@if (loading()) { در حال بارگذاری… } @else { درخواستی ثبت نشده است. }</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class ParentRequestsComponent {
  store = inject(PortalStore);
  private api = inject(PortalService);
  private toast = inject(ToastService);

  fa = faDigits;
  badge = statusBadge;
  types = REQUEST_TYPE_LABELS;
  statusLabels = REQUEST_STATUS_LABELS;

  rows = signal<PortalRequestRow[]>([]);
  loading = signal(true);
  saving = signal(false);

  form: {
    type: 'certificate' | 'leave' | 'meeting';
    subject: string;
    body: string;
    from_date: string | null;
    to_date: string | null;
    meeting_date: string | null;
    meeting_time: string;
  } = { type: 'certificate', subject: '', body: '', from_date: null, to_date: null, meeting_date: null, meeting_time: '10:00' };

  constructor() {
    this.load();
  }

  submit(): void {
    const studentId = this.store.current()?.id;
    if (!studentId) {
      this.toast.error('دانش‌آموزی انتخاب نشده است.');
      return;
    }
    if (!this.form.subject.trim()) {
      this.toast.error('موضوع درخواست را بنویسید.');
      return;
    }

    const body: Record<string, unknown> = {
      student_id: studentId,
      type: this.form.type,
      subject: this.form.subject.trim(),
      body: this.form.body.trim() || null,
    };

    if (this.form.type === 'leave') {
      if (!this.form.from_date || !this.form.to_date) {
        this.toast.error('تاریخ شروع و پایان مرخصی را انتخاب کنید.');
        return;
      }
      body['from_date'] = this.form.from_date;
      body['to_date'] = this.form.to_date;
    }

    if (this.form.type === 'meeting') {
      if (!this.form.meeting_date) {
        this.toast.error('تاریخ دلخواه ملاقات را انتخاب کنید.');
        return;
      }
      body['preferred_at'] = `${this.form.meeting_date} ${this.form.meeting_time || '10:00'}:00`;
    }

    this.saving.set(true);
    this.api.createRequest(body).subscribe({
      next: () => {
        this.toast.success('درخواست ثبت شد.');
        this.saving.set(false);
        this.form = { type: 'certificate', subject: '', body: '', from_date: null, to_date: null, meeting_date: null, meeting_time: '10:00' };
        this.load();
      },
      error: (e) => {
        this.saving.set(false);
        this.toast.error(e?.error?.message ?? 'ثبت درخواست انجام نشد.');
      },
    });
  }

  cancel(r: PortalRequestRow): void {
    if (!confirm('این درخواست لغو شود؟')) return;
    this.api.cancelRequest(r.id).subscribe({
      next: () => {
        this.toast.success('درخواست لغو شد.');
        this.load();
      },
      error: (e) => this.toast.error(e?.error?.message ?? 'لغو انجام نشد.'),
    });
  }

  private load(): void {
    this.api.requests().subscribe({
      next: (rows) => {
        this.rows.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت درخواست‌ها انجام نشد.');
      },
    });
  }
}
