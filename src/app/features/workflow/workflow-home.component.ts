import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { faDigits } from '../../shared/jalali';
import { JalaliPipe, JalaliTimePipe } from '../../shared/jalali.pipe';
import { Row, WorkflowApi } from './workflow.api';

/** کارتابل من: تأییدهای منتظر من، وظایف، جلسات */
@Component({
  selector: 'app-workflow-home',
  standalone: true,
  imports: [RouterLink, JalaliPipe, JalaliTimePipe],
  template: `
    <div class="mx-auto max-w-6xl">
      <h1 class="mb-4 text-xl font-bold">کارتابل من</h1>
      @if (d(); as d) {
        @if (d['overdue_tasks'] > 0) { <a routerLink="/workflow/tasks" class="mb-3 block rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/30 dark:text-red-200">{{ fa(d['overdue_tasks']) }} وظیفهٔ شما از موعد گذشته است.</a> }
        <div class="grid gap-4 lg:grid-cols-2">
          <div class="card p-4">
            <div class="mb-2 flex items-center justify-between"><h2 class="font-bold">در انتظار تأیید شما ({{ fa(d['inbox'].length) }})</h2><a routerLink="/workflow/requests" class="text-xs text-sky-600">همه</a></div>
            @for (s of d['inbox']; track s['id']) { <a routerLink="/workflow/requests" [queryParams]="{ scope: 'inbox', open: s['id'] }" class="block border-b border-slate-100 py-2 text-sm last:border-0 dark:border-slate-800"><div class="font-medium">{{ s['title'] }}</div><div class="text-xs text-slate-500">{{ s['requester']?.name }} · {{ s['number'] }}</div></a> } @empty { <p class="text-sm text-slate-500">موردی منتظر شما نیست.</p> }
          </div>
          <div class="card p-4">
            <div class="mb-2 flex items-center justify-between"><h2 class="font-bold">وظایف من</h2><a routerLink="/workflow/tasks" class="text-xs text-sky-600">همه</a></div>
            @for (t of d['tasks']; track t['id']) { <div class="flex justify-between border-b border-slate-100 py-2 text-sm last:border-0 dark:border-slate-800"><span>{{ t['title'] }}</span><span class="text-xs text-slate-500">{{ t['due_date'] | jalali }}</span></div> } @empty { <p class="text-sm text-slate-500">وظیفهٔ بازی ندارید.</p> }
          </div>
          <div class="card p-4"><h2 class="mb-2 font-bold">درخواست‌های اخیر من</h2>
            @for (s of d['my_requests']; track s['id']) { <div class="flex justify-between border-b border-slate-100 py-2 text-sm last:border-0 dark:border-slate-800"><span>{{ s['title'] }}</span><span class="badge" [class.badge-ok]="s['status'] === 'approved'" [class.badge-danger]="s['status'] === 'rejected'">{{ s['status'] === 'pending' ? 'در انتظار' : s['status'] === 'approved' ? 'تأیید' : s['status'] === 'rejected' ? 'رد' : 'لغو' }}</span></div> } @empty { <p class="text-sm text-slate-500">درخواستی ندارید.</p> }
            <a routerLink="/workflow/requests" class="mt-2 inline-block text-sm text-sky-600">ثبت درخواست جدید</a></div>
          <div class="card p-4"><h2 class="mb-2 font-bold">جلسات پیش‌رو</h2>
            @for (m of d['meetings']; track m['id']) { <div class="border-b border-slate-100 py-2 text-sm last:border-0 dark:border-slate-800"><div class="font-medium">{{ m['title'] }}</div><div class="text-xs text-slate-500">{{ m['scheduled_at'] | jalaliTime }} · {{ m['location'] }}</div></div> } @empty { <p class="text-sm text-slate-500">جلسه‌ای نیست.</p> }</div>
        </div>
      } @else { <div class="card p-10 text-center text-slate-500">در حال بارگذاری…</div> }
    </div>
  `,
})
export class WorkflowHomeComponent {
  fa = faDigits;
  d = signal<Row | null>(null);
  constructor() { inject(WorkflowApi).get('home').subscribe({ next: (r) => this.d.set(r) }); }
}
