import { Component, OnInit, inject, signal } from '@angular/core';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { AttendanceService } from './attendance.service';

const STATUS: Record<string, string> = { pending: 'در صف ارسال', sent: 'ارسال شد', failed: 'ناموفق' };

@Component({
  selector: 'app-attendance-notifications',
  standalone: true,
  imports: [JalaliPipe],
  template: `
    <div class="mx-auto max-w-5xl">
      <h1 class="mb-1 text-xl font-bold">اعلان‌های غیبت و تأخیر برای والدین</h1>
      <p class="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
        اعلان‌ها هنگام ثبت غیبت غیرموجه، تأخیر یا خروج زودهنگام برای والدینِ دارای «دریافت پیامک» صف می‌شوند. ارسال واقعی پیامک بعد از اتصال درگاه پیامک (ماژول پیام‌رسانی) انجام می‌شود؛ تا آن زمان در وضعیت «در صف ارسال» می‌مانند.
      </p>

      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[40rem] text-sm">
            <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">گیرنده</th>
                <th class="px-4 py-3 text-start font-medium">متن</th>
                <th class="px-4 py-3 text-start font-medium">تاریخ</th>
                <th class="px-4 py-3 text-start font-medium">وضعیت</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (n of rows(); track n.id) {
                <tr>
                  <td class="px-4 py-3" data-label="گیرنده">{{ n.recipient_name }}<span class="block text-xs text-slate-500" dir="ltr">{{ n.recipient_mobile }}</span></td>
                  <td class="px-4 py-3" data-label="متن">{{ n.body }}</td>
                  <td class="px-4 py-3" data-label="تاریخ">{{ n.created_at | jalali }}</td>
                  <td class="px-4 py-3" data-label="وضعیت"><span class="badge">{{ status[n.status] ?? n.status }}</span></td>
                </tr>
              } @empty {
                <tr><td colspan="4" class="px-4 py-10 text-center text-slate-500">@if (loading()) { در حال بارگذاری… } @else { اعلانی ثبت نشده است. }</td></tr>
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
  `,
})
export class NotificationsPageComponent implements OnInit {
  private api = inject(AttendanceService);
  private toast = inject(ToastService);

  fa = faDigits;
  status = STATUS;
  rows = signal<any[]>([]);
  loading = signal(false);
  page = signal(1);
  lastPage = signal(1);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.api.notifications({ page: this.page() }).subscribe({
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
}
