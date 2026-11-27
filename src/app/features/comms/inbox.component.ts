import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliTimePipe } from '../../shared/jalali.pipe';
import { CATEGORY_LABELS, KIND_LABELS, extractError } from './comms.models';
import { CommsService } from './comms.service';

type Tab = 'broadcasts' | 'threads' | 'surveys';

/** صندوق پیام: اطلاعیه‌ها (با تأیید دریافت)، گفتگوها و نظرسنجی‌ها */
@Component({
  selector: 'app-inbox',
  standalone: true,
  imports: [FormsModule, RouterLink, JalaliTimePipe],
  template: `
    <div class="mx-auto max-w-3xl">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-xl font-bold">صندوق پیام</h1>
        <div class="flex gap-2">
          <a routerLink="/comms/threads/new" class="btn btn-primary">گفتگوی جدید</a>
          <a routerLink="/comms/tickets" class="btn btn-secondary">تیکت‌ها{{ s()?.open_tickets ? ' (' + fa(s()?.open_tickets) + ')' : '' }}</a>
        </div>
      </div>

      <div class="mb-4 flex gap-1 border-b border-slate-200 dark:border-slate-800" role="tablist" aria-label="بخش‌های صندوق پیام">
        @for (t of tabs; track t.key) {
          <button type="button" role="tab" class="-mb-px border-b-2 px-4 py-2 text-sm font-medium"
            [class.border-brand-600]="tab() === t.key" [class.text-brand-700]="tab() === t.key" [class.border-transparent]="tab() !== t.key"
            [attr.aria-selected]="tab() === t.key" (click)="setTab(t.key)">
            {{ t.label }}@if (count(t.key)) { <span class="badge ms-1 bg-brand-100 text-brand-800">{{ fa(count(t.key)) }}</span> }
          </button>
        }
      </div>

      @if (tab() === 'broadcasts') {
        <div class="mb-3 flex flex-wrap items-center gap-3">
          <input type="search" class="input w-56" placeholder="جستجو در پیام‌ها" aria-label="جستجو" [ngModel]="q()" (ngModelChange)="q.set($event)" (keyup.enter)="loadBroadcasts()" />
          <label class="flex items-center gap-2 text-sm"><input type="checkbox" class="size-4 accent-brand-600" [ngModel]="unread()" (ngModelChange)="unread.set($event); loadBroadcasts()" /> فقط خوانده‌نشده</label>
          <label class="flex items-center gap-2 text-sm"><input type="checkbox" class="size-4 accent-brand-600" [ngModel]="needsAck()" (ngModelChange)="needsAck.set($event); loadBroadcasts()" /> نیازمند تأیید</label>
        </div>
        <ul class="space-y-3">
          @for (m of items(); track m.id) {
            <li class="card p-4" [class.border-brand-400]="!m.read_at">
              <div class="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span><span class="badge">{{ kinds[m.kind] }}</span> <span class="badge">{{ cats[m.category] }}</span></span>
                <span>{{ m.created_at | jalaliTime }}</span>
              </div>
              <h2 class="font-bold">{{ m.title }}</h2>
              <p class="mt-1 whitespace-pre-line text-sm">{{ m.body }}</p>
              <div class="mt-3 flex flex-wrap items-center gap-2">
                @if (m.requires_ack && !m.acked_at) {
                  <button type="button" class="btn btn-primary" (click)="ack(m)">تأیید دریافت</button>
                } @else if (m.acked_at) {
                  <span class="badge bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">دریافت تأیید شد</span>
                }
                @if (!m.read_at && !(m.requires_ack && !m.acked_at)) {
                  <button type="button" class="btn btn-ghost px-2 py-1 text-xs" (click)="markRead(m)">علامت‌گذاری به‌عنوان خوانده‌شده</button>
                }
              </div>
            </li>
          } @empty {
            <li class="card px-4 py-10 text-center text-slate-500">پیامی وجود ندارد.</li>
          }
        </ul>
      }

      @if (tab() === 'threads') {
        <ul class="space-y-2">
          @for (t of threads(); track t.id) {
            <li>
              <a [routerLink]="['/comms/threads', t.id]" class="card block p-3 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                <span class="flex items-center justify-between gap-2">
                  <span class="font-bold" [class.text-brand-700]="t.unread">{{ t.subject }}@if (t.unread) { <span class="badge ms-2 bg-brand-100 text-brand-800">جدید</span> }</span>
                  <span class="text-xs text-slate-500">{{ t.last_message_at | jalaliTime }}</span>
                </span>
                <span class="block text-xs text-slate-500">با {{ t.peers || '—' }}</span>
                <span class="block truncate text-sm">{{ t.preview }}</span>
              </a>
            </li>
          } @empty {
            <li class="card px-4 py-10 text-center text-slate-500">گفتگویی وجود ندارد.</li>
          }
        </ul>
      }

      @if (tab() === 'surveys') {
        <ul class="space-y-2">
          @for (sv of surveys(); track sv.id) {
            <li class="card flex flex-wrap items-center justify-between gap-2 p-3">
              <span>
                <span class="font-bold">{{ sv.title }}</span>
                <span class="block text-xs text-slate-500">{{ sv.anonymous ? 'ناشناس' : 'با نام' }}{{ sv.status === 'closed' ? ' · بسته شده' : '' }}</span>
              </span>
              @if (sv.responded) { <span class="badge bg-emerald-100 text-emerald-800">پاسخ داده‌اید</span> }
              @else if (sv.status === 'open') { <a [routerLink]="['/comms/surveys', sv.id]" class="btn btn-primary">شرکت در نظرسنجی</a> }
            </li>
          } @empty {
            <li class="card px-4 py-10 text-center text-slate-500">نظرسنجی‌ای برای شما وجود ندارد.</li>
          }
        </ul>
      }
    </div>
  `,
})
export class InboxComponent implements OnInit {
  private api = inject(CommsService);
  private toast = inject(ToastService);
  private auth = inject(AuthService);

  fa = faDigits;
  kinds = KIND_LABELS;
  cats = CATEGORY_LABELS;
  tabs: { key: Tab; label: string }[] = [
    { key: 'broadcasts', label: 'اطلاعیه‌ها' },
    { key: 'threads', label: 'گفتگوها' },
    { key: 'surveys', label: 'نظرسنجی‌ها' },
  ];
  tab = signal<Tab>('broadcasts');
  s = signal<any>(null);
  items = signal<any[]>([]);
  threads = signal<any[]>([]);
  surveys = signal<any[]>([]);
  q = signal('');
  unread = signal(false);
  needsAck = signal(false);

  ngOnInit(): void {
    this.refreshSummary();
    this.loadBroadcasts();
    this.api.threads({}).subscribe({ next: (r) => this.threads.set(r.data), error: () => {} });
    this.api.mySurveys().subscribe({ next: (r) => this.surveys.set(r.data), error: () => {} });
  }

  count(t: Tab): number {
    const s = this.s();
    if (!s) return 0;
    return t === 'broadcasts' ? s.unread_broadcasts : t === 'threads' ? s.unread_threads : s.open_surveys;
  }

  setTab(t: Tab): void {
    this.tab.set(t);
  }

  refreshSummary(): void {
    this.api.summary().subscribe({ next: (r) => this.s.set(r), error: () => {} });
  }

  loadBroadcasts(): void {
    this.api.inbox({ q: this.q().trim(), unread: this.unread(), needs_ack: this.needsAck() }).subscribe({
      next: (r) => this.items.set(r.data),
      error: () => this.toast.error('دریافت پیام‌ها انجام نشد.'),
    });
  }

  markRead(m: any): void {
    this.api.markRead(m.id).subscribe({
      next: () => {
        m.read_at = new Date().toISOString();
        this.refreshSummary();
      },
      error: (e) => this.toast.error(extractError(e, 'انجام نشد.')),
    });
  }

  ack(m: any): void {
    this.api.ack(m.id).subscribe({
      next: () => {
        m.acked_at = new Date().toISOString();
        m.read_at = m.read_at ?? m.acked_at;
        this.toast.success('دریافت اطلاعیه تأیید شد.');
        this.refreshSummary();
      },
      error: (e) => this.toast.error(extractError(e, 'تأیید انجام نشد.')),
    });
  }
}
