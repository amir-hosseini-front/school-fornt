import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon.component';
import { faDigits } from '../../shared/jalali';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { ClassSession } from './classbook.models';
import { ClassbookService } from './classbook.service';
import { OfflineService } from './offline.service';

@Component({
  selector: 'app-sessions-home',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent, JalaliPipe],
  template: `
    <div class="mx-auto max-w-5xl">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-xl font-bold">دفتر کلاسی</h1>
        @if (canRecord) {
          <a routerLink="/classbook/sessions/new" class="btn btn-primary"><app-icon name="plus" [size]="18" /> ثبت جلسه جدید</a>
        }
      </div>

      @if (offline.mine().length) {
        <section class="card mb-4 border-amber-300 p-4 dark:border-amber-800" aria-labelledby="pending-title">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 id="pending-title" class="font-bold">{{ fa(offline.mine().length) }} جلسه در انتظار ارسال</h2>
            <button type="button" class="btn btn-secondary" [disabled]="offline.syncing() || !offline.online()" (click)="offline.sync()">
              {{ offline.syncing() ? 'در حال ارسال…' : 'همگام‌سازی اکنون' }}
            </button>
          </div>
          @if (!offline.online()) { <p class="mt-1 text-xs text-slate-500">اینترنت قطع است؛ با برگشت اینترنت خودکار ارسال می‌شود.</p> }
          <ul class="mt-3 divide-y divide-slate-100 text-sm dark:divide-slate-800">
            @for (p of offline.mine(); track p.id) {
              <li class="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  {{ p.label }}
                  @if (p.error) { <span class="block text-xs text-red-600 dark:text-red-400">{{ p.error }}</span> }
                </span>
                <span class="flex gap-1">
                  @if (p.error) { <button type="button" class="btn btn-ghost px-2 py-1" (click)="offline.retry(p.id)">تلاش دوباره</button> }
                  <button type="button" class="btn btn-danger px-2 py-1" (click)="discard(p.id)">حذف</button>
                </span>
              </li>
            }
          </ul>
        </section>
      }

      <div class="mb-4 flex flex-wrap gap-3">
        <select class="input w-auto" aria-label="وضعیت جلسه" [ngModel]="status()" (ngModelChange)="status.set($event); reload()">
          <option value="">همه جلسه‌ها</option>
          <option value="held">برگزارشده</option>
          <option value="not_held">برگزارنشده</option>
        </select>
      </div>

      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[40rem] text-sm">
            <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">تاریخ</th>
                <th class="px-4 py-3 text-start font-medium">کلاس / درس</th>
                <th class="px-4 py-3 text-start font-medium">موضوع</th>
                <th class="px-4 py-3 text-start font-medium">حضور</th>
                <th class="px-4 py-3 text-start font-medium">وضعیت</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (s of rows(); track s.id) {
                <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td data-label="تاریخ" class="px-4 py-3">
                    <a [routerLink]="['/classbook/sessions', s.id]" class="font-medium hover:text-brand-700 dark:hover:text-brand-400">{{ s.session_date | jalali }}</a>
                    @if (s.start_time) { <span class="block text-xs text-slate-500">{{ s.start_time }}{{ s.end_time ? ' – ' + s.end_time : '' }}</span> }
                  </td>
                  <td data-label="کلاس / درس" class="px-4 py-3">
                    {{ s.classroom?.name }} — {{ s.subject?.name }}
                    @if (isManager()) { <span class="block text-xs text-slate-500">{{ s.staff?.full_name }}</span> }
                  </td>
                  <td data-label="موضوع" class="px-4 py-3">{{ s.status === 'held' ? s.topic : s.not_held_reason }}</td>
                  <td data-label="حضور" class="px-4 py-3 text-xs">
                    @if (s.status === 'held') { حاضر {{ fa(s.present_count ?? 0) }} · غایب {{ fa(s.absent_count ?? 0) }} @if (s.late_count) { · تأخیر {{ fa(s.late_count) }} } } @else { — }
                  </td>
                  <td data-label="وضعیت" class="px-4 py-3">
                    <span [class]="s.status === 'held' ? 'badge badge-ok' : 'badge bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300'">{{ s.status === 'held' ? 'برگزار شد' : 'برگزار نشد' }}</span>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="5" class="px-4 py-12 text-center text-slate-500">
                  @if (loading()) { در حال بارگذاری… }
                  @else if (!online()) { اینترنت قطع است؛ فهرست جلسات فقط آنلاین نمایش داده می‌شود. جلسه جدید را می‌توانید ثبت کنید. }
                  @else { هنوز جلسه‌ای ثبت نشده است. }
                </td></tr>
              }
            </tbody>
          </table>
        </div>

        @if (lastPage() > 1) {
          <div class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-sm dark:border-slate-800">
            <span class="text-slate-500">صفحه {{ fa(page()) }} از {{ fa(lastPage()) }}</span>
            <div class="flex gap-2">
              <button type="button" class="btn btn-secondary" [disabled]="page() <= 1" (click)="go(page() - 1)">قبلی</button>
              <button type="button" class="btn btn-secondary" [disabled]="page() >= lastPage()" (click)="go(page() + 1)">بعدی</button>
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class SessionsHomeComponent implements OnInit {
  private api = inject(ClassbookService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  offline = inject(OfflineService);

  fa = faDigits;
  online = this.offline.online;

  rows = signal<ClassSession[]>([]);
  loading = signal(false);
  page = signal(1);
  lastPage = signal(1);
  status = signal('');

  get canRecord(): boolean {
    return this.auth.can('classbook.record|classbook.manage');
  }

  isManager(): boolean {
    return this.auth.can('classbook.manage');
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.api.sessions({ page: this.page(), status: this.status() }).subscribe({
      next: (r) => {
        this.rows.set(r.data);
        this.lastPage.set(r.last_page);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        if (navigator.onLine) this.toast.error('دریافت فهرست انجام نشد.');
      },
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

  discard(id: string): void {
    if (confirm('این جلسه ذخیره‌شده در دستگاه حذف شود؟ ارسال نشده و از بین می‌رود.')) this.offline.remove(id);
  }
}
