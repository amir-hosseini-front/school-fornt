import { Component, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { OfflineService } from '../../core/offline.service';

/** نوار وضعیت اتصال و صف آفلاین (بالای محتوای اصلی) */
@Component({
  selector: 'app-offline-banner',
  standalone: true,
  imports: [RouterLink],
  template: `
    @if (!off.online()) {
      <div class="mb-4 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200" role="status">
        اتصال اینترنت قطع است. صفحه‌های بارگذاری‌شده کار می‌کنند و ثبت حضور و غیاب، نمرات و دفتر کلاسی روی دستگاه ذخیره و بعداً ارسال می‌شود.
        @if (off.pending()) { <b> ({{ off.pending() }} مورد در صف)</b> }
      </div>
    } @else if (off.pending() || off.failed()) {
      <div class="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-sky-300 bg-sky-50 px-3 py-2 text-sm text-sky-900 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200" role="status">
        @if (off.pending()) { <span>{{ off.pending() }} مورد آفلاین در انتظار ارسال است.</span> }
        @if (off.failed()) { <span class="text-red-700 dark:text-red-300">{{ off.failed() }} مورد پذیرفته نشد.</span> }
        <button type="button" class="btn btn-secondary px-2 py-1" [disabled]="off.syncing()" (click)="off.flush()">{{ off.syncing() ? 'در حال ارسال…' : 'همگام‌سازی' }}</button>
        <a routerLink="/platform/sync" class="text-sky-700 underline dark:text-sky-300">جزئیات</a>
      </div>
    }
  `,
})
export class OfflineBannerComponent {
  off = inject(OfflineService);
  private auth = inject(AuthService);

  constructor() {
    // بعد از شناخته‌شدن کاربر، صف او ارسال شود
    effect(() => { if (this.auth.user()) this.off.flush(); });
  }
}
