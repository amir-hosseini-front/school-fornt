import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliTimePipe } from '../../shared/jalali.pipe';
import { CATEGORY_LABELS, CHANNEL_LABELS, KIND_LABELS, STATUS_LABELS, extractError } from './comms.models';
import { CommsService } from './comms.service';

/** تاریخچه پیام‌های ارسالی با فیلتر و جستجو در آرشیو */
@Component({
  selector: 'app-broadcasts',
  standalone: true,
  imports: [FormsModule, RouterLink, JalaliTimePipe],
  template: `
    <div class="mx-auto max-w-5xl">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-xl font-bold">پیام‌های ارسالی</h1>
        <a routerLink="/comms/compose" class="btn btn-primary">ارسال پیام یا اطلاعیه</a>
      </div>

      <div class="mb-3 flex flex-wrap gap-2">
        <input type="search" class="input w-56" placeholder="جستجو در عنوان و متن" aria-label="جستجو" [ngModel]="q()" (ngModelChange)="q.set($event)" (keyup.enter)="reload()" />
        <select class="input w-auto" aria-label="نوع" [ngModel]="kind()" (ngModelChange)="kind.set($event); reload()">
          <option value="">همه انواع</option>
          @for (k of kindKeys; track k) { <option [value]="k">{{ kinds[k] }}</option> }
        </select>
        <select class="input w-auto" aria-label="دسته" [ngModel]="category()" (ngModelChange)="category.set($event); reload()">
          <option value="">همه دسته‌ها</option>
          @for (c of catKeys; track c) { <option [value]="c">{{ cats[c] }}</option> }
        </select>
        <select class="input w-auto" aria-label="وضعیت" [ngModel]="status()" (ngModelChange)="status.set($event); reload()">
          <option value="">همه وضعیت‌ها</option>
          @for (s of ['draft', 'scheduled', 'sent', 'cancelled']; track s) { <option [value]="s">{{ statuses[s] }}</option> }
        </select>
      </div>

      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[44rem] text-sm">
            <caption class="sr-only">فهرست پیام‌های ارسالی</caption>
            <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th scope="col" class="px-4 py-3 text-start font-medium">عنوان</th>
                <th scope="col" class="px-4 py-3 text-start font-medium">نوع / دسته</th>
                <th scope="col" class="px-4 py-3 text-start font-medium">وضعیت</th>
                <th scope="col" class="px-4 py-3 text-start font-medium">گیرنده / خوانده / تأیید</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (b of rows(); track b.id) {
                <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td class="px-4 py-3" data-label="عنوان"><a [routerLink]="['/comms/broadcasts', b.id]" class="font-medium hover:text-brand-700 dark:hover:text-brand-400">{{ b.title }}</a>
                    <span class="block text-xs text-slate-500">{{ b.created_at | jalaliTime }}</span></td>
                  <td class="px-4 py-3" data-label="نوع / دسته">{{ kinds[b.kind] }} · {{ cats[b.category] }}</td>
                  <td class="px-4 py-3" data-label="وضعیت">{{ statuses[b.status] }}@if (b.status === 'scheduled') { <span class="block text-xs text-slate-500">{{ b.scheduled_at | jalaliTime }}</span> }</td>
                  <td class="px-4 py-3" data-label="آمار">{{ fa(b.recipients_count) }} / {{ fa(b.read_count) }}@if (b.requires_ack) { / {{ fa(b.ack_count) }} }</td>
                </tr>
              } @empty {
                <tr><td colspan="4" class="px-4 py-10 text-center text-slate-500">پیامی پیدا نشد.</td></tr>
              }
            </tbody>
          </table>
        </div>
        @if (lastPage() > 1) {
          <div class="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm dark:border-slate-800">
            <span class="text-slate-500">صفحه {{ fa(page()) }} از {{ fa(lastPage()) }}</span>
            <span class="flex gap-2">
              <button type="button" class="btn btn-secondary" [disabled]="page() <= 1" (click)="go(page() - 1)">قبلی</button>
              <button type="button" class="btn btn-secondary" [disabled]="page() >= lastPage()" (click)="go(page() + 1)">بعدی</button>
            </span>
          </div>
        }
      </div>
    </div>
  `,
})
export class BroadcastsComponent implements OnInit {
  private api = inject(CommsService);
  private toast = inject(ToastService);

  fa = faDigits;
  kinds = KIND_LABELS;
  cats = CATEGORY_LABELS;
  statuses = STATUS_LABELS;
  kindKeys = Object.keys(KIND_LABELS);
  catKeys = Object.keys(CATEGORY_LABELS);

  rows = signal<any[]>([]);
  page = signal(1);
  lastPage = signal(1);
  q = signal('');
  kind = signal('');
  category = signal('');
  status = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.broadcasts({ page: this.page(), q: this.q().trim(), kind: this.kind(), category: this.category(), status: this.status() }).subscribe({
      next: (r) => {
        this.rows.set(r.data);
        this.lastPage.set(r.last_page);
      },
      error: () => this.toast.error('دریافت پیام‌ها انجام نشد.'),
    });
  }

  reload(): void {
    this.page.set(1);
    this.load();
  }

  go(p: number): void {
    this.page.set(p);
    this.load();
  }
}

/** جزئیات یک پیام: وضعیت ارسال هر گیرنده/کانال، خواندن و تأیید دریافت */
@Component({
  selector: 'app-broadcast-detail',
  standalone: true,
  imports: [RouterLink, JalaliTimePipe],
  template: `
    <div class="mx-auto max-w-4xl">
      <a routerLink="/comms" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← پیام‌های ارسالی</a>
      @if (d(); as r) {
        <h1 class="mb-1 mt-2 text-xl font-bold">{{ r.broadcast.title }}</h1>
        <p class="mb-3 text-sm text-slate-500">{{ kinds[r.broadcast.kind] }} · {{ cats[r.broadcast.category] }} · {{ statuses[r.broadcast.status] }}
          @if (r.broadcast.status === 'scheduled') { · ارسال در {{ r.broadcast.scheduled_at | jalaliTime }} }
          @if (r.broadcast.sent_at) { · {{ r.broadcast.sent_at | jalaliTime }} }</p>
        <p class="card mb-4 whitespace-pre-line p-4 text-sm">{{ r.broadcast.body }}</p>

        @if (r.broadcast.status === 'draft' || r.broadcast.status === 'scheduled') {
          <div class="mb-4 flex gap-2">
            <button type="button" class="btn btn-primary" [disabled]="busy()" (click)="sendNow()">ارسال همین حالا</button>
            <button type="button" class="btn btn-danger" [disabled]="busy()" (click)="cancel()">لغو</button>
          </div>
        }

        @if (r.broadcast.status === 'sent') {
          <section class="mb-4 grid gap-3 sm:grid-cols-3" aria-label="آمار">
            <div class="card p-4"><span class="block text-xs text-slate-500">گیرنده</span><span class="text-2xl font-bold">{{ fa(r.broadcast.recipients_count) }}</span></div>
            <div class="card p-4"><span class="block text-xs text-slate-500">خوانده‌شده (درون‌برنامه)</span><span class="text-2xl font-bold">{{ fa(r.read) }} از {{ fa(r.inapp) }}</span></div>
            @if (r.broadcast.requires_ack) { <div class="card p-4"><span class="block text-xs text-slate-500">تأیید دریافت</span><span class="text-2xl font-bold">{{ fa(r.acked) }} از {{ fa(r.inapp) }}</span></div> }
          </section>
          <section class="mb-4 text-sm" aria-label="وضعیت کانال‌ها">
            @for (ch of channelKeys(r); track ch) {
              <p><strong>{{ chLabels[ch] }}:</strong> @for (st of statusKeys(r, ch); track st) { {{ statuses[st] || st }}: {{ fa(r.summary[ch][st]) }} · }</p>
            }
          </section>

          <div class="card overflow-hidden">
            <div class="max-h-[28rem] overflow-auto">
              <table class="w-full min-w-[34rem] text-sm">
                <caption class="sr-only">وضعیت تحویل به هر گیرنده</caption>
                <thead class="sticky top-0 border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                  <tr><th scope="col" class="px-3 py-2 text-start font-medium">گیرنده</th><th scope="col" class="px-3 py-2 text-start font-medium">کانال</th><th scope="col" class="px-3 py-2 text-start font-medium">وضعیت</th><th scope="col" class="px-3 py-2 text-start font-medium">خوانده / تأیید</th></tr>
                </thead>
                <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                  @for (x of r.deliveries; track x.id) {
                    <tr>
                      <td class="px-3 py-2">{{ x.recipient_name }}</td>
                      <td class="px-3 py-2">{{ chLabels[x.channel] }}</td>
                      <td class="px-3 py-2">{{ statuses[x.status] || x.status }}@if (x.note) { <span class="block text-xs text-slate-500">{{ x.note }}</span> }</td>
                      <td class="px-3 py-2">@if (x.channel === 'inapp') { {{ x.read_at ? 'خوانده' : '—' }}@if (x.acked_at) { · تأیید شد } }</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        }
      } @else {
        <p class="mt-6 text-center text-slate-500">{{ error() || 'در حال بارگذاری…' }}</p>
      }
    </div>
  `,
})
export class BroadcastDetailComponent implements OnInit {
  private api = inject(CommsService);
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);

  fa = faDigits;
  kinds = KIND_LABELS;
  cats = CATEGORY_LABELS;
  statuses = STATUS_LABELS;
  chLabels = CHANNEL_LABELS;
  id = Number(this.route.snapshot.paramMap.get('id'));
  d = signal<any>(null);
  busy = signal(false);
  error = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.broadcast(this.id).subscribe({ next: (r) => this.d.set(r), error: (e) => this.error.set(extractError(e, 'این پیام پیدا نشد.')) });
  }

  channelKeys(r: any): string[] {
    return Object.keys(r.summary ?? {});
  }

  statusKeys(r: any, ch: string): string[] {
    return Object.keys(r.summary[ch] ?? {});
  }

  sendNow(): void {
    this.busy.set(true);
    this.api.sendBroadcast(this.id).subscribe({
      next: (r) => {
        this.busy.set(false);
        this.toast.success(`برای ${faDigits(r.recipients)} گیرنده ارسال شد.`);
        this.load();
      },
      error: (e) => {
        this.busy.set(false);
        this.toast.error(extractError(e, 'ارسال انجام نشد.'));
      },
    });
  }

  cancel(): void {
    if (!confirm('این پیام لغو شود؟')) return;
    this.api.cancelBroadcast(this.id).subscribe({ next: () => this.load(), error: (e) => this.toast.error(extractError(e, 'لغو انجام نشد.')) });
  }
}
