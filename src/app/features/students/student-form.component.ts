import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, output, signal } from '@angular/core';
import { StudentService } from './student.service';
import { DynamicFormComponent } from '../../shared/dynamic-form.component';
import { FieldDef } from '../../shared/crud.types';
import { GENDER_OPTIONS, STATUS_OPTIONS, Student } from './student.models';

export const STUDENT_FIELDS: FieldDef[] = [
  { key: 'first_name', label: 'نام', type: 'text', required: true },
  { key: 'last_name', label: 'نام خانوادگی', type: 'text', required: true },
  { key: 'father_name', label: 'نام پدر', type: 'text' },
  { key: 'national_id', label: 'کد ملی', type: 'text', hint: '۱۰ رقم' },
  { key: 'student_code', label: 'کد دانش‌آموزی', type: 'text', hint: 'در صورت خالی‌بودن هنگام ثبت، خودکار ساخته می‌شود.' },
  { key: 'file_number', label: 'شماره پرونده', type: 'text' },
  { key: 'gender', label: 'جنسیت', type: 'select', required: true, options: GENDER_OPTIONS },
  { key: 'birth_date', label: 'تاریخ تولد', type: 'date', full: true },
  { key: 'birth_place', label: 'محل تولد', type: 'text' },
  { key: 'mobile', label: 'موبایل', type: 'text', hint: 'مثلاً 09121234567' },
  { key: 'phone', label: 'تلفن ثابت', type: 'text' },
  { key: 'address', label: 'نشانی', type: 'textarea' },
  { key: 'field_of_study', label: 'رشته', type: 'text' },
  { key: 'status', label: 'وضعیت', type: 'select', required: true, default: 'active', options: STATUS_OPTIONS },
  {
    key: 'current_grade_id', label: 'پایه', type: 'select',
    optionsFrom: { endpoint: 'structure/grades', labelKey: 'name' },
  },
  {
    key: 'current_classroom_id', label: 'کلاس', type: 'select',
    optionsFrom: {
      endpoint: 'structure/classrooms',
      labelKey: 'name',
      labelFn: (c) => `${c.name}${c.grade ? ' — ' + c.grade.name : ''}${c.academic_year ? ' (' + c.academic_year.title + ')' : ''}`,
    },
  },
  { key: 'enrolled_on', label: 'تاریخ ثبت‌نام', type: 'date', full: true },
  { key: 'notes', label: 'توضیحات', type: 'textarea' },
];

@Component({
  selector: 'app-student-form',
  standalone: true,
  imports: [DynamicFormComponent],
  template: `
    <app-dynamic-form
      [fields]="fields"
      [value]="student()"
      [errors]="errors()"
      [generalError]="generalError()"
      [saving]="saving()"
      [submitLabel]="student() ? 'ذخیره تغییرات' : 'ثبت دانش‌آموز'"
      (submitted)="save($event)"
    />
  `,
})
export class StudentFormComponent {
  private svc = inject(StudentService);

  student = input<Student | null>(null);
  saved = output<Student>();

  fields = STUDENT_FIELDS;
  saving = signal(false);
  errors = signal<Record<string, string[]>>({});
  generalError = signal('');

  save(value: Record<string, any>): void {
    this.errors.set({});
    this.generalError.set('');
    this.saving.set(true);

    const current = this.student();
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
