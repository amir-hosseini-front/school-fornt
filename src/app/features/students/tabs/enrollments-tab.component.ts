import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, output, signal } from '@angular/core';
import { AuthService } from '../../../core/auth.service';
import { ToastService } from '../../../core/toast.service';
import { FieldDef } from '../../../shared/crud.types';
import { DynamicFormComponent } from '../../../shared/dynamic-form.component';
import { ENROLLMENT_LABELS, ENROLLMENT_OPTIONS, Enrollment, Student } from '../student.models';
import { StudentService } from '../student.service';

const FIELDS: FieldDef[] = [
  { key: 'academic_year_id', label: 'سال تحصیلی', type: 'select', required: true, optionsFrom: { endpoint: 'structure/academic-years', labelKey: 'title' } },
  { key: 'status', label: 'نوع سابقه', type: 'select', required: true, default: 'enrolled', options: ENROLLMENT_OPTIONS },
  { key: 'grade_id', label: 'پایه', type: 'select', required: true, optionsFrom: { endpoint: 'structure/grades', labelKey: 'name' } },
  {
    key: 'classroom_id', label: 'کلاس', type: 'select',
    optionsFrom: { endpoint: 'structure/classrooms', labelKey: 'name', labelFn: (c) => `${c.name}${c.grade ? ' — ' + c.grade.name : ''}` },
  },
  { key: 'previous_school', label: 'مدرسه مبدأ / مقصد', type: 'text', full: true, hint: 'برای انتقالی‌ها' },
  { key: 'notes', label: 'توضیحات', type: 'textarea' },
  { key: 'set_current', label: 'این سابقه، وضعیت فعلی دانش‌آموز (پایه، کلاس، وضعیت) شود', type: 'checkbox' },
];

@Component({
  selector: 'app-enrollments-tab',
  standalone: true,
  imports: [DynamicFormComponent],
  template: `
    <div class="space-y-4">
      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[34rem] text-sm">
            <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">سال تحصیلی</th>
                <th class="px-4 py-3 text-start font-medium">پایه / کلاس</th>
                <th class="px-4 py-3 text-start font-medium">نوع</th>
                <th class="px-4 py-3 text-start font-medium">توضیحات</th>
                @if (canManage) { <th class="w-16 px-4 py-3"><span class="sr-only">عملیات</span></th> }
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (e of student().enrollments ?? []; track e.id) {
                <tr>
                  <td data-label="سال تحصیلی" class="px-4 py-3">{{ e.academic_year?.title }}</td>
                  <td data-label="پایه / کلاس" class="px-4 py-3">{{ e.grade?.name }}{{ e.classroom ? ' / ' + e.classroom.name : '' }}</td>
                  <td data-label="نوع" class="px-4 py-3"><span class="badge">{{ labels[e.status] }}</span></td>
                  <td data-label="توضیحات" class="px-4 py-3 text-slate-500">{{ e.previous_school || e.notes || '—' }}</td>
                  @if (canManage) {
                    <td data-label="" class="px-4 py-2"><button type="button" class="btn btn-danger px-2 py-1" (click)="remove(e)" [attr.aria-label]="'حذف سابقه ' + e.academic_year?.title">حذف</button></td>
                  }
                </tr>
              } @empty {
                <tr><td [attr.colspan]="canManage ? 5 : 4" class="px-4 py-10 text-center text-slate-500">سابقه‌ای ثبت نشده است.</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      @if (canManage) {
        @if (adding()) {
          <div class="card p-5">
            <h3 class="mb-3 font-bold">افزودن سابقه تحصیلی</h3>
            <app-dynamic-form
              [fields]="fields" [errors]="errors()" [generalError]="generalError()" [saving]="saving()"
              [showCancel]="true" submitLabel="افزودن"
              (submitted)="add($event)" (cancelled)="adding.set(false)"
            />
          </div>
        } @else {
          <button type="button" class="btn btn-secondary" (click)="adding.set(true)">افزودن سابقه</button>
        }
      }
    </div>
  `,
})
export class EnrollmentsTabComponent {
  private svc = inject(StudentService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  student = input.required<Student>();
  changed = output<void>();

  fields = FIELDS;
  labels = ENROLLMENT_LABELS;

  adding = signal(false);
  saving = signal(false);
  errors = signal<Record<string, string[]>>({});
  generalError = signal('');

  get canManage(): boolean {
    return this.auth.can('students.manage');
  }

  add(value: Record<string, any>): void {
    this.errors.set({});
    this.generalError.set('');
    this.saving.set(true);
    this.svc.addEnrollment(this.student().id, value).subscribe({
      next: () => {
        this.saving.set(false);
        this.adding.set(false);
        this.toast.success('سابقه تحصیلی ثبت شد.');
        this.changed.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        if (e.status === 422 && e.error?.errors) this.errors.set(e.error.errors);
        else this.generalError.set(e.error?.message ?? 'ثبت انجام نشد.');
      },
    });
  }

  remove(e: Enrollment): void {
    if (!confirm('این سابقه حذف شود؟')) return;
    this.svc.deleteEnrollment(this.student().id, e.id).subscribe({
      next: () => {
        this.toast.success('حذف شد.');
        this.changed.emit();
      },
      error: () => this.toast.error('حذف انجام نشد.'),
    });
  }
}
