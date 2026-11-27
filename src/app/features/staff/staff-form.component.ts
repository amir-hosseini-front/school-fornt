import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, output, signal } from '@angular/core';
import { FieldDef } from '../../shared/crud.types';
import { DynamicFormComponent } from '../../shared/dynamic-form.component';
import { GENDER_OPTIONS } from '../students/student.models';
import { EMPLOYMENT_OPTIONS, STATUS_OPTIONS, Staff, TYPE_OPTIONS } from './staff.models';
import { StaffService } from './staff.service';

export const STAFF_FIELDS: FieldDef[] = [
  { key: 'first_name', label: 'نام', type: 'text', required: true },
  { key: 'last_name', label: 'نام خانوادگی', type: 'text', required: true },
  { key: 'father_name', label: 'نام پدر', type: 'text' },
  { key: 'national_id', label: 'کد ملی', type: 'text', hint: '۱۰ رقم' },
  { key: 'personnel_code', label: 'کد پرسنلی', type: 'text', hint: 'در صورت خالی‌بودن هنگام ثبت، خودکار ساخته می‌شود.' },
  { key: 'gender', label: 'جنسیت', type: 'select', required: true, options: GENDER_OPTIONS.map((o) => ({ ...o, label: o.value === 'male' ? 'مرد' : 'زن' })) },
  { key: 'birth_date', label: 'تاریخ تولد', type: 'date', full: true },
  { key: 'birth_place', label: 'محل تولد', type: 'text' },
  { key: 'mobile', label: 'موبایل', type: 'text', hint: 'مثلاً 09121234567' },
  { key: 'phone', label: 'تلفن ثابت', type: 'text' },
  { key: 'email', label: 'ایمیل', type: 'text' },
  { key: 'address', label: 'نشانی', type: 'textarea' },
  { key: 'staff_type', label: 'نوع کارمند', type: 'select', required: true, default: 'teacher', options: TYPE_OPTIONS },
  { key: 'job_title', label: 'سمت', type: 'text' },
  { key: 'employment_type', label: 'نوع استخدام', type: 'select', required: true, default: 'official', options: EMPLOYMENT_OPTIONS },
  { key: 'hired_on', label: 'تاریخ استخدام', type: 'date', full: true },
  { key: 'status', label: 'وضعیت', type: 'select', required: true, default: 'active', options: STATUS_OPTIONS },
  { key: 'specialty', label: 'تخصص', type: 'text' },
  { key: 'teaching_field', label: 'رشته تدریس', type: 'text' },
  { key: 'weekly_duty_hours', label: 'ساعات موظفی هفتگی', type: 'number', hint: 'مثلاً ۲۴ برای معلم تمام‌وقت' },
  { key: 'notes', label: 'توضیحات', type: 'textarea' },
];

@Component({
  selector: 'app-staff-form',
  standalone: true,
  imports: [DynamicFormComponent],
  template: `
    <app-dynamic-form
      [fields]="fields" [value]="staff()" [errors]="errors()" [generalError]="generalError()" [saving]="saving()"
      [submitLabel]="staff() ? 'ذخیره تغییرات' : 'ثبت کارمند'" (submitted)="save($event)"
    />
  `,
})
export class StaffFormComponent {
  private svc = inject(StaffService);

  staff = input<Staff | null>(null);
  saved = output<Staff>();

  fields = STAFF_FIELDS;
  saving = signal(false);
  errors = signal<Record<string, string[]>>({});
  generalError = signal('');

  save(value: Record<string, any>): void {
    this.errors.set({});
    this.generalError.set('');
    this.saving.set(true);

    const current = this.staff();
    const request = current ? this.svc.update(current.id, value) : this.svc.create(value);

    request.subscribe({
      next: (s) => {
        this.saving.set(false);
        this.saved.emit(s);
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        if (e.status === 422 && e.error?.errors) this.errors.set(e.error.errors);
        else this.generalError.set(e.error?.message ?? 'ذخیره انجام نشد. دوباره تلاش کنید.');
      },
    });
  }
}
