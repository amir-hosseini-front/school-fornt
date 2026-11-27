import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';
import { ToastService } from '../../../core/toast.service';
import { FieldDef } from '../../../shared/crud.types';
import { DynamicFormComponent } from '../../../shared/dynamic-form.component';
import { faDigits } from '../../../shared/jalali';
import { ASSIGN_KIND_LABELS, ASSIGN_KIND_OPTIONS, Assignment, Staff } from '../staff.models';
import { StaffService } from '../staff.service';

const FIELDS: FieldDef[] = [
  { key: 'academic_year_id', label: 'سال تحصیلی', type: 'select', required: true, optionsFrom: { endpoint: 'structure/academic-years', labelKey: 'title' } },
  {
    key: 'classroom_id', label: 'کلاس', type: 'select', required: true,
    optionsFrom: { endpoint: 'structure/classrooms', labelKey: 'name', labelFn: (c) => `${c.name}${c.grade ? ' — ' + c.grade.name : ''}${c.academic_year ? ' (' + c.academic_year.title + ')' : ''}` },
  },
  { key: 'subject_id', label: 'درس', type: 'select', required: true, optionsFrom: { endpoint: 'structure/subjects', labelKey: 'name' } },
  { key: 'weekly_hours', label: 'ساعت در هفته', type: 'number', required: true, default: 2 },
  { key: 'kind', label: 'نوع', type: 'select', required: true, default: 'regular', options: ASSIGN_KIND_OPTIONS },
];

@Component({
  selector: 'app-assignments-tab',
  standalone: true,
  imports: [FormsModule, DynamicFormComponent],
  template: `
    <div class="space-y-4">
      <div class="card p-4">
        <div class="flex flex-wrap items-end gap-4">
          <div class="w-48">
            <label class="label" for="as-year">سال تحصیلی</label>
            <select id="as-year" class="input" [ngModel]="year()" (ngModelChange)="year.set($event)">
              <option [ngValue]="null">همه سال‌ها</option>
              @for (y of years(); track y.id) { <option [ngValue]="y.id">{{ y.title }}</option> }
            </select>
          </div>
          <dl class="flex flex-wrap gap-x-8 gap-y-2 text-sm">
            <div><dt class="text-xs text-slate-500">ساعات تدریس موظفی</dt><dd class="font-bold">{{ fa(regular()) }}</dd></div>
            <div><dt class="text-xs text-slate-500">ساعات موظفی هفتگی</dt><dd class="font-bold">{{ staff().weekly_duty_hours === null ? '—' : fa(staff().weekly_duty_hours!) }}</dd></div>
            <div><dt class="text-xs text-slate-500">ساعات فوق‌برنامه</dt><dd class="font-bold">{{ fa(extra()) }}</dd></div>
          </dl>
        </div>
        @if (overDuty()) {
          <p class="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200" role="status">
            ساعات تدریس تخصیص‌یافته از ساعات موظفی بیشتر است ({{ fa(regular() - staff().weekly_duty_hours!) }} ساعت اضافه).
          </p>
        }
      </div>

      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[34rem] text-sm">
            <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">سال</th>
                <th class="px-4 py-3 text-start font-medium">کلاس</th>
                <th class="px-4 py-3 text-start font-medium">درس</th>
                <th class="px-4 py-3 text-start font-medium">ساعت</th>
                <th class="px-4 py-3 text-start font-medium">نوع</th>
                @if (canManage) { <th class="w-16 px-4 py-3"><span class="sr-only">عملیات</span></th> }
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (a of rows(); track a.id) {
                <tr>
                  <td data-label="سال" class="px-4 py-3">{{ a.academic_year?.title }}</td>
                  <td data-label="کلاس" class="px-4 py-3">{{ a.classroom?.name }}</td>
                  <td data-label="درس" class="px-4 py-3">{{ a.subject?.name }}</td>
                  <td data-label="ساعت" class="px-4 py-3">{{ fa(a.weekly_hours) }}</td>
                  <td data-label="نوع" class="px-4 py-3"><span class="badge">{{ kindLabels[a.kind] }}</span></td>
                  @if (canManage) {
                    <td data-label="" class="px-4 py-2"><button type="button" class="btn btn-danger px-2 py-1" (click)="remove(a)">حذف</button></td>
                  }
                </tr>
              } @empty {
                <tr><td [attr.colspan]="canManage ? 6 : 5" class="px-4 py-10 text-center text-slate-500">تخصیصی ثبت نشده است.</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      @if (canManage) {
        @if (adding()) {
          <div class="card p-5">
            <h3 class="mb-3 font-bold">تخصیص کلاس و درس</h3>
            <app-dynamic-form
              [fields]="fields" [errors]="errors()" [generalError]="generalError()" [saving]="saving()"
              [showCancel]="true" submitLabel="تخصیص" (submitted)="add($event)" (cancelled)="adding.set(false)"
            />
          </div>
        } @else {
          <button type="button" class="btn btn-secondary" (click)="adding.set(true)">تخصیص کلاس و درس</button>
        }
      }
    </div>
  `,
})
export class AssignmentsTabComponent implements OnInit {
  private svc = inject(StaffService);
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  staff = input.required<Staff>();
  changed = output<void>();

  fa = faDigits;
  fields = FIELDS;
  kindLabels = ASSIGN_KIND_LABELS;

  years = signal<any[]>([]);
  year = signal<number | null>(null);
  adding = signal(false);
  saving = signal(false);
  errors = signal<Record<string, string[]>>({});
  generalError = signal('');

  rows = computed<Assignment[]>(() => {
    const y = this.year();
    return (this.staff().assignments ?? []).filter((a) => y === null || a.academic_year_id === y);
  });
  regular = computed(() => this.rows().filter((a) => a.kind === 'regular').reduce((s, a) => s + a.weekly_hours, 0));
  extra = computed(() => this.rows().filter((a) => a.kind === 'extracurricular').reduce((s, a) => s + a.weekly_hours, 0));
  overDuty = computed(() => {
    const duty = this.staff().weekly_duty_hours;
    return duty !== null && duty !== undefined && this.regular() > duty;
  });

  get canManage(): boolean {
    return this.auth.can('staff.manage');
  }

  ngOnInit(): void {
    this.api.all('structure/academic-years').subscribe({
      next: (r) => {
        this.years.set(r.data);
        this.year.set((r.data.find((y: any) => y.is_current) ?? null)?.id ?? null);
      },
      error: () => {},
    });
  }

  add(value: Record<string, any>): void {
    this.errors.set({});
    this.generalError.set('');
    this.saving.set(true);
    this.svc.addAssignment(this.staff().id, value).subscribe({
      next: () => {
        this.saving.set(false);
        this.adding.set(false);
        this.toast.success('تخصیص ثبت شد.');
        this.changed.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        if (e.status === 422 && e.error?.errors) this.errors.set(e.error.errors);
        else this.generalError.set(e.error?.message ?? 'ثبت انجام نشد.');
      },
    });
  }

  remove(a: Assignment): void {
    if (!confirm('این تخصیص حذف شود؟')) return;
    this.svc.deleteAssignment(this.staff().id, a.id).subscribe({
      next: () => {
        this.toast.success('حذف شد.');
        this.changed.emit();
      },
      error: () => this.toast.error('حذف انجام نشد.'),
    });
  }
}
