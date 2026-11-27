import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { EVENT_LABELS, LOGIN_BADGE, LOGIN_STATUS, Row, SEVERITY_BADGE, SEVERITY_LABELS, errMsg, fmtDateTime } from './security.models';
import { SecurityService } from './security.service';

/** سوابق ورود، رویدادهای امنیتی و فعالیت کاربران */
@Component({
  selector: 'app-logs-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-6xl">
      <h1 class="mb-3 text-xl font-bold">سوابق و رویدادها</h1>
      <div class="mb-3 flex gap-1 border-b border-slate-200 dark:border-slate-700">
        @for (t of tabs; track t.key) {
          <button type="button" class="px-4 py-2 text-sm" [class]="tab() === t.key ? 'border-b-2 border-sky-600 font-bold text-sky-700' : 'text-slate-500'" (click)="setTab(t.key)">{{ t.label }}</button>
        }
      </div>

      <div class="card mb-3 flex flex-wrap items-end gap-3 p-3">
        @if (tab() === 'logins') {
          <div><label class="label">وضعیت</label>
            <select class="input" [(ngModel)]="f['status']" name="fStatus"><option value="">همه</option>@for (s of statusKeys; track s) { <option [value]="s">{{ statuses[s] }}</option> }</select></div>
          <div class="min-w-44 flex-1"><label class="label">کاربر / IP</label><input class="input" [(ngModel)]="f['q']" name="fQ" (keyup.enter)="load(1)" /></div>
        }
        @if (tab() === 'events') {
          <div><label class="label">شدت</label>
            <select class="input" [(ngModel)]="f['severity']" name="fSev"><option value="">همه</option><option value="warning">هشدار</option><option value="critical">بحرانی</option><option value="info">اطلاع</option></select></div>
          <div><label class="label">نوع رویداد (پیشوند)</label><input class="input" dir="ltr" [(ngModel)]="f['event']" name="fEv" placeholder="مثلاً backup" (keyup.enter)="load(1)" /></div>
        }
        <div><label class="label">از تاریخ (میلادی)</label><input class="input" type="date" [(ngModel)]="f['from']" name="fFrom" /></div>
        <div><label class="label">تا تاریخ</label><input class="input" type="date" [(ngModel)]="f['to']" name="fTo" /></div>
        <button type="button" class="btn btn-primary" (click)="load(1)">اعمال</button>
      </div>

      <div class="card overflow-hidden">
        <table class="rtable w-full text-sm">
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            @if (tab() === 'logins') {
              @for (r of rows(); track r['id']) {
                <tr>
                  <td class="px-4 py-2.5" data-label="رویداد"><span [class]="badges[r['status']] || 'badge'">{{ statuses[r['status']] || r['status'] }}</span></td>
                  <td class="px-4 py-2.5" data-label="کاربر">{{ r['user_name'] || r['identifier'] || '—' }}</td>
                  <td class="px-4 py-2.5 text-xs" data-label="دستگاه">{{ r['device'] || '—' }}</td>
                  <td class="px-4 py-2.5 text-xs" data-label="IP" dir="ltr">{{ r['ip'] || '—' }}</td>
                  <td class="px-4 py-2.5 text-xs" data-label="زمان">{{ dt(r['created_at']) }}</td>
                </tr>
              }
            }
            @if (tab() === 'events') {
              @for (r of rows(); track r['id']) {
                <tr>
                  <td class="px-4 py-2.5" data-label="شدت"><span [class]="sevBadge[r['severity']]">{{ sev[r['severity']] }}</span></td>
                  <td class="px-4 py-2.5" data-label="رویداد">{{ ev[r['event']] || r['event'] }}</td>
                  <td class="px-4 py-2.5" data-label="عامل">{{ r['user_name'] || '—' }}</td>
                  <td class="px-4 py-2.5 text-xs text-slate-500" data-label="جزئیات" dir="ltr">{{ short(r['meta']) }}</td>
                  <td class="px-4 py-2.5 text-xs" data-label="زمان">{{ dt(r['created_at']) }}</td>
                </tr>
              }
            }
            @if (tab() === 'activity') {
              @for (r of rows(); track r['id']) {
                <tr>
                  <td class="px-4 py-2.5" data-label="کاربر">{{ r['user_name'] || '—' }}</td>
                  <td class="px-4 py-2.5 text-xs text-slate-500" data-label="جزئیات" dir="ltr">{{ activity(r) }}</td>
                  <td class="px-4 py-2.5 text-xs" data-label="زمان">{{ dt(r['created_at']) }}</td>
                </tr>
              }
            }
            @if (!rows().length) { <tr><td class="px-4 py-10 text-center text-slate-500">{{ tab() === 'activity' && !available() ? 'جدول فعالیت (audit_logs) در این نصب موجود نیست یا قابل جداسازی برای مدرسه نیست.' : 'موردی پیدا نشد.' }}</td></tr> }
          </tbody>
        </table>
      </div>
      <div class="mt-3 flex items-center justify-between text-sm">
        <button type="button" class="btn btn-secondary" [disabled]="page() <= 1" (click)="load(page() - 1)">قبلی</button>
        <span class="text-slate-500">صفحهٔ {{ page() }} از {{ last() }}</span>
        <button type="button" class="btn btn-secondary" [disabled]="page() >= last()" (click)="load(page() + 1)">بعدی</button>
      </div>
    </div>
  `,
})
export class LogsPageComponent {
  private api = inject(SecurityService);
  private toast = inject(ToastService);
  tabs = [{ key: 'logins', label: 'ورود و خروج' }, { key: 'events', label: 'رویدادهای امنیتی' }, { key: 'activity', label: 'فعالیت کاربران' }];
  statuses = LOGIN_STATUS;
  statusKeys = Object.keys(LOGIN_STATUS);
  badges = LOGIN_BADGE;
  ev = EVENT_LABELS;
  sev = SEVERITY_LABELS;
  sevBadge = SEVERITY_BADGE;
  dt = fmtDateTime;

  tab = signal('logins');
  f: Row = {};
  rows = signal<Row[]>([]);
  page = signal(1);
  last = signal(1);
  available = signal(true);

  constructor() { this.load(1); }

  setTab(k: string): void { this.tab.set(k); this.f = {}; this.load(1); }

  load(p: number): void {
    const q = { ...this.f, page: p };
    const req = this.tab() === 'logins' ? this.api.logins(q) : this.tab() === 'events' ? this.api.events(q) : this.api.activity(q);
    req.subscribe({
      next: (r) => { this.rows.set(r['data']); this.page.set(r['current_page'] ?? 1); this.last.set(r['last_page'] ?? 1); this.available.set(r['available'] !== false); },
      error: (e) => this.toast.error(errMsg(e)),
    });
  }

  short(meta: Row | null): string { return meta ? JSON.stringify(meta).slice(0, 120) : ''; }

  activity(r: Row): string {
    const skip = new Set(['id', 'user_id', 'user_name', 'school_id', 'created_at', 'updated_at']);
    return Object.entries(r).filter(([k, v]) => !skip.has(k) && v !== null).map(([k, v]) => k + '=' + (typeof v === 'object' ? JSON.stringify(v) : v)).join(' ').slice(0, 160);
  }
}
