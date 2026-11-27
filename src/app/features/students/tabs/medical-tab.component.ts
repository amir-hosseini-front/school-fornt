import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { ToastService } from '../../../core/toast.service';
import { FieldDef } from '../../../shared/crud.types';
import { DynamicFormComponent } from '../../../shared/dynamic-form.component';
import { Student } from '../student.models';
import { StudentService } from '../student.service';

const BLOOD = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((v) => ({ value: v, label: v }));

const FIELDS: FieldDef[] = [
  { key: 'blood_type', label: 'گروه خونی', type: 'select', options: BLOOD },
  { key: 'allergies', label: 'حساسیت‌ها', type: 'textarea' },
  { key: 'conditions', label: 'بیماری‌ها / شرایط پزشکی', type: 'textarea' },
  { key: 'medications', label: 'داروهای مصرفی', type: 'textarea' },
  { key: 'special_needs', label: 'نیازهای آموزشی ویژه', type: 'textarea' },
  { key: 'special_permissions', label: 'مجوزهای خاص', type: 'textarea' },
  { key: 'notes', label: 'توضیحات', type: 'textarea' },
];

@Component({
  selector: 'app-medical-tab',
  standalone: true,
  imports: [DynamicFormComponent],
  template: `
    <div class="card p-5">
      <p class="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
        این اطلاعات فقط برای کاربران دارای دسترسی «اطلاعات پزشکی» نمایش داده می‌شود و در تاریخچه عمومی پرونده ثبت نمی‌شود.
      </p>

      @if (loading()) {
        <p class="text-sm text-slate-500">در حال بارگذاری…</p>
      } @else if (denied()) {
        <p class="text-sm text-red-700 dark:text-red-300">دسترسی شما به اطلاعات پزشکی مجاز نیست.</p>
      } @else {
        <app-dynamic-form
          [fields]="fields" [value]="data()" [errors]="errors()" [generalError]="generalError()" [saving]="saving()"
          submitLabel="ذخیره" (submitted)="save($event)"
        />
      }
    </div>
  `,
})
export class MedicalTabComponent implements OnInit {
  private svc = inject(StudentService);
  private toast = inject(ToastService);

  student = input.required<Student>();

  fields = FIELDS;
  data = signal<Record<string, any> | null>(null);
  loading = signal(true);
  denied = signal(false);
  saving = signal(false);
  errors = signal<Record<string, string[]>>({});
  generalError = signal('');

  ngOnInit(): void {
    this.svc.medical(this.student().id).subscribe({
      next: (d) => {
        this.data.set(d);
        this.loading.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.loading.set(false);
        this.denied.set(e.status === 403);
        if (e.status !== 403) this.generalError.set('دریافت اطلاعات انجام نشد.');
      },
    });
  }

  save(value: Record<string, any>): void {
    this.errors.set({});
    this.generalError.set('');
    this.saving.set(true);
    this.svc.saveMedical(this.student().id, value).subscribe({
      next: (d) => {
        this.saving.set(false);
        this.data.set(d);
        this.toast.success('اطلاعات پزشکی ذخیره شد.');
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        if (e.status === 422 && e.error?.errors) this.errors.set(e.error.errors);
        else this.generalError.set(e.error?.message ?? 'ذخیره انجام نشد.');
      },
    });
  }
}
