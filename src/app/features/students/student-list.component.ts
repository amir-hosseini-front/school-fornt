import { HttpErrorResponse } from '@angular/common/http';
import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon.component';
import { faDigits } from '../../shared/jalali';
import { SavedFiltersComponent } from '../platform/saved-filters.component';
import { StudentAvatarComponent } from './student-avatar.component';
import { GENDER_LABELS, STATUS_LABELS, STATUS_OPTIONS, Student, statusBadgeClass } from './student.models';
import { ImportResult, StudentService } from './student.service';

@Component({
  selector: 'app-student-list',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent, StudentAvatarComponent, SavedFiltersComponent],
  template: `
    <div class="mx-auto max-w-6xl">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-xl font-bold">دانش‌آموزان</h1>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn btn-secondary" (click)="exportCsv()">
            <app-icon name="download" [size]="18" /> خروجی CSV
          </button>
          @if (canManage) {
            <button type="button" class="btn btn-secondary" (click)="openImport()">
              <app-icon name="upload" [size]="18" /> ورود از فایل
            </button>
            <a routerLink="/students/new" class="btn btn-primary">
              <app-icon name="plus" [size]="18" /> دانش‌آموز جدید
            </a>
          }
        </div>
      </div>

      <app-saved-filters class="mb-3 block" scope="students" [current]="query()" (apply)="applyFilters($event)" />
      <div class="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div class="relative">
          <span class="pointer-events-none absolute inset-y-0 start-3 flex items-center text-slate-400"><app-icon name="search" [size]="18" /></span>
          <input type="search" class="input ps-10" placeholder="نام، کد، کد ملی یا موبایل" aria-label="جست‌وجو" [value]="search()" (input)="onSearch($any($event.target).value)" />
        </div>
        <select class="input" aria-label="وضعیت" [ngModel]="status()" (ngModelChange)="status.set($event); reload()">
          <option value="">همه وضعیت‌ها</option>
          @for (o of statusOptions; track o.value) { <option [value]="o.value">{{ o.label }}</option> }
        </select>
        <select class="input" aria-label="پایه" [ngModel]="gradeId()" (ngModelChange)="gradeId.set($event); classroomId.set(''); reload()">
          <option value="">همه پایه‌ها</option>
          @for (g of grades(); track g.id) { <option [value]="g.id">{{ g.name }}</option> }
        </select>
        <select class="input" aria-label="کلاس" [ngModel]="classroomId()" (ngModelChange)="classroomId.set($event); reload()">
          <option value="">همه کلاس‌ها</option>
          @for (c of visibleClassrooms(); track c.id) { <option [value]="c.id">{{ c.name }}</option> }
        </select>
      </div>

      @if (canManage && selected().length) {
        <div class="card mb-4 flex flex-wrap items-center gap-3 border-brand-300 p-3 dark:border-brand-800" role="region" aria-label="ویرایش گروهی">
          <span class="text-sm font-medium">{{ fa(selected().length) }} مورد انتخاب شده</span>
          <select class="input w-auto" aria-label="وضعیت جدید" [ngModel]="bulkStatus()" (ngModelChange)="bulkStatus.set($event)">
            <option value="">تغییر وضعیت به…</option>
            @for (o of statusOptions; track o.value) { <option [value]="o.value">{{ o.label }}</option> }
          </select>
          <button type="button" class="btn btn-secondary" [disabled]="!bulkStatus()" (click)="applyBulkStatus()">اعمال</button>
          <select class="input w-auto" aria-label="کلاس جدید" [ngModel]="bulkClassroom()" (ngModelChange)="bulkClassroom.set($event)">
            <option value="">انتقال به کلاس…</option>
            @for (c of classrooms(); track c.id) { <option [value]="c.id">{{ c.name }}{{ c.grade ? ' — ' + c.grade.name : '' }}</option> }
          </select>
          <button type="button" class="btn btn-secondary" [disabled]="!bulkClassroom()" (click)="applyBulkClassroom()">اعمال</button>
          <button type="button" class="btn btn-ghost ms-auto" (click)="selected.set([])">لغو انتخاب</button>
        </div>
      }

      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[44rem] text-sm">
            <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                @if (canManage) {
                  <th class="w-10 px-4 py-3"><input type="checkbox" class="size-4 accent-brand-600" aria-label="انتخاب همه" [checked]="allSelected()" (change)="toggleAll()" /></th>
                }
                <th class="px-4 py-3 text-start font-medium">دانش‌آموز</th>
                <th class="px-4 py-3 text-start font-medium">کد</th>
                <th class="px-4 py-3 text-start font-medium">پایه / کلاس</th>
                <th class="px-4 py-3 text-start font-medium">موبایل</th>
                <th class="px-4 py-3 text-start font-medium">وضعیت</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (s of rows(); track s.id) {
                <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  @if (canManage) {
                    <td data-label="" class="px-4 py-3"><input type="checkbox" class="size-4 accent-brand-600" [attr.aria-label]="'انتخاب ' + s.full_name" [checked]="selected().includes(s.id)" (change)="toggle(s.id)" /></td>
                  }
                  <td data-label="دانش‌آموز" class="px-4 py-2">
                    <a [routerLink]="['/students', s.id]" class="flex items-center gap-3 font-medium hover:text-brand-700 dark:hover:text-brand-400">
                      <app-student-avatar [photo]="s.photo_url" [name]="s.full_name" [size]="36" />
                      {{ s.full_name }}
                    </a>
                  </td>
                  <td data-label="کد" class="px-4 py-3">{{ s.student_code }}</td>
                  <td data-label="پایه / کلاس" class="px-4 py-3">{{ s.grade?.name ?? '—' }}{{ s.classroom ? ' / ' + s.classroom.name : '' }}</td>
                  <td data-label="موبایل" class="px-4 py-3" dir="ltr">{{ s.mobile ?? '—' }}</td>
                  <td data-label="وضعیت" class="px-4 py-3"><span [class]="badge(s.status)">{{ statusLabels[s.status] }}</span></td>
                </tr>
              } @empty {
                <tr>
                  <td [attr.colspan]="canManage ? 6 : 5" class="px-4 py-12 text-center text-slate-500">
                    @if (loading()) { در حال بارگذاری… }
                    @else if (hasFilter()) { دانش‌آموزی با این فیلترها پیدا نشد. }
                    @else if (canManage) { هنوز دانش‌آموزی ثبت نشده است. با «دانش‌آموز جدید» شروع کنید یا فایل CSV وارد کنید. }
                    @else { هنوز دانش‌آموزی ثبت نشده است. }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        @if (lastPage() > 1) {
          <div class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-sm dark:border-slate-800">
            <span class="text-slate-500">صفحه {{ fa(page()) }} از {{ fa(lastPage()) }} — {{ fa(total()) }} دانش‌آموز</span>
            <div class="flex gap-2">
              <button type="button" class="btn btn-secondary" [disabled]="page() <= 1" (click)="go(page() - 1)">قبلی</button>
              <button type="button" class="btn btn-secondary" [disabled]="page() >= lastPage()" (click)="go(page() + 1)">بعدی</button>
            </div>
          </div>
        }
      </div>
    </div>

    @if (importOpen()) {
      <div class="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 sm:items-center sm:p-4" (click)="closeImport()">
        <div class="card max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-b-none p-5 shadow-xl sm:rounded-b-xl" role="dialog" aria-modal="true" style="padding-bottom:max(1.25rem,env(safe-area-inset-bottom))" aria-label="ورود گروهی دانش‌آموزان" (click)="$event.stopPropagation()">
          <div class="mb-3 flex items-center justify-between">
            <h2 class="text-lg font-bold">ورود گروهی دانش‌آموزان</h2>
            <button type="button" class="btn-icon btn-ghost" (click)="closeImport()" aria-label="بستن"><app-icon name="x" [size]="18" /></button>
          </div>

          <p class="text-sm text-slate-600 dark:text-slate-400">
            فایل CSV (UTF-8) با ستون‌های فایل نمونه را انتخاب کنید. فایل اکسل را با «Save As ← CSV UTF-8» ذخیره کنید. تاریخ‌ها شمسی (۱۳۹۰/۰۵/۱۲) یا میلادی پذیرفته می‌شود.
          </p>
          <button type="button" class="btn btn-ghost mt-2 px-0 text-brand-700 dark:text-brand-400" (click)="downloadTemplate()">دانلود فایل نمونه</button>

          <input type="file" accept=".csv,text/csv" class="input mt-3" aria-label="فایل CSV" (change)="onFile($any($event.target).files?.[0] ?? null)" />

          @if (importResult(); as r) {
            <div class="mt-4 rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-800/60" role="status">
              <p><strong>{{ fa(r.created) }}</strong> دانش‌آموز ثبت شد@if (r.failed.length) { و <strong>{{ fa(r.failed.length) }}</strong> ردیف خطا داشت }.</p>
              @if (r.failed.length) {
                <ul class="mt-2 max-h-48 space-y-1 overflow-y-auto text-xs text-red-700 dark:text-red-300">
                  @for (f of r.failed; track f.line) { <li>ردیف {{ fa(f.line) }}: {{ f.errors.join('، ') }}</li> }
                </ul>
              }
            </div>
          }
          @if (importError()) { <p class="field-error mt-3" role="alert">{{ importError() }}</p> }

          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="btn btn-secondary" (click)="closeImport()">بستن</button>
            <button type="button" class="btn btn-primary" [disabled]="!importFile() || importing()" (click)="runImport()">
              {{ importing() ? 'در حال ورود…' : 'شروع ورود' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class StudentListComponent implements OnInit {
  private svc = inject(StudentService);
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  fa = faDigits;
  statusOptions = STATUS_OPTIONS;
  statusLabels = STATUS_LABELS;
  genderLabels = GENDER_LABELS;
  badge = statusBadgeClass;

  rows = signal<Student[]>([]);
  loading = signal(false);
  page = signal(1);
  lastPage = signal(1);
  total = signal(0);

  search = signal('');
  status = signal('');
  gradeId = signal('');
  classroomId = signal('');

  grades = signal<any[]>([]);
  classrooms = signal<any[]>([]);
  visibleClassrooms = computed(() =>
    this.gradeId() ? this.classrooms().filter((c) => String(c.grade_id) === this.gradeId()) : this.classrooms(),
  );

  selected = signal<number[]>([]);
  allSelected = computed(() => this.rows().length > 0 && this.rows().every((r) => this.selected().includes(r.id)));
  bulkStatus = signal('');
  bulkClassroom = signal('');

  importOpen = signal(false);
  importFile = signal<File | null>(null);
  importing = signal(false);
  importResult = signal<ImportResult | null>(null);
  importError = signal('');

  private timer: any;

  get canManage(): boolean {
    return this.auth.can('students.manage');
  }

  ngOnInit(): void {
    this.api.all('structure/grades').subscribe({ next: (r) => this.grades.set(r.data), error: () => {} });
    this.api.all('structure/classrooms').subscribe({ next: (r) => this.classrooms.set(r.data), error: () => {} });
    this.load();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeImport();
  }

  query(): Record<string, any> {
    return {
      search: this.search(),
      status: this.status(),
      current_grade_id: this.gradeId(),
      current_classroom_id: this.classroomId(),
    };
  }

  /** اعمال یک فیلتر ذخیره‌شده */
  applyFilters(p: Record<string, any>): void {
    this.search.set(String(p['search'] ?? ''));
    this.status.set(String(p['status'] ?? ''));
    this.gradeId.set(String(p['current_grade_id'] ?? ''));
    this.classroomId.set(String(p['current_classroom_id'] ?? ''));
    this.reload();
  }

  hasFilter(): boolean {
    return !!(this.search() || this.status() || this.gradeId() || this.classroomId());
  }

  load(): void {
    this.loading.set(true);
    this.svc.list({ ...this.query(), page: this.page() }).subscribe({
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
    this.selected.set([]);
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

  // ---------- انتخاب و ویرایش گروهی ----------
  toggle(id: number): void {
    this.selected.update((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  toggleAll(): void {
    this.selected.set(this.allSelected() ? [] : this.rows().map((r) => r.id));
  }

  applyBulkStatus(): void {
    this.runBulk({ ids: this.selected(), action: 'set_status', status: this.bulkStatus() }, () => this.bulkStatus.set(''));
  }

  applyBulkClassroom(): void {
    this.runBulk({ ids: this.selected(), action: 'set_classroom', classroom_id: +this.bulkClassroom() }, () => this.bulkClassroom.set(''));
  }

  private runBulk(body: any, done: () => void): void {
    this.svc.bulk(body).subscribe({
      next: (r) => {
        this.toast.success(`${faDigits(r.updated)} دانش‌آموز به‌روزرسانی شد.`);
        done();
        this.selected.set([]);
        this.load();
      },
      error: (e: HttpErrorResponse) => this.toast.error(e.error?.message ?? 'عملیات انجام نشد.'),
    });
  }

  // ---------- خروجی / ورودی ----------
  exportCsv(): void {
    this.svc.exportCsv(this.query()).subscribe({
      next: (blob) => StudentService.download(blob, 'students.csv'),
      error: () => this.toast.error('خروجی گرفته نشد.'),
    });
  }

  downloadTemplate(): void {
    this.svc.template().subscribe((blob) => StudentService.download(blob, 'students-template.csv'));
  }

  openImport(): void {
    this.importFile.set(null);
    this.importResult.set(null);
    this.importError.set('');
    this.importOpen.set(true);
  }

  closeImport(): void {
    this.importOpen.set(false);
  }

  onFile(file: File | null): void {
    this.importFile.set(file);
    this.importResult.set(null);
    this.importError.set('');
  }

  runImport(): void {
    const file = this.importFile();
    if (!file) return;
    this.importing.set(true);
    this.importError.set('');

    this.svc.importCsv(file).subscribe({
      next: (r) => {
        this.importing.set(false);
        this.importResult.set(r);
        if (r.created) this.reload();
      },
      error: (e: HttpErrorResponse) => {
        this.importing.set(false);
        this.importError.set(e.error?.errors?.file?.[0] ?? e.error?.message ?? 'ورود فایل انجام نشد.');
      },
    });
  }
}
