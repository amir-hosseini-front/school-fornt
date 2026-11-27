import { Component, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { faDigits, faMoney } from '../../shared/jalali';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { ChildPickerComponent } from '../portal/child-picker.component';
import { PortalStore } from '../portal/portal.store';
import {
  BOOK_CATEGORY_LABELS, CONTENT_KIND_LABELS, LOAN_STATUS_LABELS, LibraryBookRow, MyLoans,
  StudentItem, StudentItemDetail, StudentPath, contentBadge,
} from './content.models';
import { ContentService } from './content.service';
import { saveBlob } from './download.util';

/** منابع درسی دانش‌آموز/والدین: مطالعه، پیشرفت، مسیر یادگیری و کتابخانه */
@Component({
  selector: 'app-student-resources',
  standalone: true,
  imports: [FormsModule, JalaliPipe, ChildPickerComponent],
  template: `
    <div class="mx-auto max-w-4xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">{{ mode() === 'parent' ? 'منابع درسی فرزند' : 'منابع درسی من' }}</h1>
          <p class="mt-1 text-sm text-slate-500">
            {{ mode() === 'parent' ? 'محتواها، پیشرفت مطالعه و کتابخانه' : 'جزوه‌ها، ویدئوها، فلش‌کارت‌ها و کتابخانه' }}
          </p>
        </div>
        <app-child-picker />
      </div>

      <div class="mb-4 flex gap-1 border-b border-slate-200 dark:border-slate-800">
        @for (t of tabs; track t.id) {
          <button type="button" class="border-b-2 px-4 py-2 text-sm"
            [class]="tab() === t.id ? 'border-brand-600 font-medium text-brand-800 dark:border-brand-400 dark:text-brand-300' : 'border-transparent text-slate-500'"
            (click)="tab.set(t.id)">{{ t.label }}</button>
        }
      </div>

      @if (loading()) {
        <p class="card p-10 text-center text-slate-500">در حال بارگذاری…</p>
      } @else if (tab() === 'items') {
        @if (summary(); as s) {
          <p class="mb-3 text-sm text-slate-500">{{ fa(s.completed) }} از {{ fa(s.total) }} مورد تکمیل شده · {{ fa(s.in_progress) }} در حال مطالعه</p>
        }
        <ul class="space-y-2">
          @for (i of items(); track i.id) {
            <li class="card p-4">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="min-w-0">
                  <p class="font-bold">{{ i.title }}</p>
                  <p class="mt-1 text-xs text-slate-500">{{ labels[i.kind] }} @if (i.subject) { · {{ i.subject }} } @if (i.files_count) { · {{ fa(i.files_count) }} پیوست }</p>
                </div>
                <div class="flex items-center gap-2">
                  <span [class]="badge(i.progress.status)">{{ statusLabel(i.progress.status) }}</span>
                  <button type="button" class="btn btn-secondary px-3 py-1" (click)="openItem(i.id)">مشاهده</button>
                </div>
              </div>
              <div class="mt-2 h-1.5 overflow-hidden rounded bg-slate-100 dark:bg-slate-800">
                <div class="h-full rounded bg-brand-600" [style.width.%]="i.progress.percent"></div>
              </div>
            </li>
          } @empty {
            <li class="card p-10 text-center text-slate-500">برای این دانش‌آموز محتوایی منتشر نشده است.</li>
          }
        </ul>
      }

      @if (tab() === 'paths') {
        <ul class="space-y-3">
          @for (p of paths(); track p.id) {
            <li class="card p-4">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <p class="font-bold">{{ p.title }}</p>
                <span class="text-sm text-slate-500">{{ fa(p.completed) }} از {{ fa(p.total) }} · {{ fa(p.percent) }}٪</span>
              </div>
              @if (p.description) { <p class="mt-1 text-xs text-slate-500">{{ p.description }}</p> }
              <div class="mt-2 h-1.5 overflow-hidden rounded bg-slate-100 dark:bg-slate-800">
                <div class="h-full rounded bg-brand-600" [style.width.%]="p.percent"></div>
              </div>
              <ol class="mt-3 space-y-1 text-sm">
                @for (i of p.items; track i.id) {
                  <li class="flex items-center justify-between gap-2">
                    <button type="button" class="text-start hover:text-brand-700 dark:hover:text-brand-400" (click)="openItem(i.id)">{{ i.title }}</button>
                    <span [class]="badge(i.progress.status)">{{ statusLabel(i.progress.status) }}</span>
                  </li>
                }
              </ol>
            </li>
          } @empty {
            <li class="card p-10 text-center text-slate-500">مسیر یادگیری منتشرشده‌ای برای این پایه نیست.</li>
          }
        </ul>
      }

      @if (tab() === 'library') {
        <div class="mb-4">
          <h2 class="mb-2 text-sm font-bold text-slate-600 dark:text-slate-400">کتاب‌های موجود</h2>
          <ul class="space-y-2">
            @for (b of books(); track b.id) {
              <li class="card flex flex-wrap items-center justify-between gap-2 p-3">
                <div class="min-w-0">
                  <p class="font-medium">{{ b.title }}</p>
                  <p class="text-xs text-slate-500">{{ b.author || '—' }} · {{ catLabels[b.category] }}</p>
                </div>
                <div class="flex items-center gap-2">
                  <span class="badge" [class.badge-ok]="b.copies_available > 0">{{ b.copies_available > 0 ? fa(b.copies_available) + ' موجود' : 'ناموجود' }}</span>
                  @if (mode() !== 'parent' && b.copies_available === 0) {
                    <button type="button" class="btn btn-secondary px-2 py-1" (click)="reserve(b)">رزرو</button>
                  }
                </div>
              </li>
            } @empty {
              <li class="card p-8 text-center text-slate-500">کتابی در کتابخانه ثبت نشده است.</li>
            }
          </ul>
        </div>

        @if (myLoans(); as ml) {
          <h2 class="mb-2 text-sm font-bold text-slate-600 dark:text-slate-400">امانت‌های من</h2>
          <div class="card overflow-hidden">
            <table class="rtable w-full text-sm">
              <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
                <tr>
                  <th class="px-4 py-3 text-start font-medium">کتاب</th>
                  <th class="px-4 py-3 text-start font-medium">سررسید</th>
                  <th class="px-4 py-3 text-start font-medium">وضعیت</th>
                  <th class="px-4 py-3 text-start font-medium">جریمه</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                @for (l of ml.loans; track l.id) {
                  <tr>
                    <td class="px-4 py-3" data-label="کتاب">{{ l.book?.title }}</td>
                    <td class="px-4 py-3" data-label="سررسید">{{ l.due_at | jalali }}</td>
                    <td class="px-4 py-3" data-label="وضعیت">
                      <span [class]="badge(l.status)">{{ loanLabels[l.status] }}</span>
                      @if (l.overdue_days) { <span class="badge badge-danger ms-1">{{ fa(l.overdue_days) }} روز</span> }
                    </td>
                    <td class="px-4 py-3" data-label="جریمه">{{ l.fine_amount > 0 ? money(l.fine_amount) : '—' }}</td>
                  </tr>
                } @empty {
                  <tr><td colspan="4" class="px-4 py-8 text-center text-slate-500">امانتی ثبت نشده است.</td></tr>
                }
              </tbody>
            </table>
          </div>
        }

        @if (reservations().length) {
          <h2 class="mt-4 mb-2 text-sm font-bold text-slate-600 dark:text-slate-400">رزروهای من</h2>
          <ul class="space-y-2">
            @for (r of reservations(); track r.id) {
              <li class="card flex items-center justify-between p-3 text-sm">
                <span>{{ r.book?.title }}</span>
                <span [class]="badge(r.status)">{{ loanLabels[r.status] }}</span>
              </li>
            }
          </ul>
        }
      }
    </div>

    @if (detail(); as d) {
      <div class="fixed inset-0 z-50 overflow-auto bg-slate-950/50 p-4" role="dialog" aria-modal="true">
        <div class="card mx-auto my-8 w-full max-w-2xl p-5">
          <div class="mb-3 flex items-start justify-between gap-2">
            <div>
              <h2 class="font-bold">{{ d.title }}</h2>
              <p class="text-xs text-slate-500">{{ labels[d.kind] }} @if (d.subject) { · {{ d.subject }} }</p>
            </div>
            <button type="button" class="btn btn-ghost" (click)="detail.set(null)">بستن</button>
          </div>

          @if (d.description) { <p class="mb-3 whitespace-pre-line text-sm text-slate-600 dark:text-slate-400">{{ d.description }}</p> }

          @if (d.cards?.length) {
            <div class="mb-4 grid gap-2 sm:grid-cols-2">
              @for (c of d.cards; track $index) {
                <button type="button" class="card p-3 text-start text-sm" (click)="flip($index)">
                  <span class="block text-xs text-slate-500">{{ flipped() === $index ? 'پشت کارت' : 'روی کارت' }}</span>
                  <span class="mt-1 block">{{ flipped() === $index ? c.back : c.front }}</span>
                </button>
              }
            </div>
          }

          <ul class="mb-4 space-y-2">
            @for (f of d.files; track f.id) {
              <li class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 text-sm last:border-0 dark:border-slate-800">
                <span>{{ f.name }} @if (f.is_link) { <span class="badge ms-1">لینک</span> }</span>
                <span>
                  @if (f.is_link) {
                    <a class="btn btn-secondary px-2 py-1" [href]="f.url" target="_blank" rel="noopener">بازکردن</a>
                  } @else if (f.downloadable) {
                    <button type="button" class="btn btn-secondary px-2 py-1" (click)="download(f.id, f.name)">دانلود</button>
                  } @else {
                    <span class="text-xs text-slate-500">دانلود غیرفعال</span>
                  }
                </span>
              </li>
            } @empty {
              <li class="text-sm text-slate-500">پیوستی ندارد.</li>
            }
          </ul>

          @if (mode() !== 'parent') {
            <div class="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <span class="text-sm text-slate-500">وضعیت مطالعه: {{ fa(d.progress.percent) }}٪</span>
              <button type="button" class="btn btn-secondary" (click)="mark(50)">۵۰٪ خواندم</button>
              <button type="button" class="btn btn-primary" (click)="mark(100)">تکمیل شد</button>
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class StudentResourcesComponent {
  store = inject(PortalStore);
  private api = inject(ContentService);
  private toast = inject(ToastService);

  mode = input<'student' | 'parent'>('student');

  fa = faDigits;
  money = faMoney;
  badge = contentBadge;
  labels = CONTENT_KIND_LABELS;
  catLabels = BOOK_CATEGORY_LABELS;
  loanLabels = LOAN_STATUS_LABELS;

  tabs = [
    { id: 'items', label: 'منابع' },
    { id: 'paths', label: 'مسیرهای یادگیری' },
    { id: 'library', label: 'کتابخانه' },
  ];
  tab = signal('items');

  items = signal<StudentItem[]>([]);
  summary = signal<{ total: number; completed: number; in_progress: number } | null>(null);
  paths = signal<StudentPath[]>([]);
  books = signal<LibraryBookRow[]>([]);
  myLoans = signal<MyLoans | null>(null);
  reservations = signal<{ id: number; book: { id: number; title: string } | null; status: string }[]>([]);

  detail = signal<StudentItemDetail | null>(null);
  flipped = signal<number | null>(null);
  loading = signal(true);

  constructor() {
    effect(() => {
      const id = this.store.current()?.id;
      if (id) this.load(id);
    });
    this.store.load();
  }

  openItem(id: number): void {
    const studentId = this.store.current()?.id;
    this.flipped.set(null);
    this.api.myItem(id, studentId).subscribe({
      next: (r) => this.detail.set(r.item),
      error: () => this.toast.error('دریافت محتوا انجام نشد.'),
    });
  }

  flip(i: number): void {
    this.flipped.set(this.flipped() === i ? null : i);
  }

  mark(percent: number): void {
    const d = this.detail();
    const studentId = this.store.current()?.id;
    if (!d || !studentId) return;

    this.api.markProgress(d.id, { student_id: studentId, percent, completed: percent >= 100 }).subscribe({
      next: (r) => {
        this.toast.success(percent >= 100 ? 'به‌عنوان تکمیل‌شده ثبت شد.' : 'پیشرفت ذخیره شد.');
        this.detail.set({ ...d, progress: { status: r.status, percent: r.percent } });
        this.load(studentId);
      },
      error: () => this.toast.error('ثبت پیشرفت انجام نشد.'),
    });
  }

  download(fileId: number, name: string): void {
    this.api.download(fileId).subscribe({
      next: (blob) => saveBlob(blob, name || 'file'),
      error: () => this.toast.error('دانلود انجام نشد.'),
    });
  }

  reserve(b: LibraryBookRow): void {
    const studentId = this.store.current()?.id;
    this.api.reserve(b.id, studentId).subscribe({
      next: () => { this.toast.success('رزرو ثبت شد.'); if (studentId) this.load(studentId); },
      error: (e) => this.toast.error(e?.error?.message ?? 'رزرو انجام نشد.'),
    });
  }

  private statusLabel(s: string): string {
    return s === 'completed' ? 'تکمیل‌شده' : s === 'in_progress' ? 'در حال مطالعه' : 'شروع نشده';
  }

  private load(studentId: number): void {
    this.loading.set(true);
    this.api.myItems({ student_id: studentId }).subscribe({
      next: (r) => {
        this.items.set(r.data);
        this.summary.set(r.summary);
        this.loading.set(false);
      },
      error: () => { this.loading.set(false); this.toast.error('دریافت منابع انجام نشد.'); },
    });

    this.api.myPaths(studentId).subscribe({ next: (r) => this.paths.set(r.data), error: () => {} });
    this.api.catalog().subscribe({ next: (r) => this.books.set(r.data), error: () => {} });
    this.api.myLoans(studentId).subscribe({
      next: (r) => {
        this.myLoans.set(r);
        this.reservations.set(r.reservations);
      },
      error: () => {},
    });
  }
}
