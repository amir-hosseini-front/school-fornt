import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon.component';
import { faDigits } from '../../shared/jalali';
import { JalaliTimePipe } from '../../shared/jalali.pipe';
import { Exam, MODE_LABELS } from './exams.models';
import { ExamsService } from './exams.service';

@Component({
  selector: 'app-exam-list',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent, JalaliTimePipe],
  template: `
    <div class="mx-auto max-w-5xl">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-xl font-bold">آزمون‌های آنلاین</h1>
        <div class="flex gap-2">
          <a routerLink="/exams/bank" class="btn btn-secondary"><app-icon name="layers" [size]="18" /> بانک سؤال</a>
          @if (canRecord) { <a routerLink="/exams/new" class="btn btn-primary"><app-icon name="plus" [size]="18" /> آزمون جدید</a> }
        </div>
      </div>

      <div class="mb-4 flex flex-wrap gap-2">
        <input type="search" class="input w-56" placeholder="جستجوی عنوان" aria-label="جستجوی عنوان" [ngModel]="q()" (ngModelChange)="q.set($event)" (keyup.enter)="reload()" />
        <select class="input w-auto" aria-label="وضعیت" [ngModel]="when()" (ngModelChange)="when.set($event); reload()">
          <option value="">همه</option>
          <option value="open">در حال برگزاری</option>
          <option value="upcoming">آینده</option>
          <option value="past">پایان‌یافته</option>
          <option value="draft">پیش‌نویس (منتشرنشده)</option>
        </select>
        <select class="input w-auto" aria-label="نوع آزمون" [ngModel]="mode()" (ngModelChange)="mode.set($event); reload()">
          <option value="">زمان‌دار و تمرینی</option>
          <option value="timed">زمان‌دار</option>
          <option value="practice">تمرینی</option>
        </select>
      </div>

      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[44rem] text-sm">
            <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">آزمون</th>
                <th class="px-4 py-3 text-start font-medium">کلاس / درس</th>
                <th class="px-4 py-3 text-start font-medium">زمان</th>
                <th class="px-4 py-3 text-start font-medium">سؤال / بارم</th>
                <th class="px-4 py-3 text-start font-medium">شرکت‌کننده</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (e of rows(); track e.id) {
                <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td class="px-4 py-3" data-label="آزمون">
                    <a [routerLink]="['/exams', e.id]" class="font-medium hover:text-brand-700 dark:hover:text-brand-400">{{ e.title }}</a>
                    <span class="badge ms-2">{{ modes[e.mode] }}</span>
                    @if (!e.is_published) { <span class="badge ms-1 bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">پیش‌نویس</span> }
                  </td>
                  <td class="px-4 py-3" data-label="کلاس / درس">{{ e.classroom?.name }} — {{ e.subject?.name }}@if (manager()) { <span class="block text-xs text-slate-500">{{ e.staff?.full_name }}</span> }</td>
                  <td class="px-4 py-3" data-label="زمان">
                    @if (e.starts_at) { {{ e.starts_at | jalaliTime }} } @else { <span class="text-slate-400">بدون زمان‌بندی</span> }
                    @if (e.duration_minutes) { <span class="block text-xs text-slate-500">{{ fa(e.duration_minutes) }} دقیقه</span> }
                  </td>
                  <td class="px-4 py-3" data-label="سؤال / بارم">{{ fa(e.questions_count ?? 0) }} سؤال / {{ fa(e.total_points) }} نمره</td>
                  <td class="px-4 py-3" data-label="شرکت‌کننده">{{ fa(e.attempts_count ?? 0) }} تلاش از {{ fa(e.target_count ?? 0) }} دانش‌آموز</td>
                </tr>
              } @empty {
                <tr><td colspan="5" class="px-4 py-12 text-center text-slate-500">@if (loading()) { در حال بارگذاری… } @else { آزمونی ثبت نشده است. }</td></tr>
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
export class ExamListComponent implements OnInit {
  private api = inject(ExamsService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  fa = faDigits;
  modes = MODE_LABELS;
  rows = signal<Exam[]>([]);
  loading = signal(false);
  page = signal(1);
  lastPage = signal(1);
  q = signal('');
  when = signal('');
  mode = signal('');

  get canRecord(): boolean {
    return this.auth.can('exams.record|exams.manage');
  }

  manager(): boolean {
    return this.auth.can('exams.manage');
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.api.list({ page: this.page(), when: this.when(), mode: this.mode(), q: this.q().trim() }).subscribe({
      next: (r) => {
        this.rows.set(r.data);
        this.lastPage.set(r.last_page);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت فهرست آزمون‌ها انجام نشد.');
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
