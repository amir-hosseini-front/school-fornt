import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { PlatformService, Row } from './platform.service';

function fmt(v: string | null): string {
  if (!v) return '';
  const d = new Date(String(v).replace(' ', 'T') + 'Z');
  return isNaN(d.getTime()) ? '' : new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium', timeStyle: 'short' }).format(d);
}

/** اعلان‌ها و ترجیحات اعلان من */
@Component({
  selector: 'app-notifications-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-3xl space-y-4">
      <h1 class="text-xl font-bold">اعلان‌ها</h1>

      <div class="card p-5">
        <h2 class="mb-3 font-bold">تنظیم اعلان‌ها</h2>
        <div class="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <label class="flex items-center gap-2"><input type="checkbox" [(ngModel)]="prefs['in_app']" name="pIn" (change)="savePrefs()" /> درون‌برنامه (زنگوله)</label>
          <label class="flex items-center gap-2"><input type="checkbox" [(ngModel)]="prefs['sms']" name="pSms" (change)="savePrefs()" /> پیامک (برای موضوع‌های مهم مثل امنیت حساب)</label>
          <label class="flex items-center gap-2"><input type="checkbox" [(ngModel)]="prefs['email']" name="pMail" (change)="savePrefs()" /> ایمیل (در صورت فعال بودن ارسال ایمیل)</label>
        </div>
      </div>

      <div class="card overflow-hidden">
        <div class="flex items-center justify-between p-4">
          <h2 class="font-bold">صندوق اعلان‌ها</h2>
          <button type="button" class="btn btn-secondary" (click)="readAll()">همه را خوانده کن</button>
        </div>
        @for (n of rows(); track n['id']) {
          <div class="flex items-start gap-3 border-t border-slate-100 px-4 py-3 dark:border-slate-800">
            <span class="mt-1.5 size-2 shrink-0 rounded-full" [class]="n['read_at'] ? 'bg-slate-300' : 'bg-sky-600'"></span>
            <button type="button" class="flex-1 text-start" (click)="open(n)">
              <div class="text-sm" [class.font-bold]="!n['read_at']">{{ n['title'] }}</div>
              @if (n['body']) { <div class="text-xs leading-6 text-slate-500">{{ n['body'] }}</div> }
              <div class="mt-0.5 text-xs text-slate-400">{{ f(n['created_at']) }}</div>
            </button>
            <button type="button" class="btn btn-ghost px-2 py-1 text-xs" (click)="remove(n)">حذف</button>
          </div>
        } @empty { <div class="border-t border-slate-100 p-10 text-center text-slate-500 dark:border-slate-800">اعلانی ندارید.</div> }
        <div class="flex items-center justify-between border-t border-slate-100 p-3 text-sm dark:border-slate-800">
          <button type="button" class="btn btn-secondary" [disabled]="page() <= 1" (click)="load(page() - 1)">قبلی</button>
          <span class="text-slate-500">صفحهٔ {{ page() }} از {{ last() }}</span>
          <button type="button" class="btn btn-secondary" [disabled]="page() >= last()" (click)="load(page() + 1)">بعدی</button>
        </div>
      </div>
    </div>
  `,
})
export class NotificationsPageComponent {
  private api = inject(PlatformService);
  private toast = inject(ToastService);
  private router = inject(Router);
  f = fmt;
  rows = signal<Row[]>([]);
  page = signal(1);
  last = signal(1);
  prefs: Row = { in_app: true, sms: true, email: false };

  constructor() {
    this.load(1);
    this.api.prefs().subscribe({ next: (p) => (this.prefs = p) });
  }

  load(p: number): void { this.api.notifications({ page: p }).subscribe({ next: (r) => { this.rows.set(r['data']); this.page.set(r['current_page']); this.last.set(r['last_page']); } }); }
  savePrefs(): void { this.api.savePrefs(this.prefs).subscribe({ next: () => this.toast.success('ذخیره شد.') }); }
  readAll(): void { this.api.markAllRead().subscribe({ next: () => this.load(this.page()) }); }
  open(n: Row): void { if (!n['read_at']) this.api.markRead(n['id']).subscribe(); if (n['link']) this.router.navigateByUrl(n['link']); else this.load(this.page()); }
  remove(n: Row): void { this.api.deleteNotification(n['id']).subscribe({ next: () => this.load(this.page()) }); }
}
