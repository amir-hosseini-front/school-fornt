import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { faDigits, EVENT_LABELS, Row, SEVERITY_BADGE, SEVERITY_LABELS, fmtDateTime } from './security.models';
import { SecurityService } from './security.service';

/** نمای کلی امنیت: آمار، چک‌لیست سلامت و رویدادهای اخیر */
@Component({
  selector: 'app-security-dashboard',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="mx-auto max-w-6xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">امنیت و دسترسی</h1>
          <p class="mt-1 text-sm text-slate-500">وضعیت امنیتی سامانه، ورودها و هشدارها.</p>
        </div>
        <button type="button" class="btn btn-secondary" (click)="load()">به‌روزرسانی</button>
      </div>

      @if (data(); as d) {
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          @for (c of cards(d['stats']); track c.label) {
            <div class="card p-4">
              <div class="text-xs text-slate-500">{{ c.label }}</div>
              <div class="mt-1 text-2xl font-bold" [class.text-red-600]="c.bad">{{ c.value }}</div>
            </div>
          }
        </div>

        <div class="mt-4 grid gap-4 lg:grid-cols-3">
          <div class="card p-4 lg:col-span-2">
            <h2 class="mb-3 font-bold">چک‌لیست سلامت امنیتی</h2>
            <ul class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (c of d['checks']; track c['key']) {
                <li class="flex items-start gap-3 py-2.5">
                  <span class="mt-0.5" [class]="chip(c['status'])">{{ c['status'] === 'ok' ? 'سالم' : c['status'] === 'warn' ? 'هشدار' : 'مشکل' }}</span>
                  <div>
                    <div class="text-sm font-medium">{{ c['title'] }}</div>
                    <div class="text-xs text-slate-500">{{ c['detail'] }}</div>
                  </div>
                </li>
              }
            </ul>
          </div>

          <div class="space-y-4">
            <div class="card p-4">
              <h2 class="mb-3 font-bold">ورودهای ۷ روز اخیر</h2>
              <div class="flex h-28 items-end gap-2">
                @for (x of d['stats']['logins_by_day']; track x['date']) {
                  <div class="flex flex-1 flex-col items-center justify-end gap-0.5" [title]="x['date'] + ' — موفق: ' + x['success'] + ' | ناموفق: ' + x['failed']">
                    <div class="w-full rounded-t bg-red-400" [style.height.px]="h(x['failed'], d['stats']['logins_by_day'])"></div>
                    <div class="w-full rounded-t bg-emerald-500" [style.height.px]="h(x['success'], d['stats']['logins_by_day'])"></div>
                  </div>
                }
              </div>
              <div class="mt-2 flex gap-3 text-xs text-slate-500"><span><i class="inline-block h-2 w-2 rounded-sm bg-emerald-500"></i> موفق</span><span><i class="inline-block h-2 w-2 rounded-sm bg-red-400"></i> ناموفق</span></div>
            </div>

            <div class="card p-4">
              <h2 class="mb-3 font-bold">هشدارهای اخیر</h2>
              @for (e of d['stats']['recent_events']; track e['id']) {
                <div class="border-b border-slate-100 py-2 text-sm last:border-0 dark:border-slate-800">
                  <span [class]="sevBadge[e['severity']]">{{ sev[e['severity']] }}</span>
                  {{ ev[e['event']] || e['event'] }}
                  <div class="text-xs text-slate-500">{{ e['user_name'] || '—' }} · {{ dt(e['created_at']) }}</div>
                </div>
              } @empty { <p class="text-sm text-slate-500">هشداری ثبت نشده است.</p> }
              @if (auth.can('security.logs')) { <a routerLink="/security/logs" class="mt-2 block text-sm text-sky-600">همهٔ رویدادها ←</a> }
            </div>
          </div>
        </div>
      } @else {
        <div class="card p-10 text-center text-slate-500">در حال بارگذاری…</div>
      }
    </div>
  `,
})
export class SecurityDashboardComponent {
  private api = inject(SecurityService);
  auth = inject(AuthService);
  data = signal<Row | null>(null);
  ev = EVENT_LABELS;
  sev = SEVERITY_LABELS;
  sevBadge = SEVERITY_BADGE;
  dt = fmtDateTime;

  constructor() {
    this.load();
  }

  load(): void {
    this.api.dashboard().subscribe({ next: (r) => this.data.set(r) });
  }

  cards(s: Row): { label: string; value: string; bad?: boolean }[] {
    return [
      { label: 'نشست‌های فعال', value: faDigits(s['active_sessions']) },
      { label: 'ورود ناموفق ۲۴ ساعت اخیر', value: faDigits(s['failed_24h']), bad: s['failed_24h'] > 20 },
      { label: 'حساب‌های قفل‌شده', value: faDigits(s['locked_now']), bad: s['locked_now'] > 0 },
      { label: 'ورود مشکوک ۷ روز اخیر', value: faDigits(s['suspicious_7d']), bad: s['suspicious_7d'] > 0 },
      { label: 'کاربران با دومرحله‌ای', value: faDigits(s['users_2fa']) + ' از ' + faDigits(s['users_total']) },
    ];
  }

  chip(status: string): string {
    return status === 'ok' ? 'badge badge-ok' : status === 'warn' ? 'badge badge-warn' : 'badge badge-danger';
  }

  h(v: number, all: Row[]): number {
    const max = Math.max(1, ...all.map((x) => Math.max(x['success'], x['failed'])));
    return v ? Math.max(3, Math.round((v / max) * 56)) : 0;
  }
}
