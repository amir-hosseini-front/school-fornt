import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { PrefCategory, PrefsPayload } from './portal.models';
import { PortalService } from './portal.service';

/** تنظیمات اعلان: انتخاب دسته و کانال دریافت (درون‌برنامه، پیامک، ایمیل) */
@Component({
  selector: 'app-notification-settings',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-3xl">
      <h1 class="text-xl font-bold">تنظیمات اعلان</h1>
      <p class="mt-1 mb-4 text-sm text-slate-500">
        مشخص کنید کدام دسته از اعلان‌ها را از کدام کانال دریافت کنید. این تنظیمات برای همه فرزندان شما اعمال می‌شود.
      </p>

      @if (loading()) {
        <p class="card p-10 text-center text-slate-500">در حال بارگذاری…</p>
      } @else if (data(); as d) {
        <div class="card overflow-hidden">
          <table class="rtable w-full text-sm">
            <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">دسته اعلان</th>
                <th class="px-4 py-3 text-center font-medium">درون‌برنامه</th>
                <th class="px-4 py-3 text-center font-medium">پیامک</th>
                <th class="px-4 py-3 text-center font-medium">ایمیل</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (c of d.categories; track c.key) {
                <tr>
                  <td class="px-4 py-3" data-label="دسته">{{ c.label }}</td>
                  <td class="px-4 py-3 text-center" data-label="درون‌برنامه">
                    <input type="checkbox" [name]="'inapp-' + c.key" [(ngModel)]="c.inapp" />
                  </td>
                  <td class="px-4 py-3 text-center" data-label="پیامک">
                    <input type="checkbox" [name]="'sms-' + c.key" [(ngModel)]="c.sms" [disabled]="d.school ? !d.school.sms_enabled : false" />
                  </td>
                  <td class="px-4 py-3 text-center" data-label="ایمیل">
                    <input type="checkbox" [name]="'email-' + c.key" [(ngModel)]="c.email" [disabled]="d.school ? !d.school.email_enabled : false" />
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        @if (d.school; as s) {
          <div class="card mt-4 p-4 text-sm">
            <h2 class="mb-2 font-bold">قواعد مدرسه</h2>
            <ul class="space-y-1 text-slate-600 dark:text-slate-400">
              <li>ساعات ارسال پیامک و ایمیل: از {{ s.quiet_end }} تا {{ s.quiet_start }}؛ خارج از این بازه ارسال به تعویق می‌افتد.</li>
              <li>اعلان‌های فوری از محدودیت ساعت معاف‌اند{{ s.urgent_bypass ? '' : ' (در حال حاضر معاف نیستند)' }}.</li>
              <li>ارسال پیامک {{ s.sms_enabled ? 'فعال' : 'غیرفعال' }} و ایمیل {{ s.email_enabled ? 'فعال' : 'غیرفعال' }} است.</li>
            </ul>
          </div>
        }

        <div class="mt-4 flex items-center gap-2">
          <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="save()">ذخیره تنظیمات</button>
          <span class="text-xs text-slate-500">اعلان‌های فوری مدرسه همیشه ارسال می‌شوند.</span>
        </div>
      }
    </div>
  `,
})
export class NotificationSettingsComponent {
  private api = inject(PortalService);
  private toast = inject(ToastService);

  fa = faDigits;

  data = signal<PrefsPayload | null>(null);
  loading = signal(true);
  saving = signal(false);

  constructor() {
    this.api.prefs().subscribe({
      next: (d) => {
        this.data.set(d);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت تنظیمات انجام نشد.');
      },
    });
  }

  save(): void {
    const d = this.data();
    if (!d) return;

    const items: Record<string, { inapp: boolean; sms: boolean; email: boolean }> = {};
    for (const c of d.categories as PrefCategory[]) {
      items[c.key] = { inapp: c.inapp, sms: c.sms, email: c.email };
    }

    this.saving.set(true);
    this.api.savePrefs(items).subscribe({
      next: () => {
        this.toast.success('تنظیمات اعلان ذخیره شد.');
        this.saving.set(false);
      },
      error: () => {
        this.saving.set(false);
        this.toast.error('ذخیره تنظیمات انجام نشد.');
      },
    });
  }
}
