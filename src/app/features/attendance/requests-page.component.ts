import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { AttendanceAttachmentsComponent } from './attachments-dialog.component';
import { AbsenceRequest, CHANNEL_LABELS, REQUEST_STATUS_LABELS } from './attendance.models';
import { AttendanceService } from './attendance.service';

@Component({
  selector: 'app-absence-requests',
  standalone: true,
  imports: [FormsModule, RouterLink, JalaliPipe, AttendanceAttachmentsComponent],
  template: `
    <div class="mx-auto max-w-5xl">
      <h1 class="mb-1 text-xl font-bold">درخواست‌های موجه‌سازی غیبت</h1>
      <p class="mb-4 text-sm text-slate-500">درخواست جدید را از «پرونده دانش‌آموز ← حضور و غیاب» ثبت کنید. هنگام ثبت حضور روزانه، دانش‌آموزی که درخواست دارد علامت می‌خورد و می‌توانید غیبتش را موجه کنید.</p>

      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[40rem] text-sm">
            <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">دانش‌آموز</th>
                <th class="px-4 py-3 text-start font-medium">بازه</th>
                <th class="px-4 py-3 text-start font-medium">علت</th>
                <th class="px-4 py-3 text-start font-medium">روش ثبت</th>
                <th class="px-4 py-3"><span class="sr-only">عملیات</span></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (r of rows(); track r.id) {
                <tr>
                  <td class="px-4 py-3" data-label="دانش‌آموز">
                    @if (canOpen()) { <a [routerLink]="['/students', r.student_id]" class="font-medium hover:text-brand-700 dark:hover:text-brand-400">{{ r.student?.full_name }}</a> } @else { <span class="font-medium">{{ r.student?.full_name }}</span> }
                  </td>
                  <td class="px-4 py-3" data-label="بازه">{{ r.from_date | jalali }}@if (r.to_date !== r.from_date) { <span> تا {{ r.to_date | jalali }}</span> }</td>
                  <td class="px-4 py-3 text-slate-600 dark:text-slate-400" data-label="علت">{{ r.reason }}</td>
                  <td class="px-4 py-3" data-label="روش ثبت"><span class="badge">{{ channels[r.channel] }}</span></td>
                  <td class="px-4 py-2" data-label="">
                    <div class="flex justify-end gap-1">
                      <button type="button" class="btn btn-ghost px-2 py-1" (click)="attachFor.set(r.id)">مدارک</button>
                      @if (canRecord) { <button type="button" class="btn btn-danger px-2 py-1" (click)="remove(r)">حذف</button> }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="5" class="px-4 py-10 text-center text-slate-500">@if (loading()) { در حال بارگذاری… } @else { درخواستی ثبت نشده است. }</td></tr>
              }
            </tbody>
          </table>
        </div>

        @if (lastPage() > 1) {
          <div class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-sm dark:border-slate-800">
            <span class="text-slate-500">صفحه {{ fa(page()) }} از {{ fa(lastPage()) }}</span>
            <div class="flex gap-2">
              <button type="button" class="btn btn-secondary" [disabled]="page() <= 1" (click)="go(page() - 1)">قبلی</button>
              <button type="button" class="btn btn-secondary" [disabled]="page() >= lastPage()" (click)="go(page() + 1)">بعدی</button>
            </div>
          </div>
        }
      </div>
    </div>

    @if (attachFor(); as id) { <app-attendance-attachments type="request" [targetId]="id" [canEdit]="canRecord" (closed)="attachFor.set(null)" /> }
  `,
})
export class AbsenceRequestsPageComponent implements OnInit {
  private api = inject(AttendanceService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  fa = faDigits;
  channels = CHANNEL_LABELS;
  statusLabels = REQUEST_STATUS_LABELS;

  rows = signal<AbsenceRequest[]>([]);
  loading = signal(false);
  page = signal(1);
  lastPage = signal(1);
  attachFor = signal<number | null>(null);

  get canRecord(): boolean {
    return this.auth.can('attendance.record|attendance.manage');
  }

  canOpen(): boolean {
    return this.auth.can('students.view|students.manage');
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.api.requests({ page: this.page() }).subscribe({
      next: (r) => {
        this.rows.set(r.data);
        this.lastPage.set(r.last_page);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت فهرست انجام نشد.');
      },
    });
  }

  go(p: number): void {
    this.page.set(p);
    this.load();
  }

  remove(r: AbsenceRequest): void {
    if (!confirm('این درخواست حذف شود؟')) return;
    this.api.deleteRequest(r.id).subscribe({
      next: () => {
        this.toast.success('حذف شد.');
        this.load();
      },
      error: () => this.toast.error('حذف انجام نشد.'),
    });
  }
}
