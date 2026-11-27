import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { PlatformService, Row } from './platform.service';

function fmt(v: string | null): string {
  if (!v) return '—';
  const d = new Date(String(v).replace(' ', 'T') + 'Z');
  return isNaN(d.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium', timeStyle: 'short' }).format(d);
}

/** سلامت سامانه و دفتر خطاهای بک‌اند و مرورگر */
@Component({
  selector: 'app-health-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-5xl">
      <div class="mb-3 flex items-end justify-between">
        <h1 class="text-xl font-bold">سلامت سامانه و خطاها</h1>
        <button type="button" class="btn btn-secondary" (click)="reload()">به‌روزرسانی</button>
      </div>
      <div class="mb-3 flex gap-1 border-b border-slate-200 dark:border-slate-700">
        <button type="button" class="px-4 py-2 text-sm" [class]="tab() === 'health' ? 'border-b-2 border-sky-600 font-bold text-sky-700' : 'text-slate-500'" (click)="tab.set('health')">وضعیت</button>
        <button type="button" class="px-4 py-2 text-sm" [class]="tab() === 'errors' ? 'border-b-2 border-sky-600 font-bold text-sky-700' : 'text-slate-500'" (click)="tab.set('errors'); loadErrors(1)">دفتر خطاها</button>
      </div>

      @if (tab() === 'health' && data(); as d) {
        <div class="grid gap-4 lg:grid-cols-3">
          <div class="card p-4 lg:col-span-2">
            <ul class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (c of d['checks']; track c['key']) {
                <li class="flex items-start gap-3 py-2.5">
                  <span class="mt-0.5" [class]="c['status'] === 'ok' ? 'badge badge-ok' : c['status'] === 'warn' ? 'badge badge-warn' : 'badge badge-danger'">{{ c['status'] === 'ok' ? 'سالم' : c['status'] === 'warn' ? 'هشدار' : 'مشکل' }}</span>
                  <div><div class="text-sm font-medium">{{ c['title'] }}</div><div class="text-xs text-slate-500">{{ c['detail'] }}</div></div>
                </li>
              }
            </ul>
          </div>
          <div class="space-y-4">
            <div class="card p-4 text-sm">
              <h2 class="mb-2 font-bold">خطاهای ۲۴ ساعت</h2>
              <div>بک‌اند: <b>{{ d['errors_24h']['backend'] }}</b></div>
              <div>مرورگر: <b>{{ d['errors_24h']['frontend'] }}</b></div>
            </div>
            <div class="card p-4 text-xs leading-7 text-slate-600 dark:text-slate-400" dir="ltr">
              PHP {{ d['info']['php'] }}<br />Laravel {{ d['info']['laravel'] }}<br />env: {{ d['info']['env'] }}<br />tz: {{ d['info']['timezone'] }}<br />locale: {{ d['info']['locale'] }}
            </div>
          </div>
        </div>
      }

      @if (tab() === 'errors') {
        <div class="card mb-3 flex flex-wrap items-end gap-3 p-3">
          <div><label class="label">منبع</label><select class="input" [(ngModel)]="source" name="eSrc" (change)="loadErrors(1)"><option value="">همه</option><option value="backend">بک‌اند</option><option value="frontend">مرورگر</option></select></div>
          <div class="min-w-48 flex-1"><label class="label">متن</label><input class="input" [(ngModel)]="text" name="eTxt" (keyup.enter)="loadErrors(1)" /></div>
          <button type="button" class="btn btn-primary" (click)="loadErrors(1)">جست‌وجو</button>
          <button type="button" class="btn btn-danger" (click)="clear()">پاک کردن همه</button>
        </div>
        <div class="space-y-2">
          @for (e of errors(); track e['id']) {
            <div class="card p-3">
              <div class="flex flex-wrap items-center gap-2 text-sm">
                <span class="badge" [class.badge-danger]="e['source'] === 'backend'">{{ e['source'] === 'backend' ? 'بک‌اند' : 'مرورگر' }}</span>
                <span class="min-w-0 flex-1 break-words font-medium" dir="auto">{{ e['message'] }}</span>
                @if (e['occurrences'] > 1) { <span class="badge badge-warn">×{{ e['occurrences'] }}</span> }
                <button type="button" class="text-xs text-sky-600" (click)="toggle(e['id'])">{{ openId() === e['id'] ? 'بستن' : 'جزئیات' }}</button>
                <button type="button" class="text-xs text-red-600" (click)="remove(e)">حذف</button>
              </div>
              <div class="mt-1 text-xs text-slate-500">{{ f(e['last_seen_at'] || e['created_at']) }} · {{ e['user_name'] || 'بدون کاربر' }} · <span dir="ltr">{{ e['url'] }}</span></div>
              @if (openId() === e['id'] && e['context']) {
                <pre class="mt-2 max-h-64 overflow-auto rounded-lg bg-slate-100 p-2 text-[11px] leading-5 dark:bg-slate-800" dir="ltr">{{ pretty(e['context']) }}</pre>
              }
            </div>
          } @empty { <div class="card p-10 text-center text-slate-500">خطایی ثبت نشده است.</div> }
        </div>
        <div class="mt-3 flex items-center justify-between text-sm">
          <button type="button" class="btn btn-secondary" [disabled]="page() <= 1" (click)="loadErrors(page() - 1)">قبلی</button>
          <span class="text-slate-500">صفحهٔ {{ page() }} از {{ last() }}</span>
          <button type="button" class="btn btn-secondary" [disabled]="page() >= last()" (click)="loadErrors(page() + 1)">بعدی</button>
        </div>
      }
    </div>
  `,
})
export class HealthPageComponent {
  private api = inject(PlatformService);
  private toast = inject(ToastService);
  f = fmt;
  tab = signal<'health' | 'errors'>('health');
  data = signal<Row | null>(null);
  errors = signal<Row[]>([]);
  page = signal(1);
  last = signal(1);
  openId = signal(0);
  source = '';
  text = '';

  constructor() { this.reload(); }

  reload(): void {
    this.api.health().subscribe({ next: (r) => this.data.set(r) });
    if (this.tab() === 'errors') this.loadErrors(this.page());
  }

  loadErrors(p: number): void {
    this.api.errors({ source: this.source, q: this.text, page: p }).subscribe({ next: (r) => { this.errors.set(r['data']); this.page.set(r['current_page']); this.last.set(r['last_page']); } });
  }

  toggle(id: number): void { this.openId.set(this.openId() === id ? 0 : id); }
  pretty(c: unknown): string { return JSON.stringify(c, null, 2); }
  remove(e: Row): void { this.api.deleteError(e['id']).subscribe({ next: () => this.loadErrors(this.page()) }); }
  clear(): void {
    if (!confirm('همهٔ خطاهای ثبت‌شده پاک شود؟')) return;
    this.api.clearErrors().subscribe({ next: () => { this.toast.success('پاک شد.'); this.loadErrors(1); } });
  }
}
