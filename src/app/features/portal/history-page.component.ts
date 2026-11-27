import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliTimePipe } from '../../shared/jalali.pipe';
import { ChildPickerComponent } from './child-picker.component';
import { HistoryRow, statusBadge } from './portal.models';
import { PortalService } from './portal.service';
import { PortalStore } from './portal.store';

/** سوابق ارتباط با مدرسه: پیام‌ها، گفتگوها، جلسات، درخواست‌ها و رضایت‌نامه‌ها */
@Component({
  selector: 'app-portal-history',
  standalone: true,
  imports: [FormsModule, JalaliTimePipe, ChildPickerComponent],
  template: `
    <div class="mx-auto max-w-3xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">سوابق ارتباط با مدرسه</h1>
          <p class="mt-1 text-sm text-slate-500">همه پیام‌ها، جلسات، درخواست‌ها و رضایت‌نامه‌ها در یک جا</p>
        </div>
        <div class="flex items-center gap-2">
          <select class="input w-40" [ngModel]="kind()" (ngModelChange)="setKind($event)">
            <option value="">همه</option>
            <option value="message">پیام و اطلاعیه</option>
            <option value="thread">گفتگو</option>
            <option value="meeting">جلسه ملاقات</option>
            <option value="request">درخواست</option>
            <option value="consent">رضایت‌نامه</option>
          </select>
          <app-child-picker />
        </div>
      </div>

      @if (loading()) {
        <p class="card p-10 text-center text-slate-500">در حال بارگذاری…</p>
      } @else {
        <ol class="relative space-y-3 border-s border-slate-200 ps-4 dark:border-slate-800">
          @for (r of rows(); track $index) {
            <li class="relative">
              <span class="absolute -start-[1.35rem] top-2 size-2.5 rounded-full bg-brand-600"></span>
              <div class="card p-3">
                <div class="flex flex-wrap items-start justify-between gap-2">
                  <div class="min-w-0">
                    <p class="text-sm font-medium">
                      <span class="badge me-1">{{ kindLabel(r.kind) }}</span>
                      {{ r.title }}
                    </p>
                    @if (r.body) { <p class="mt-1 text-sm text-slate-600 dark:text-slate-400">{{ r.body }}</p> }
                    @if (r.meta) { <p class="mt-1 text-xs text-slate-500">{{ r.meta }}</p> }
                  </div>
                  <div class="text-end">
                    <p class="text-xs text-slate-500">{{ r.at | jalaliTime }}</p>
                    @if (r.status) { <span [class]="badge(r.status)">{{ statusLabel(r.status) }}</span> }
                  </div>
                </div>
              </div>
            </li>
          } @empty {
            <li class="text-sm text-slate-500">سابقه‌ای برای نمایش نیست.</li>
          }
        </ol>
      }
    </div>
  `,
})
export class PortalHistoryComponent {
  store = inject(PortalStore);
  private api = inject(PortalService);
  private toast = inject(ToastService);

  fa = faDigits;
  badge = statusBadge;

  rows = signal<HistoryRow[]>([]);
  loading = signal(true);
  kind = signal('');

  constructor() {
    effect(() => {
      const id = this.store.current()?.id;
      if (id) this.load();
    });
    this.store.load();
  }

  setKind(value: string): void {
    this.kind.set(value);
    this.load();
  }

  kindLabel(kind: string): string {
    return { message: 'پیام', thread: 'گفتگو', meeting: 'جلسه', request: 'درخواست', consent: 'رضایت‌نامه' }[kind] ?? kind;
  }

  statusLabel(status: string): string {
    return {
      read: 'خوانده‌شده', unread: 'خوانده‌نشده',
      approved: 'تأیید', rejected: 'رد', pending: 'در انتظار', canceled: 'لغو',
      booked: 'رزرو شده', done: 'برگزار شده',
    }[status] ?? status;
  }

  private load(): void {
    this.loading.set(true);
    const params: Record<string, string> = {};
    const id = this.store.current()?.id;
    if (id) params['student_id'] = String(id);
    if (this.kind()) params['kind'] = this.kind();

    this.api.history(params).subscribe({
      next: (r) => {
        this.rows.set(r.data);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت سوابق انجام نشد.');
      },
    });
  }
}
