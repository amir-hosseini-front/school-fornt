import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon.component';
import { faDigits } from '../../shared/jalali';
import { SavedFiltersComponent } from '../platform/saved-filters.component';
import { StudentAvatarComponent } from '../students/student-avatar.component';
import { EMPLOYMENT_LABELS, STATUS_LABELS, STATUS_OPTIONS, Staff, TYPE_LABELS, TYPE_OPTIONS, staffStatusClass } from './staff.models';
import { StaffService } from './staff.service';

@Component({
  selector: 'app-staff-list',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent, StudentAvatarComponent, SavedFiltersComponent],
  template: `
    <div class="mx-auto max-w-6xl">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-xl font-bold">معلمان و کارکنان</h1>
        @if (canManage) {
          <a routerLink="/staff/new" class="btn btn-primary"><app-icon name="plus" [size]="18" /> کارمند جدید</a>
        }
      </div>

      <app-saved-filters class="mb-3 block" scope="staff" [current]="filterState()" (apply)="applyFilters($event)" />
      <div class="mb-4 grid gap-3 sm:grid-cols-3">
        <div class="relative">
          <span class="pointer-events-none absolute inset-y-0 start-3 flex items-center text-slate-400"><app-icon name="search" [size]="18" /></span>
          <input type="search" class="input ps-10" placeholder="نام، کد پرسنلی، کد ملی یا موبایل" aria-label="جست‌وجو" [value]="search()" (input)="onSearch($any($event.target).value)" />
        </div>
        <select class="input" aria-label="نوع کارمند" [ngModel]="type()" (ngModelChange)="type.set($event); reload()">
          <option value="">همه انواع</option>
          @for (o of typeOptions; track o.value) { <option [value]="o.value">{{ o.label }}</option> }
        </select>
        <select class="input" aria-label="وضعیت" [ngModel]="status()" (ngModelChange)="status.set($event); reload()">
          <option value="">همه وضعیت‌ها</option>
          @for (o of statusOptions; track o.value) { <option [value]="o.value">{{ o.label }}</option> }
        </select>
      </div>

      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[40rem] text-sm">
            <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">نام</th>
                <th class="px-4 py-3 text-start font-medium">کد</th>
                <th class="px-4 py-3 text-start font-medium">نوع / سمت</th>
                <th class="px-4 py-3 text-start font-medium">استخدام</th>
                <th class="px-4 py-3 text-start font-medium">موبایل</th>
                <th class="px-4 py-3 text-start font-medium">وضعیت</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (s of rows(); track s.id) {
                <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td data-label="نام" class="px-4 py-2">
                    <a [routerLink]="['/staff', s.id]" class="flex items-center gap-3 font-medium hover:text-brand-700 dark:hover:text-brand-400">
                      <app-student-avatar [photo]="s.photo_url" [name]="s.full_name" [size]="36" />
                      {{ s.full_name }}
                    </a>
                  </td>
                  <td data-label="کد" class="px-4 py-3">{{ s.personnel_code }}</td>
                  <td data-label="نوع / سمت" class="px-4 py-3">{{ typeLabels[s.staff_type] }}{{ s.job_title ? ' — ' + s.job_title : '' }}</td>
                  <td data-label="استخدام" class="px-4 py-3">{{ employmentLabels[s.employment_type] }}</td>
                  <td data-label="موبایل" class="px-4 py-3" dir="ltr">{{ s.mobile ?? '—' }}</td>
                  <td data-label="وضعیت" class="px-4 py-3"><span [class]="badge(s.status)">{{ statusLabels[s.status] }}</span></td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="px-4 py-12 text-center text-slate-500">
                    @if (loading()) { در حال بارگذاری… }
                    @else if (search() || type() || status()) { کارمندی با این فیلترها پیدا نشد. }
                    @else if (canManage) { هنوز کارمندی ثبت نشده است. با «کارمند جدید» شروع کنید. }
                    @else { هنوز کارمندی ثبت نشده است. }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        @if (lastPage() > 1) {
          <div class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-sm dark:border-slate-800">
            <span class="text-slate-500">صفحه {{ fa(page()) }} از {{ fa(lastPage()) }} — {{ fa(total()) }} نفر</span>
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
export class StaffListComponent implements OnInit {
  private svc = inject(StaffService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  fa = faDigits;
  typeOptions = TYPE_OPTIONS;
  statusOptions = STATUS_OPTIONS;
  typeLabels = TYPE_LABELS;
  statusLabels = STATUS_LABELS;
  employmentLabels = EMPLOYMENT_LABELS;
  badge = staffStatusClass;

  rows = signal<Staff[]>([]);
  loading = signal(false);
  page = signal(1);
  lastPage = signal(1);
  total = signal(0);
  search = signal('');
  type = signal('');
  status = signal('');

  private timer: any;

  get canManage(): boolean {
    return this.auth.can('staff.manage');
  }

  ngOnInit(): void {
    this.load();
  }

  filterState(): Record<string, string> {
    return { search: this.search(), staff_type: this.type(), status: this.status() };
  }

  applyFilters(p: Record<string, any>): void {
    this.search.set(String(p['search'] ?? ''));
    this.type.set(String(p['staff_type'] ?? ''));
    this.status.set(String(p['status'] ?? ''));
    this.reload();
  }

  load(): void {
    this.loading.set(true);
    this.svc.list({ search: this.search(), staff_type: this.type(), status: this.status(), page: this.page() }).subscribe({
      next: (res) => {
        this.rows.set(res.data);
        this.lastPage.set(res.last_page);
        this.total.set(res.total);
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

  onSearch(value: string): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.search.set(value.trim());
      this.reload();
    }, 300);
  }

  go(p: number): void {
    this.page.set(p);
    this.load();
  }
}
