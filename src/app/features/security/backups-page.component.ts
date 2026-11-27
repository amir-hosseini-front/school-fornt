import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService as AuthServiceToken } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { faDigits, Row, errMsg, fmtDateTime, triggerDownload } from './security.models';
import { SecurityService } from './security.service';

const KINDS: Record<string, string> = { manual: 'دستی', auto: 'خودکار', pre_restore: 'ایمنی پیش از بازیابی', pre_update: 'پیش از به‌روزرسانی' };

/** پشتیبان‌گیری و بازیابی */
@Component({
  selector: 'app-backups-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-5xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">پشتیبان‌گیری و بازیابی</h1>
          <p class="mt-1 text-sm text-slate-500">پشتیبان‌ها کل پایگاه‌داده را رمزنگاری‌شده (AES-256) ذخیره می‌کنند و بدون «APP_KEY» همین نصب قابل بازیابی نیستند. فایل کلید را جدا نگه دارید. زمان‌بندی خودکار در «تنظیمات».</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn btn-secondary" [disabled]="busy()" (click)="create('pre_update')" title="پیش از نصب نسخهٔ جدید برنامه بزنید؛ اگر مشکلی پیش آمد از همین نسخه بازیابی می‌کنید">پشتیبان پیش از به‌روزرسانی</button>
          <button type="button" class="btn btn-primary" [disabled]="busy()" (click)="create()">{{ busy() ? 'در حال ساخت…' : 'پشتیبان‌گیری اکنون' }}</button>
        </div>
      </div>

      <div class="card overflow-hidden">
        <table class="rtable w-full text-sm">
          <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
            <tr><th class="px-4 py-3 text-start font-medium">پشتیبان</th><th class="px-4 py-3 text-start font-medium">نوع</th><th class="px-4 py-3 text-start font-medium">حجم</th><th class="px-4 py-3 text-start font-medium">جدول / ردیف</th><th class="px-4 py-3 text-start font-medium">زمان</th><th class="px-4 py-3"></th></tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            @for (b of rows(); track b['id']) {
              <tr>
                <td class="px-4 py-3" data-label="پشتیبان"><span class="font-mono text-xs" dir="ltr">#{{ b['id'] }} {{ b['name'] }}</span>
                  @if (b['status'] === 'failed') { <br /><span class="badge badge-danger">ناموفق</span> <span class="text-xs text-red-600">{{ b['error'] }}</span> }
                  @if (b['restored_at']) { <br /><span class="badge badge-warn">بازیابی‌شده: {{ dt(b['restored_at']) }}</span> }</td>
                <td class="px-4 py-3 text-xs" data-label="نوع">{{ kinds[b['kind']] || b['kind'] }}</td>
                <td class="px-4 py-3 text-xs" data-label="حجم">{{ size(b['size']) }}</td>
                <td class="px-4 py-3 text-xs" data-label="جدول / ردیف">{{ fa(b['tables_count']) }} / {{ fa(b['rows_count']) }}</td>
                <td class="px-4 py-3 text-xs" data-label="زمان">{{ dt(b['created_at']) }}</td>
                <td class="px-4 py-2" data-label="">
                  <div class="flex flex-wrap justify-end gap-1">
                    @if (b['status'] === 'ok') {
                      <button type="button" class="btn btn-ghost px-2 py-1" (click)="download(b)">دانلود</button>
                      @if (auth('security.restore')) { <button type="button" class="btn btn-ghost px-2 py-1" (click)="askRestore(b)">بازیابی</button> }
                    }
                    <button type="button" class="btn btn-danger px-2 py-1" (click)="remove(b)">حذف</button>
                  </div>
                </td>
              </tr>
            } @empty { <tr><td colspan="6" class="px-4 py-10 text-center text-slate-500">هنوز پشتیبانی گرفته نشده است.</td></tr> }
          </tbody>
        </table>
      </div>
    </div>

    @if (restoring(); as rb) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card w-full max-w-md p-5">
        <h2 class="mb-2 font-bold text-red-700">بازیابی پایگاه‌داده</h2>
        <p class="text-sm leading-7">همهٔ اطلاعات فعلی با نسخهٔ «{{ rb['name'] }}» ({{ dt(rb['created_at']) }}) <b>جایگزین</b> می‌شود و هر داده‌ای که بعد از آن ثبت شده از بین می‌رود. پیش از شروع یک پشتیبان ایمنی از وضعیت فعلی گرفته می‌شود. ترجیحاً خارج از ساعات کاری انجام دهید.</p>
        <label class="label mt-3">رمز عبور شما</label>
        <input class="input" type="password" [(ngModel)]="rPass" name="rPass" />
        <label class="label mt-3">برای تأیید، عبارت RESTORE را تایپ کنید</label>
        <input class="input" dir="ltr" [(ngModel)]="rConfirm" name="rConfirm" />
        <div class="mt-4 flex justify-end gap-2"><button type="button" class="btn btn-secondary" (click)="restoring.set(null)">انصراف</button><button type="button" class="btn btn-danger" [disabled]="busy() || rConfirm !== 'RESTORE' || !rPass" (click)="restore()">{{ busy() ? 'در حال بازیابی…' : 'بازیابی' }}</button></div>
      </div></div>
    }
  `,
})
export class BackupsPageComponent {
  private api = inject(SecurityService);
  private toast = inject(ToastService);
  private authSvc = inject(AuthServiceToken);
  fa = faDigits;
  dt = fmtDateTime;
  kinds = KINDS;
  rows = signal<Row[]>([]);
  busy = signal(false);
  restoring = signal<Row | null>(null);
  rPass = '';
  rConfirm = '';

  constructor() { this.load(); }

  auth(p: string): boolean { return this.authSvc.can(p); }
  size(n: number): string { return n ? (n / 1048576 >= 1 ? faDigits((n / 1048576).toFixed(1)) + ' MB' : faDigits(Math.max(1, Math.round(n / 1024))) + ' KB') : '—'; }

  load(): void { this.api.backups().subscribe({ next: (r) => this.rows.set(r['data']), error: (e) => this.toast.error(errMsg(e)) }); }

  create(kind: 'manual' | 'pre_update' = 'manual'): void {
    this.busy.set(true);
    this.api.createBackup(kind).subscribe({
      next: () => { this.busy.set(false); this.toast.success('پشتیبان ساخته شد.'); this.load(); },
      error: (e) => { this.busy.set(false); this.toast.error(errMsg(e)); this.load(); },
    });
  }

  download(b: Row): void { this.api.downloadBackup(b['id']).subscribe({ next: (blob) => triggerDownload(blob, b['name']), error: (e) => this.toast.error(errMsg(e)) }); }

  remove(b: Row): void {
    if (!confirm('این پشتیبان برای همیشه حذف شود؟')) return;
    this.api.deleteBackup(b['id']).subscribe({ next: () => { this.toast.success('حذف شد.'); this.load(); }, error: (e) => this.toast.error(errMsg(e)) });
  }

  askRestore(b: Row): void { this.rPass = ''; this.rConfirm = ''; this.restoring.set(b); }

  restore(): void {
    const b = this.restoring()!;
    this.busy.set(true);
    this.api.restoreBackup(b['id'], { password: this.rPass, confirm: this.rConfirm }).subscribe({
      next: (r) => { this.busy.set(false); this.restoring.set(null); alert(r['message']); location.href = '/login'; },
      error: (e) => { this.busy.set(false); this.toast.error(errMsg(e)); },
    });
  }
}
