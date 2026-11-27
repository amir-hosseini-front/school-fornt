import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { faDigits, faMoney } from '../../shared/jalali';
import { JalaliDateInputComponent } from '../../shared/jalali-date-input.component';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { EXPENSE_CATEGORY_LABELS, ExpenseRow } from './finance.models';
import { FinanceService } from './finance.service';
import { saveBlob } from './download.util';

/** هزینه‌های مدرسه */
@Component({
  selector: 'app-finance-expenses',
  standalone: true,
  imports: [FormsModule, JalaliPipe, JalaliDateInputComponent],
  template: `
    <div class="mx-auto max-w-4xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">هزینه‌های مدرسه</h1>
          <p class="mt-1 text-sm text-slate-500">ثبت هزینه‌ها برای گزارش درآمد/هزینه</p>
        </div>
        <div class="flex items-center gap-2">
          <select class="input w-40" [ngModel]="category()" (ngModelChange)="setCategory($event)" name="category">
            <option value="">همه دسته‌ها</option>
            @for (c of categories; track c) { <option [value]="c">{{ labels[c] }}</option> }
          </select>
          <button type="button" class="btn btn-secondary" (click)="exportCsv()">خروجی Excel</button>
          <button type="button" class="btn btn-primary" (click)="openForm()">هزینه جدید</button>
        </div>
      </div>

      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[38rem] text-sm">
            <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">عنوان</th>
                <th class="px-4 py-3 text-start font-medium">دسته</th>
                <th class="px-4 py-3 text-start font-medium">مبلغ</th>
                <th class="px-4 py-3 text-start font-medium">تاریخ</th>
                <th class="px-4 py-3"><span class="sr-only">عملیات</span></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (e of rows(); track e.id) {
                <tr>
                  <td class="px-4 py-3" data-label="عنوان">
                    <p class="font-medium">{{ e.title }}</p>
                    @if (e.note) { <p class="text-xs text-slate-500">{{ e.note }}</p> }
                  </td>
                  <td class="px-4 py-3" data-label="دسته"><span class="badge">{{ labels[e.category] }}</span></td>
                  <td class="px-4 py-3 font-bold text-red-600" data-label="مبلغ">{{ money(e.amount) }}</td>
                  <td class="px-4 py-3 text-slate-500" data-label="تاریخ">{{ e.spent_on | jalali }}</td>
                  <td class="px-4 py-2" data-label="">
                    <div class="flex justify-end gap-1">
                      <button type="button" class="btn btn-ghost px-2 py-1" (click)="openForm(e)">ویرایش</button>
                      <button type="button" class="btn btn-danger px-2 py-1" (click)="remove(e)">حذف</button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="5" class="px-4 py-10 text-center text-slate-500">@if (loading()) { در حال بارگذاری… } @else { هزینه‌ای ثبت نشده است. }</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>

    @if (formOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
        <div class="card w-full max-w-md p-5">
          <h2 class="mb-4 font-bold">{{ editingId() ? 'ویرایش هزینه' : 'هزینه جدید' }}</h2>

          <label class="label">عنوان</label>
          <input class="input" [(ngModel)]="form.title" name="title" />

          <label class="label mt-3">دسته</label>
          <select class="input" [(ngModel)]="form.category" name="cat">
            @for (c of categories; track c) { <option [value]="c">{{ labels[c] }}</option> }
          </select>

          <div class="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label class="label">مبلغ (ریال)</label>
              <input class="input" type="number" min="0" [(ngModel)]="form.amount" name="amount" />
            </div>
            <div>
              <label class="label">تاریخ</label>
              <app-jalali-date-input [(ngModel)]="form.spent_on" name="spent" />
            </div>
          </div>

          <label class="label mt-3">توضیح</label>
          <input class="input" [(ngModel)]="form.note" name="note" />

          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="btn btn-secondary" (click)="formOpen.set(false)">انصراف</button>
            <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="save()">ذخیره</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class FinanceExpensesComponent {
  private api = inject(FinanceService);
  private toast = inject(ToastService);

  fa = faDigits;
  money = faMoney;
  labels = EXPENSE_CATEGORY_LABELS;
  categories = ['rent', 'salary', 'maintenance', 'supplies', 'transport', 'other'];

  rows = signal<ExpenseRow[]>([]);
  loading = signal(true);
  saving = signal(false);
  formOpen = signal(false);
  editingId = signal<number | null>(null);
  category = signal('');

  form: { title: string; category: string; amount: number; spent_on: string | null; note: string } = this.blank();

  constructor() {
    this.load();
  }

  private blank() {
    return { title: '', category: 'other', amount: 0, spent_on: null as string | null, note: '' };
  }

  setCategory(v: string): void {
    this.category.set(v);
    this.load();
  }

  openForm(e?: ExpenseRow): void {
    this.editingId.set(e?.id ?? null);
    this.form = e
      ? { title: e.title, category: e.category, amount: e.amount, spent_on: e.spent_on, note: e.note ?? '' }
      : this.blank();
    this.formOpen.set(true);
  }

  save(): void {
    if (!this.form.title.trim()) return this.toast.error('عنوان هزینه را بنویسید.');
    if (!this.form.spent_on) return this.toast.error('تاریخ هزینه را انتخاب کنید.');
    if (!this.form.amount || this.form.amount <= 0) return this.toast.error('مبلغ را وارد کنید.');

    const body = { ...this.form, note: this.form.note || null };
    this.saving.set(true);
    const id = this.editingId();
    const req = id ? this.api.updateExpense(id, body) : this.api.createExpense(body);
    req.subscribe({
      next: () => {
        this.toast.success(id ? 'هزینه ویرایش شد.' : 'هزینه ثبت شد.');
        this.saving.set(false);
        this.formOpen.set(false);
        this.load();
      },
      error: (e) => {
        this.saving.set(false);
        this.toast.error(e?.error?.message ?? 'ذخیره انجام نشد.');
      },
    });
  }

  remove(e: ExpenseRow): void {
    if (!confirm('این هزینه حذف شود؟')) return;
    this.api.deleteExpense(e.id).subscribe({
      next: () => { this.toast.success('حذف شد.'); this.load(); },
      error: () => this.toast.error('حذف انجام نشد.'),
    });
  }

  exportCsv(): void {
    const params: Record<string, string> = {};
    if (this.category()) params['category'] = this.category();

    this.api.download('export/expenses', params).subscribe({
      next: (blob) => saveBlob(blob, 'finance-expenses.csv'),
      error: () => this.toast.error('دریافت خروجی انجام نشد.'),
    });
  }

  private load(): void {
    this.loading.set(true);
    const params: Record<string, string> = {};
    if (this.category()) params['category'] = this.category();

    this.api.expenses(params).subscribe({
      next: (r) => { this.rows.set(r.data); this.loading.set(false); },
      error: () => { this.loading.set(false); this.toast.error('دریافت هزینه‌ها انجام نشد.'); },
    });
  }
}
