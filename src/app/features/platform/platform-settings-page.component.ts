import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { PlatformService, Row } from './platform.service';

/** تنظیمات فایل: سقف حجم، پسوندهای مجاز و مصرف فضا */
@Component({
  selector: 'app-platform-settings-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-3xl space-y-4">
      <h1 class="text-xl font-bold">مدیریت فایل‌ها</h1>
      @if (data(); as d) {
        <div class="card p-5">
          <h2 class="mb-3 font-bold">سیاست آپلود</h2>
          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label class="label">حداکثر حجم هر فایل (مگابایت)</label>
              <input class="input" type="number" min="1" max="200" [(ngModel)]="max" name="maxMb" />
              @if (max > d['php_limit_mb']) { <p class="mt-1 text-xs text-amber-700">سقف PHP سرور {{ d['php_limit_mb'] }} مگابایت است؛ مقدار بالاتر عملاً اثر ندارد (upload_max_filesize و post_max_size).</p> }
            </div>
            <div>
              <label class="label">پسوندهای مجاز (با ویرگول جدا کنید)</label>
              <input class="input" dir="ltr" [(ngModel)]="exts" name="exts" />
            </div>
          </div>
          <p class="mt-3 text-xs text-slate-500">این پسوندها همیشه ممنوع‌اند و با تنظیم مجاز نمی‌شوند: <span dir="ltr">{{ d['blocked_ext'].join(', ') }}</span> (نام‌هایی مثل shell.php.jpg هم رد می‌شود).</p>
          <button type="button" class="btn btn-primary mt-3" (click)="save()">ذخیره</button>
        </div>
        <div class="card p-5">
          <h2 class="mb-2 font-bold">نمایش مبلغ‌ها</h2>
          <select class="input max-w-xs" [(ngModel)]="currency" name="currency" (change)="saveCurrency()">
            <option value="rial">ریال</option>
            <option value="toman">تومان (مبلغ ÷ ۱۰)</option>
          </select>
          <p class="mt-1 text-xs text-slate-500">مبلغ‌ها همیشه به ریال ذخیره می‌شوند؛ این فقط نحوهٔ نمایش در صفحه‌هایی است که از فیلتر «money» استفاده می‌کنند.</p>
        </div>
        <div class="card p-5 text-sm">
          <h2 class="mb-2 font-bold">مصرف فضای ذخیره‌سازی</h2>
          {{ d['usage']['files'] }} فایل — {{ size(d['usage']['bytes']) }}
          <p class="mt-1 text-xs text-slate-500">محاسبه هر ۱۰ دقیقه به‌روز می‌شود. پشتیبان‌ها هم در همین فضا هستند.</p>
        </div>
      }
    </div>
  `,
})
export class PlatformSettingsPageComponent {
  private api = inject(PlatformService);
  private toast = inject(ToastService);
  data = signal<Row | null>(null);
  max = 5;
  exts = '';
  currency = 'rial';

  constructor() {
    this.api.settings().subscribe({ next: (r) => { this.data.set(r); this.max = r['settings']['uploads']['max_mb']; this.exts = r['settings']['uploads']['allowed_ext'].join(', '); this.currency = r['settings']['display']['currency']; } });
  }

  saveCurrency(): void {
    this.api.saveSettings({ uploads: { max_mb: this.max, allowed_ext: this.exts.split(/[,،\s]+/).map((x) => x.replace('.', '').trim().toLowerCase()).filter(Boolean) }, display: { currency: this.currency } }).subscribe({ next: () => this.toast.success('ذخیره شد.') });
  }

  size(b: number): string { return b > 1073741824 ? (b / 1073741824).toFixed(2) + ' گیگابایت' : (b / 1048576).toFixed(1) + ' مگابایت'; }

  save(): void {
    const allowed = this.exts.split(/[,،\s]+/).map((x) => x.replace('.', '').trim().toLowerCase()).filter(Boolean);
    this.api.saveSettings({ uploads: { max_mb: this.max, allowed_ext: allowed } }).subscribe({
      next: (r) => { this.toast.success('ذخیره شد.'); this.exts = r['settings']['uploads']['allowed_ext'].join(', '); },
      error: (e) => this.toast.error(e?.error?.message ?? 'خطا در ذخیره.'),
    });
  }
}
