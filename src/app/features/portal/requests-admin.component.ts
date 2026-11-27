import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliPipe, JalaliTimePipe } from '../../shared/jalali.pipe';
import { PortalRequestRow, REQUEST_STATUS_LABELS, REQUEST_TYPE_LABELS, statusBadge } from './portal.models';
import { PortalService } from './portal.service';

/** بررسی درخواست‌های والدین (گواهی/مرخصی/ملاقات) توسط مدیر یا معاون */
@Component({
  selector: 'app-requests-admin',
  standalone: true,
  imports: [FormsModule, JalaliPipe, JalaliTimePipe],
  template: `
    <div class="mx-auto max-w-5xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">درخواست‌های والدین</h1>
          <p class="mt-1 text-sm text-slate-500">تأیید یا رد درخواست گواهی، مرخصی و ملاقات</p>
        </div>
        <div class="flex items-center gap-2">
          <select class="input w-40" [ngModel]="status()" (ngModelChange)="setStatus($event)">
            <option value="">همه</option>
            <option value="pending">در انتظار</option>
            <option value="approved">تأیید شده</option>
            <option value="rejected">رد شده</option>
            <option value="canceled">لغو شده</option>
          </select>
        </div>
      </div>

      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[48rem] text-sm">
            <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">دانش‌آموز</th>
                <th class="px-4 py-3 text-start font-medium">نوع / موضوع</th>
                <th class="px-4 py-3 text-start font-medium">زمان درخواستی</th>
                <th class="px-4 py-3 text-start font-medium">ثبت</th>
                <th class="px-4 py-3 text-start font-medium">وضعیت</th>
                <th class="px-4 py-3"><span class="sr-only">عملیات</span></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (r of rows(); track r.id) {
                <tr>
                  <td class="px-4 py-3" data-label="دانش‌آموز">
                    <p class="font-medium">{{ name(r) }}</p>
                    <p class="text-xs text-slate-500">{{ r.student?.student_code }}</p>
                  </td>
                  <td class="px-4 py-3" data-label="موضوع">
                    <p><span class="badge">{{ types[r.type] }}</span> {{ r.subject }}</p>
                    @if (r.body) { <p class="mt-1 text-xs text-slate-500">{{ r.body }}</p> }
                  </td>
                  <td class="px-4 py-3 text-slate-500" data-label="زمان">
                    @if (r.type === 'leave' && r.from_date) { {{ r.from_date | jalali }} تا {{ r.to_date | jalali }} }
                    @else if (r.type === 'meeting' && r.preferred_at) { {{ r.preferred_at | jalaliTime }} }
                    @else { — }
                  </td>
                  <td class="px-4 py-3 text-slate-500" data-label="ثبت">{{ r.created_at | jalaliTime }}</td>
                  <td class="px-4 py-3" data-label="وضعیت">
                    <span [class]="badge(r.status)">{{ statusLabels[r.status] }}</span>
                    @if (r.decision_note) { <p class="mt-1 text-xs text-slate-500">{{ r.decision_note }}</p> }
                  </td>
                  <td class="px-4 py-2" data-label="">
                    @if (r.status === 'pending') {
                      <div class="flex justify-end gap-1">
                        <button type="button" class="btn btn-secondary px-2 py-1" (click)="decide(r, 'approved')">تأیید</button>
                        <button type="button" class="btn btn-danger px-2 py-1" (click)="decide(r, 'rejected')">رد</button>
                      </div>
                    }
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="px-4 py-10 text-center text-slate-500">@if (loading()) { در حال بارگذاری… } @else { درخواستی با این فیلتر نیست. }</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class RequestsAdminComponent {
  private api = inject(PortalService);
  private toast = inject(ToastService);

  fa = faDigits;
  badge = statusBadge;
  types = REQUEST_TYPE_LABELS;
  statusLabels = REQUEST_STATUS_LABELS;

  rows = signal<PortalRequestRow[]>([]);
  status = signal<string>('pending');
  loading = signal(true);

  constructor() {
    this.load();
  }

  setStatus(value: string): void {
    this.status.set(value);
    this.load();
  }

  name(r: PortalRequestRow): string {
    const s = r.student;
    return s ? (s.full_name || `${s.first_name} ${s.last_name}`) : '—';
  }

  decide(r: PortalRequestRow, decision: 'approved' | 'rejected'): void {
    const note = prompt(decision === 'approved' ? 'توضیح تأیید (اختیاری):' : 'علت رد (اختیاری):') ?? '';
    this.api.decideRequest(r.id, { decision, note: note || null }).subscribe({
      next: () => {
        this.toast.success(decision === 'approved' ? 'درخواست تأیید شد.' : 'درخواست رد شد.');
        this.load();
      },
      error: (e) => this.toast.error(e?.error?.message ?? 'ثبت تصمیم انجام نشد.'),
    });
  }

  private load(): void {
    this.loading.set(true);
    const params: Record<string, string> = { per_page: '50' };
    if (this.status()) params['status'] = this.status();

    this.api.allRequests(params).subscribe({
      next: (r) => {
        this.rows.set(r.data);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت درخواست‌ها انجام نشد.');
      },
    });
  }
}
