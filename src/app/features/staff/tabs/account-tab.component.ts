import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { AuthService } from '../../../core/auth.service';
import { ROLE_LABELS } from '../../../core/models';
import { ToastService } from '../../../core/toast.service';
import { FieldDef } from '../../../shared/crud.types';
import { DynamicFormComponent } from '../../../shared/dynamic-form.component';
import { Staff } from '../staff.models';
import { StaffService } from '../staff.service';

const ROLE_OPTIONS = [
  { value: 'teacher', label: 'معلم' },
  { value: 'accountant', label: 'حسابدار' },
  { value: 'counselor', label: 'مشاور' },
];

@Component({
  selector: 'app-account-tab',
  standalone: true,
  imports: [DynamicFormComponent],
  template: `
    <div class="card p-5">
      @if (staff().account; as acc) {
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="text-sm">
            <p><span class="text-slate-500">موبایل ورود:</span> <span dir="ltr">{{ acc.mobile }}</span></p>
            @if (acc.email) { <p><span class="text-slate-500">ایمیل:</span> <span dir="ltr">{{ acc.email }}</span></p> }
            <p><span class="text-slate-500">نقش:</span> {{ roleLabel(acc.roles[0]) }}</p>
            <p class="mt-1">
              <span [class]="acc.is_active ? 'badge badge-ok' : 'badge bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300'">{{ acc.is_active ? 'فعال' : 'غیرفعال' }}</span>
            </p>
          </div>
          @if (canManage) {
            <button type="button" class="btn btn-secondary" [disabled]="saving()" (click)="toggleActive(!acc.is_active)">
              {{ acc.is_active ? 'غیرفعال‌کردن حساب' : 'فعال‌کردن حساب' }}
            </button>
          }
        </div>

        @if (canManage) {
          <h3 class="mb-3 mt-6 font-bold">تغییر رمز عبور</h3>
          <app-dynamic-form
            [fields]="passwordFields" [errors]="errors()" [generalError]="generalError()" [saving]="saving()"
            submitLabel="تغییر رمز" (submitted)="changePassword($event)"
          />
          <p class="mt-2 text-xs text-slate-500">با تغییر رمز یا غیرفعال‌کردن حساب، نشست‌های فعلی کارمند بسته می‌شود.</p>
        }
      } @else if (canManage) {
        <p class="mb-4 text-sm text-slate-600 dark:text-slate-400">برای این کارمند هنوز حساب ورود ساخته نشده است.</p>
        <app-dynamic-form
          [fields]="createFields()" [value]="initial()" [errors]="errors()" [generalError]="generalError()" [saving]="saving()"
          submitLabel="ساخت حساب" (submitted)="create($event)"
        />
      } @else {
        <p class="text-sm text-slate-500">حساب کاربری ثبت نشده است.</p>
      }
    </div>
  `,
})
export class AccountTabComponent {
  private svc = inject(StaffService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  staff = input.required<Staff>();
  changed = output<void>();

  saving = signal(false);
  errors = signal<Record<string, string[]>>({});
  generalError = signal('');

  passwordFields: FieldDef[] = [{ key: 'password', label: 'رمز عبور جدید (حداقل ۸ کاراکتر)', type: 'password', required: true, full: true }];

  createFields = computed<FieldDef[]>(() => [
    { key: 'mobile', label: 'موبایل (نام کاربری)', type: 'text', required: true },
    { key: 'email', label: 'ایمیل', type: 'text' },
    { key: 'role', label: 'نقش', type: 'select', required: true, default: 'teacher', options: ROLE_OPTIONS },
    { key: 'password', label: 'رمز عبور (حداقل ۸ کاراکتر)', type: 'password', required: true },
  ]);

  initial = computed(() => ({ mobile: this.staff().mobile, email: this.staff().email }));

  get canManage(): boolean {
    return this.auth.can('staff.manage');
  }

  roleLabel(role: string | undefined): string {
    return role ? (ROLE_LABELS[role] ?? role) : '—';
  }

  create(value: Record<string, any>): void {
    this.run(this.svc.createAccount(this.staff().id, value), 'حساب کاربری ساخته شد.');
  }

  changePassword(value: Record<string, any>): void {
    this.run(this.svc.updateAccount(this.staff().id, { password: value['password'] }), 'رمز عبور تغییر کرد.');
  }

  toggleActive(active: boolean): void {
    this.run(this.svc.updateAccount(this.staff().id, { is_active: active }), active ? 'حساب فعال شد.' : 'حساب غیرفعال شد.');
  }

  private run(req: any, message: string): void {
    this.errors.set({});
    this.generalError.set('');
    this.saving.set(true);
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.success(message);
        this.changed.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        if (e.status === 422 && e.error?.errors) this.errors.set(e.error.errors);
        else this.generalError.set(e.error?.message ?? 'عملیات انجام نشد.');
      },
    });
  }
}
