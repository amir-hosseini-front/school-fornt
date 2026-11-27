import { Component, inject } from '@angular/core';
import { OfflineService } from '../../core/offline.service';

/** صف ثبت‌های آفلاین: ارسال دوباره یا حذف موردهای ناموفق */
@Component({
  selector: 'app-sync-page',
  standalone: true,
  template: `
    <div class="mx-auto max-w-3xl space-y-4">
      <div class="flex items-end justify-between">
        <div>
          <h1 class="text-xl font-bold">همگام‌سازی آفلاین</h1>
          <p class="mt-1 text-sm text-slate-500">وقتی اینترنت قطع است، حضور و غیاب، نمرات و دفتر کلاسی روی همین دستگاه ذخیره می‌شود و با اتصال دوباره خودکار ارسال می‌شود.</p>
        </div>
        <button type="button" class="btn btn-primary" [disabled]="off.syncing() || !off.online()" (click)="off.flush()">همگام‌سازی اکنون</button>
      </div>
      <div class="card overflow-hidden">
        @for (i of off.mine(); track i.id) {
          <div class="flex flex-wrap items-center gap-3 border-b border-slate-100 px-4 py-3 last:border-0 dark:border-slate-800">
            <span class="badge" [class]="i.status === 'failed' ? 'badge badge-danger' : 'badge badge-warn'">{{ i.status === 'failed' ? 'ناموفق' : 'در انتظار' }}</span>
            <div class="min-w-0 flex-1">
              <div class="text-sm font-medium">{{ i.label }}</div>
              <div class="text-xs text-slate-500">{{ date(i.createdAt) }}</div>
              @if (i.error) { <div class="text-xs text-red-600">{{ i.error }}</div> }
            </div>
            @if (i.status === 'failed') { <button type="button" class="btn btn-secondary px-2 py-1" (click)="off.retry(i.id)">تلاش دوباره</button> }
            <button type="button" class="btn btn-danger px-2 py-1" (click)="discard(i.id)">حذف</button>
          </div>
        } @empty { <div class="p-10 text-center text-slate-500">موردی در صف نیست.</div> }
      </div>
      <p class="text-xs text-slate-500">«ناموفق» یعنی سرور آن را نپذیرفت (مثلاً مجوز یا اعتبارسنجی). همان فرم را دوباره و آنلاین ثبت کنید و مورد قدیمی را حذف کنید.</p>
    </div>
  `,
})
export class SyncPageComponent {
  off = inject(OfflineService);
  date(t: number): string { return new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(t)); }
  discard(id: string): void { if (confirm('این مورد ذخیره‌شده برای همیشه حذف شود؟ اطلاعات آن ارسال نخواهد شد.')) this.off.discard(id); }
}
