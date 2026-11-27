import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { faDigits, faMoney } from '../../shared/jalali';
import { JalaliDateInputComponent } from '../../shared/jalali-date-input.component';
import { JalaliPipe } from '../../shared/jalali.pipe';
import {
  BOOK_CATEGORY_LABELS, LibraryBookRow, LOAN_STATUS_LABELS, LoanRow, ReservationRow, contentBadge,
} from './content.models';
import { ContentService } from './content.service';

/** کتابخانه: مدیریت کتاب‌ها، امانت/تمدید/بازگشت و رزروها */
@Component({
  selector: 'app-content-library',
  standalone: true,
  imports: [FormsModule, JalaliPipe, JalaliDateInputComponent],
  template: `
    <div class="mx-auto max-w-6xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">کتابخانه</h1>
          <p class="mt-1 text-sm text-slate-500">کتاب‌ها، امانت‌ها، جریمه دیرکرد و رزروها</p>
        </div>
        <div class="flex flex-wrap gap-2">
          @if (tab() === 'books') { <button type="button" class="btn btn-primary" (click)="openBook()">کتاب جدید</button> }
          @if (tab() === 'loans') { <button type="button" class="btn btn-primary" (click)="openLoan()">امانت جدید</button> }
        </div>
      </div>

      <div class="mb-4 flex gap-1 border-b border-slate-200 dark:border-slate-800">
        @for (t of tabs; track t.id) {
          <button type="button" class="border-b-2 px-4 py-2 text-sm"
            [class]="tab() === t.id ? 'border-brand-600 font-medium text-brand-800 dark:border-brand-400 dark:text-brand-300' : 'border-transparent text-slate-500'"
            (click)="setTab(t.id)">{{ t.label }}</button>
        }
      </div>

      @if (tab() === 'books') {
        <div class="mb-3 flex flex-wrap items-center gap-2">
          <input class="input w-52" placeholder="عنوان / نویسنده…" [ngModel]="bookSearch()" (ngModelChange)="setBookSearch($event)" name="bookSearch" />
          <select class="input w-36" [ngModel]="category()" (ngModelChange)="setCategory($event)" name="category">
            <option value="">همه دسته‌ها</option>
            @for (c of categories; track c) { <option [value]="c">{{ catLabels[c] }}</option> }
          </select>
        </div>
        <div class="card overflow-hidden">
          <table class="rtable w-full text-sm">
            <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">عنوان</th>
                <th class="px-4 py-3 text-start font-medium">دسته</th>
                <th class="px-4 py-3 text-start font-medium">موجود / کل</th>
                <th class="px-4 py-3 text-start font-medium">امانت فعال</th>
                <th class="px-4 py-3 text-start font-medium">وضعیت</th>
                <th class="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (b of books(); track b.id) {
                <tr>
                  <td class="px-4 py-3" data-label="عنوان">
                    <p class="font-medium">{{ b.title }}</p>
                    <p class="text-xs text-slate-500">{{ b.author || '—' }}</p>
                  </td>
                  <td class="px-4 py-3" data-label="دسته"><span class="badge">{{ catLabels[b.category] }}</span></td>
                  <td class="px-4 py-3" data-label="موجود">{{ fa(b.copies_available) }} / {{ fa(b.copies_total) }}</td>
                  <td class="px-4 py-3" data-label="امانت">
                    {{ fa(b.active_loans || 0) }}
                    @if (b.overdue_loans) { <span class="badge badge-danger ms-1">{{ fa(b.overdue_loans) }} معوق</span> }
                  </td>
                  <td class="px-4 py-3" data-label="وضعیت"><span class="badge" [class.badge-ok]="b.is_active">{{ b.is_active ? 'فعال' : 'غیرفعال' }}</span></td>
                  <td class="px-4 py-2" data-label="">
                    <div class="flex flex-wrap justify-end gap-1">
                      <button type="button" class="btn btn-ghost px-2 py-1" (click)="openBook(b)">ویرایش</button>
                      <button type="button" class="btn btn-danger px-2 py-1" (click)="removeBook(b)">حذف</button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="px-4 py-10 text-center text-slate-500">@if (loadingBooks()) { در حال بارگذاری… } @else { کتابی ثبت نشده است. }</td></tr>
              }
            </tbody>
          </table>
        </div>
      }

      @if (tab() === 'loans') {
        <div class="mb-3 flex flex-wrap items-center gap-2">
          <select class="input w-36" [ngModel]="loanStatus()" (ngModelChange)="setLoanStatus($event)" name="loanStatus">
            <option value="">همه</option>
            <option value="active">در امانت</option>
            <option value="overdue">معوق</option>
            <option value="returned">بازگردانده</option>
          </select>
          <input class="input w-52" placeholder="کتاب / دانش‌آموز…" [ngModel]="loanSearch()" (ngModelChange)="setLoanSearch($event)" name="loanSearch" />
        </div>
        <div class="card overflow-hidden">
          <table class="rtable w-full min-w-[48rem] text-sm">
            <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">کتاب</th>
                <th class="px-4 py-3 text-start font-medium">دانش‌آموز</th>
                <th class="px-4 py-3 text-start font-medium">سررسید</th>
                <th class="px-4 py-3 text-start font-medium">وضعیت</th>
                <th class="px-4 py-3 text-start font-medium">جریمه</th>
                <th class="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (l of loans(); track l.id) {
                <tr>
                  <td class="px-4 py-3" data-label="کتاب">{{ l.book?.title }}</td>
                  <td class="px-4 py-3" data-label="دانش‌آموز">{{ l.student?.first_name }} {{ l.student?.last_name }}</td>
                  <td class="px-4 py-3" data-label="سررسید">
                    {{ l.due_at | jalali }}
                    @if (l.status === 'active' && l.overdue_days) { <span class="badge badge-danger ms-1">{{ fa(l.overdue_days) }} روز</span> }
                  </td>
                  <td class="px-4 py-3" data-label="وضعیت"><span [class]="badge(l.status)">{{ loanLabels[l.status] }}</span></td>
                  <td class="px-4 py-3" data-label="جریمه">
                    @if (l.fine_amount > 0) {
                      <span class="font-medium">{{ money(l.fine_amount) }}</span>
                      @if (l.fine_paid) { <span class="badge badge-ok ms-1">پرداخت‌شده</span> }
                    } @else { — }
                  </td>
                  <td class="px-4 py-2" data-label="">
                    <div class="flex flex-wrap justify-end gap-1">
                      @if (l.status === 'active') {
                        <button type="button" class="btn btn-ghost px-2 py-1" (click)="renew(l)">تمدید</button>
                        <button type="button" class="btn btn-secondary px-2 py-1" (click)="giveBack(l)">بازگشت</button>
                      }
                      @if (l.fine_amount > 0 && !l.fine_paid) {
                        <button type="button" class="btn btn-ghost px-2 py-1" (click)="payFine(l)">جریمه پرداخت شد</button>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="px-4 py-10 text-center text-slate-500">@if (loadingLoans()) { در حال بارگذاری… } @else { امانتی با این فیلتر نیست. }</td></tr>
              }
            </tbody>
          </table>
        </div>
      }

      @if (tab() === 'reservations') {
        <div class="card overflow-hidden">
          <table class="rtable w-full text-sm">
            <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">کتاب</th>
                <th class="px-4 py-3 text-start font-medium">دانش‌آموز</th>
                <th class="px-4 py-3 text-start font-medium">وضعیت</th>
                <th class="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (r of reservations(); track r.id) {
                <tr>
                  <td class="px-4 py-3" data-label="کتاب">{{ r.book?.title }}</td>
                  <td class="px-4 py-3" data-label="دانش‌آموز">{{ r.student?.first_name }} {{ r.student?.last_name }}</td>
                  <td class="px-4 py-3" data-label="وضعیت"><span [class]="badge(r.status)">{{ loanLabels[r.status] }}</span></td>
                  <td class="px-4 py-2" data-label="">
                    <div class="flex flex-wrap justify-end gap-1">
                      @if (r.status === 'waiting') {
                        <button type="button" class="btn btn-secondary px-2 py-1" (click)="setReservation(r, 'ready')">آماده اعلام</button>
                      }
                      @if (r.status !== 'canceled') {
                        <button type="button" class="btn btn-danger px-2 py-1" (click)="setReservation(r, 'canceled')">لغو</button>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="4" class="px-4 py-10 text-center text-slate-500">رزروی ثبت نشده است.</td></tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>

    @if (bookForm()) {
      <div class="fixed inset-0 z-50 overflow-auto bg-slate-950/50 p-4" role="dialog" aria-modal="true">
        <div class="card mx-auto my-8 w-full max-w-xl p-5">
          <h2 class="mb-4 font-bold">{{ editingBookId() ? 'ویرایش کتاب' : 'کتاب جدید' }}</h2>

          <div class="grid gap-3 sm:grid-cols-2">
            <div><label class="label">عنوان</label><input class="input" [(ngModel)]="book.title" name="bTitle" /></div>
            <div><label class="label">نویسنده</label><input class="input" [(ngModel)]="book.author" name="bAuthor" /></div>
            <div>
              <label class="label">دسته</label>
              <select class="input" [(ngModel)]="book.category" name="bCat">
                @for (c of categories; track c) { <option [value]="c">{{ catLabels[c] }}</option> }
              </select>
            </div>
            <div><label class="label">تعداد نسخه</label><input class="input" type="number" min="1" [(ngModel)]="book.copies_total" name="bCopies" /></div>
            <div><label class="label">ناشر</label><input class="input" [(ngModel)]="book.publisher" name="bPublisher" /></div>
            <div><label class="label">قفسه</label><input class="input" [(ngModel)]="book.shelf" name="bShelf" /></div>
          </div>

          <label class="label mt-3">توضیحات</label>
          <textarea class="input" rows="2" [(ngModel)]="book.description" name="bDesc"></textarea>

          <label class="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" [(ngModel)]="book.is_active" name="bActive" /> فعال باشد</label>

          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="btn btn-secondary" (click)="bookForm.set(false)">انصراف</button>
            <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="saveBook()">ذخیره</button>
          </div>
        </div>
      </div>
    }

    @if (loanForm()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
        <div class="card w-full max-w-md p-5">
          <h2 class="mb-4 font-bold">امانت جدید</h2>

          <label class="label">کتاب</label>
          <select class="input" [(ngModel)]="loan.book_id" name="lBook">
            <option [ngValue]="null">انتخاب…</option>
            @for (b of books(); track b.id) {
              <option [ngValue]="b.id" [disabled]="b.copies_available <= 0">{{ b.title }} ({{ fa(b.copies_available) }} موجود)</option>
            }
          </select>

          <label class="label mt-3">دانش‌آموز</label>
          <select class="input" [(ngModel)]="loan.student_id" name="lStudent">
            <option [ngValue]="null">انتخاب…</option>
            @for (s of students(); track s.id) { <option [ngValue]="s.id">{{ s.full_name }} — {{ s.student_code }}</option> }
          </select>

          <label class="label mt-3">سررسید (اختیاری)</label>
          <app-jalali-date-input [(ngModel)]="loan.due_at" name="lDue" />

          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="btn btn-secondary" (click)="loanForm.set(false)">انصراف</button>
            <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="saveLoan()">ثبت امانت</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ContentLibraryComponent {
  private api = inject(ContentService);
  private toast = inject(ToastService);

  fa = faDigits;
  money = faMoney;
  badge = contentBadge;
  catLabels = BOOK_CATEGORY_LABELS;
  loanLabels = LOAN_STATUS_LABELS;
  categories = ['story', 'science', 'reference', 'religion', 'art', 'other'];

  tabs = [
    { id: 'books', label: 'کتاب‌ها' },
    { id: 'loans', label: 'امانت‌ها' },
    { id: 'reservations', label: 'رزروها' },
  ];
  tab = signal('books');

  books = signal<LibraryBookRow[]>([]);
  loans = signal<LoanRow[]>([]);
  reservations = signal<ReservationRow[]>([]);
  students = signal<{ id: number; full_name: string; student_code: string }[]>([]);

  loadingBooks = signal(true);
  loadingLoans = signal(true);
  saving = signal(false);

  bookSearch = signal('');
  category = signal('');
  loanStatus = signal('active');
  loanSearch = signal('');

  bookForm = signal(false);
  editingBookId = signal<number | null>(null);
  loanForm = signal(false);

  book: Record<string, any> = {};
  loan: { book_id: number | null; student_id: number | null; due_at: string | null } = { book_id: null, student_id: null, due_at: null };

  constructor() {
    this.loadBooks();
    this.loadLoans();
    this.loadReservations();
    this.api.students().subscribe({ next: (r) => this.students.set(r.data), error: () => {} });
  }

  setTab(v: string): void { this.tab.set(v); }
  setBookSearch(v: string): void { this.bookSearch.set(v); this.loadBooks(); }
  setCategory(v: string): void { this.category.set(v); this.loadBooks(); }
  setLoanStatus(v: string): void { this.loanStatus.set(v); this.loadLoans(); }
  setLoanSearch(v: string): void { this.loanSearch.set(v); this.loadLoans(); }

  openBook(b?: LibraryBookRow): void {
    this.editingBookId.set(b?.id ?? null);
    this.book = b
      ? { title: b.title, author: b.author, category: b.category, copies_total: b.copies_total, publisher: b.publisher, shelf: b.shelf, description: b.description, is_active: b.is_active }
      : { title: '', author: '', category: 'story', copies_total: 1, publisher: '', shelf: '', description: '', is_active: true };
    this.bookForm.set(true);
  }

  saveBook(): void {
    if (!this.book['title']?.trim()) return this.toast.error('عنوان کتاب را بنویسید.');

    this.saving.set(true);
    const id = this.editingBookId();
    const req = id ? this.api.updateBook(id, this.book) : this.api.createBook(this.book);
    req.subscribe({
      next: () => {
        this.toast.success(id ? 'کتاب ویرایش شد.' : 'کتاب ثبت شد.');
        this.saving.set(false);
        this.bookForm.set(false);
        this.loadBooks();
      },
      error: (e) => {
        this.saving.set(false);
        this.toast.error(e?.error?.message ?? 'ذخیره انجام نشد.');
      },
    });
  }

  removeBook(b: LibraryBookRow): void {
    if (!confirm('این کتاب حذف شود؟')) return;
    this.api.deleteBook(b.id).subscribe({
      next: () => { this.toast.success('حذف شد.'); this.loadBooks(); },
      error: (e) => this.toast.error(e?.error?.message ?? 'حذف انجام نشد.'),
    });
  }

  openLoan(): void {
    this.loan = { book_id: null, student_id: null, due_at: null };
    this.loanForm.set(true);
  }

  saveLoan(): void {
    if (!this.loan.book_id || !this.loan.student_id) return this.toast.error('کتاب و دانش‌آموز را انتخاب کنید.');

    this.saving.set(true);
    this.api.borrow({ book_id: this.loan.book_id, student_id: this.loan.student_id, due_at: this.loan.due_at }).subscribe({
      next: () => {
        this.toast.success('امانت ثبت شد.');
        this.saving.set(false);
        this.loanForm.set(false);
        this.loadLoans();
        this.loadBooks();
      },
      error: (e) => {
        this.saving.set(false);
        this.toast.error(e?.error?.message ?? 'ثبت امانت انجام نشد.');
      },
    });
  }

  renew(l: LoanRow): void {
    this.api.renew(l.id).subscribe({
      next: () => { this.toast.success('تمدید شد.'); this.loadLoans(); },
      error: (e) => this.toast.error(e?.error?.message ?? 'تمدید انجام نشد.'),
    });
  }

  giveBack(l: LoanRow): void {
    if (!confirm('بازگشت این کتاب ثبت شود؟')) return;
    this.api.giveBack(l.id).subscribe({
      next: (r) => {
        this.toast.success(r.fine_amount > 0 ? `بازگشت ثبت شد؛ جریمه ${r.fine_amount} ریال` : 'بازگشت ثبت شد.');
        this.loadLoans();
        this.loadBooks();
        this.loadReservations();
      },
      error: (e) => this.toast.error(e?.error?.message ?? 'ثبت بازگشت انجام نشد.'),
    });
  }

  payFine(l: LoanRow): void {
    this.api.payFine(l.id).subscribe({
      next: () => { this.toast.success('جریمه پرداخت‌شده ثبت شد.'); this.loadLoans(); },
      error: () => this.toast.error('ثبت انجام نشد.'),
    });
  }

  setReservation(r: ReservationRow, status: 'ready' | 'canceled' | 'fulfilled'): void {
    this.api.setReservation(r.id, status).subscribe({
      next: () => { this.toast.success('وضعیت رزرو به‌روز شد.'); this.loadReservations(); },
      error: () => this.toast.error('تغییر وضعیت انجام نشد.'),
    });
  }

  private loadBooks(): void {
    this.loadingBooks.set(true);
    const params: Record<string, string | number> = { per_page: 50 };
    if (this.bookSearch()) params['search'] = this.bookSearch();
    if (this.category()) params['category'] = this.category();

    this.api.books(params).subscribe({
      next: (r) => { this.books.set(r.data); this.loadingBooks.set(false); },
      error: () => { this.loadingBooks.set(false); this.toast.error('دریافت کتاب‌ها انجام نشد.'); },
    });
  }

  private loadLoans(): void {
    this.loadingLoans.set(true);
    const params: Record<string, string | number> = { per_page: 50 };
    if (this.loanStatus()) params['status'] = this.loanStatus();
    if (this.loanSearch()) params['search'] = this.loanSearch();

    this.api.loans(params).subscribe({
      next: (r) => { this.loans.set(r.data); this.loadingLoans.set(false); },
      error: () => { this.loadingLoans.set(false); this.toast.error('دریافت امانت‌ها انجام نشد.'); },
    });
  }

  private loadReservations(): void {
    this.api.reservations().subscribe({ next: (r) => this.reservations.set(r.data), error: () => {} });
  }
}
