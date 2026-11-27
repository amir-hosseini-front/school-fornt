import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { ToastService } from '../../../core/toast.service';
import { FieldDef } from '../../../shared/crud.types';
import { DynamicFormComponent } from '../../../shared/dynamic-form.component';
import { Student } from '../student.models';

interface Account {
  id: number;
  username: string;
  is_active: boolean;
}

/** حساب ورود دانش‌آموز برای «پنل دانش‌آموز» (مشاهده تکالیف و ارسال پاسخ) */
@Component({
  selector: 'app-student-account-tab',
  standalone: true,
  imports: [DynamicFormComponent],
  template: `
    <div class="card p-5">
      @if (loading()) {
        <p class="text-sm text-slate-500">در حال بارگذاری…</p>
      } @else if (account(); as acc) {
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="text-sm">
            <p><span class="text-slate-500">نام کاربری:</span> <strong dir="ltr">{{ acc.username }}</strong></p>
            <p class="mt-1"><span [class]="acc.is_active ? 'badge badge-ok' : 'badge bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300'">{{ acc.is_active ? 'فعال' : 'غیرفعال' }}</span></p>
          </div>
          <button type="button" class="btn btn-secondary" [disabled]="saving()" (click)="toggle(!acc.is_active)">{{ acc.is_active ? 'غیرفعال‌کردن حساب' : 'فعال‌کردن حساب' }}</button>
        </div>
        <h3 class="mb-3 mt-6 font-bold">تغییر رمز عبور</h3>
        <app-dynamic-form [fields]="passwordFields" [errors]="errors()" [generalError]="general()" [saving]="saving()" submitLabel="تغییر رمز" (submitted)="changePassword($event)" />
        <p class="mt-2 text-xs text-slate-500">با تغییر رمز یا غیرفعال‌کردن، نشست‌های فعلی دانش‌آموز بسته می‌شود.</p>
      } @else {
        <p class="mb-4 text-sm text-slate-600 dark:text-slate-400">برای این دانش‌آموز هنوز حساب ورود ساخته نشده است. با این حساب فقط به «تکالیف من» دسترسی دارد.</p>
        <app-dynamic-form [fields]="createFields" [value]="initial()" [errors]="errors()" [generalError]="general()" [saving]="saving()" submitLabel="ساخت حساب" (submitted)="create($event)" />
      }
    </div>
  `,
})
export class StudentAccountTabComponent implements OnInit {
  private http = inject(HttpClient);
  private toast = inject(ToastService);

  student = input.required<Student>();

  account = signal<Account | null>(null);
  loading = signal(true);
  saving = signal(false);
  errors = signal<Record<string, string[]>>({});
  general = signal('');

  passwordFields: FieldDef[] = [{ key: 'password', label: 'رمز عبور جدید (حداقل ۸ کاراکتر)', type: 'password', required: true, full: true }];
  createFields: FieldDef[] = [
    { key: 'username', label: 'نام کاربری (انگلیسی)', type: 'text', required: true, hint: 'پیشنهاد: کد ملی یا کد دانش‌آموزی' },
    { key: 'password', label: 'رمز عبور (حداقل ۸ کاراکتر)', type: 'password', required: true },
  ];
  initial = computed(() => ({ username: this.student().national_id || this.student().student_code }));

  private get url(): string {
    return `${environment.apiUrl}/students/${this.student().id}/account`;
  }

  ngOnInit(): void {
    this.http.get<Account | null>(this.url).subscribe({
      next: (a) => {
        this.account.set(a);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  create(value: Record<string, any>): void {
    this.run(this.http.post<Account>(this.url, value), 'حساب دانش‌آموز ساخته شد.');
  }

  changePassword(value: Record<string, any>): void {
    this.run(this.http.put<Account>(this.url, { password: value['password'] }), 'رمز عبور تغییر کرد.');
  }

  toggle(active: boolean): void {
    this.run(this.http.put<Account>(this.url, { is_active: active }), active ? 'حساب فعال شد.' : 'حساب غیرفعال شد.');
  }

  private run(req: any, message: string): void {
    this.errors.set({});
    this.general.set('');
    this.saving.set(true);
    req.subscribe({
      next: (a: Account) => {
        this.saving.set(false);
        this.account.set(a);
        this.toast.success(message);
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        if (e.status === 422 && e.error?.errors) this.errors.set(e.error.errors);
        else this.general.set(e.error?.message ?? 'عملیات انجام نشد.');
      },
    });
  }
}
