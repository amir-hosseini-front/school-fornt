import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon.component';
import { faDigits } from '../../shared/jalali';
import { JalaliTimePipe } from '../../shared/jalali.pipe';
import { Homework } from './homework.models';
import { HomeworkService } from './homework.service';

@Component({
  selector: 'app-homework-list',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent, JalaliTimePipe],
  template: `
    <div class="mx-auto max-w-5xl">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-xl font-bold">تکالیف</h1>
        @if (canRecord) { <a routerLink="/homework/new" class="btn btn-primary"><app-icon name="plus" [size]="18" /> تکلیف جدید</a> }
      </div>

      <select class="input mb-4 w-auto" aria-label="زمان" [ngModel]="when()" (ngModelChange)="when.set($event); reload()">
        <option value="">همه</option><option value="upcoming">در جریان (مهلت نگذشته)</option><option value="past">گذشته</option>
      </select>

      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[40rem] text-sm">
            <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">تکلیف</th>
                <th class="px-4 py-3 text-start font-medium">کلاس / درس</th>
                <th class="px-4 py-3 text-start font-medium">مهلت</th>
                <th class="px-4 py-3 text-start font-medium">تحویل‌شده</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (h of rows(); track h.id) {
                <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td class="px-4 py-3" data-label="تکلیف">
                    <a [routerLink]="['/homework', h.id]" class="font-medium hover:text-brand-700 dark:hover:text-brand-400">{{ h.title }}</a>
                    @if (h.kind === 'quiz') { <span class="badge ms-2">چندگزینه‌ای</span> }
                    @if (h.recurrence !== 'none') { <span class="badge ms-1">تکرارشونده</span> }
                  </td>
                  <td class="px-4 py-3" data-label="کلاس / درس">{{ h.classroom?.name }} — {{ h.subject?.name }}@if (manager()) { <span class="block text-xs text-slate-500">{{ h.staff?.full_name }}</span> }</td>
                  <td class="px-4 py-3" data-label="مهلت">{{ h.due_at | jalaliTime }}</td>
                  <td class="px-4 py-3" data-label="تحویل‌شده">{{ fa(h.submitted_count ?? 0) }} از {{ fa(h.target_count ?? 0) }}</td>
                </tr>
              } @empty {
                <tr><td colspan="4" class="px-4 py-12 text-center text-slate-500">@if (loading()) { در حال بارگذاری… } @else { تکلیفی ثبت نشده است. }</td></tr>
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
export class HomeworkListComponent implements OnInit {
  private api = inject(HomeworkService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  fa = faDigits;
  rows = signal<Homework[]>([]);
  loading = signal(false);
  page = signal(1);
  lastPage = signal(1);
  when = signal('');

  get canRecord(): boolean {
    return this.auth.can('homework.record|homework.manage');
  }

  manager(): boolean {
    return this.auth.can('homework.manage');
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.api.list({ page: this.page(), when: this.when() }).subscribe({
      next: (r) => {
        this.rows.set(r.data);
        this.lastPage.set(r.last_page);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت فهرست انجام نشد.');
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
}
