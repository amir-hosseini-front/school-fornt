import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, output, signal } from '@angular/core';
import { AuthService } from '../../../core/auth.service';
import { ToastService } from '../../../core/toast.service';
import { FieldDef } from '../../../shared/crud.types';
import { DynamicFormComponent } from '../../../shared/dynamic-form.component';
import { Guardian, RELATION_LABELS, RELATION_OPTIONS, Student } from '../student.models';
import { StudentService } from '../student.service';

const GUARDIAN_FIELDS: FieldDef[] = [
  { key: 'first_name', label: 'نام', type: 'text', required: true },
  { key: 'last_name', label: 'نام خانوادگی', type: 'text', required: true },
  { key: 'relation', label: 'نسبت', type: 'select', required: true, default: 'father', options: RELATION_OPTIONS },
  { key: 'mobile', label: 'موبایل', type: 'text' },
  { key: 'national_id', label: 'کد ملی', type: 'text', hint: 'اگر ولی قبلاً با همین کد ملی ثبت شده باشد، به همان متصل می‌شود.' },
  { key: 'job', label: 'شغل', type: 'text' },
  { key: 'is_primary', label: 'ولی اصلی', type: 'checkbox' },
  { key: 'is_emergency', label: 'تماس اضطراری', type: 'checkbox' },
  { key: 'can_view_grades', label: 'دسترسی به نمرات', type: 'checkbox', default: true },
  { key: 'can_view_attendance', label: 'دسترسی به حضور و غیاب', type: 'checkbox', default: true },
  { key: 'can_pay', label: 'اجازه پرداخت', type: 'checkbox', default: false },
  { key: 'receive_sms', label: 'دریافت پیامک', type: 'checkbox', default: true },
];

const ACCESS: { key: string; label: string }[] = [
  { key: 'is_primary', label: 'ولی اصلی' },
  { key: 'is_emergency', label: 'تماس اضطراری' },
  { key: 'can_view_grades', label: 'نمرات' },
  { key: 'can_view_attendance', label: 'حضور و غیاب' },
  { key: 'can_pay', label: 'پرداخت' },
  { key: 'receive_sms', label: 'پیامک' },
];

@Component({
  selector: 'app-guardians-tab',
  standalone: true,
  imports: [DynamicFormComponent],
  template: `
    <div class="space-y-4">
      @for (g of student().guardians ?? []; track g.id) {
        <article class="card p-4">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 class="font-bold">{{ g.full_name }}
                <span class="badge ms-2">{{ relationLabels[g.pivot?.relation ?? 'other'] }}</span>
              </h3>
              <p class="mt-1 text-sm text-slate-500">
                <span dir="ltr">{{ g.mobile ?? '—' }}</span>
                @if (g.job) { · {{ g.job }} }
              </p>
            </div>
            @if (canManage) {
              <button type="button" class="btn btn-danger" (click)="detach(g)">حذف اتصال</button>
            }
          </div>

          <fieldset class="mt-3 flex flex-wrap gap-x-5 gap-y-2" [disabled]="!canManage">
            <legend class="sr-only">سطح دسترسی {{ g.full_name }}</legend>
            @for (a of access; track a.key) {
              <label class="flex items-center gap-2 text-sm">
                <input type="checkbox" class="size-4 accent-brand-600" [checked]="!!flag(g, a.key)" (change)="toggle(g, a.key, $any($event.target).checked)" />
                {{ a.label }}
              </label>
            }
          </fieldset>
        </article>
      } @empty {
        <p class="card p-6 text-center text-sm text-slate-500">هنوز ولی‌ای برای این دانش‌آموز ثبت نشده است.</p>
      }

      @if (canManage) {
        @if (adding()) {
          <div class="card p-5">
            <h3 class="mb-3 font-bold">افزودن ولی</h3>
            <app-dynamic-form
              [fields]="fields" [errors]="errors()" [generalError]="generalError()" [saving]="saving()"
              [showCancel]="true" submitLabel="افزودن"
              (submitted)="attach($event)" (cancelled)="adding.set(false)"
            />
          </div>
        } @else {
          <button type="button" class="btn btn-secondary" (click)="adding.set(true)">افزودن ولی</button>
        }
      }
    </div>
  `,
})
export class GuardiansTabComponent {
  private svc = inject(StudentService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  student = input.required<Student>();
  changed = output<void>();

  fields = GUARDIAN_FIELDS;
  access = ACCESS;
  relationLabels = RELATION_LABELS;

  adding = signal(false);
  saving = signal(false);
  errors = signal<Record<string, string[]>>({});
  generalError = signal('');

  get canManage(): boolean {
    return this.auth.can('students.manage');
  }

  flag(g: Guardian, key: string): any {
    return (g.pivot as any)?.[key];
  }

  attach(value: Record<string, any>): void {
    this.errors.set({});
    this.generalError.set('');
    this.saving.set(true);
    this.svc.attachGuardian(this.student().id, value).subscribe({
      next: () => {
        this.saving.set(false);
        this.adding.set(false);
        this.toast.success('ولی افزوده شد.');
        this.changed.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        if (e.status === 422 && e.error?.errors) this.errors.set(e.error.errors);
        else this.generalError.set(e.error?.message ?? 'افزودن انجام نشد.');
      },
    });
  }

  toggle(g: Guardian, key: string, checked: boolean): void {
    this.svc.updateGuardian(this.student().id, g.id, { [key]: checked }).subscribe({
      next: () => this.changed.emit(),
      error: () => {
        this.toast.error('تغییر دسترسی انجام نشد.');
        this.changed.emit();
      },
    });
  }

  detach(g: Guardian): void {
    if (!confirm(`اتصال «${g.full_name}» از این دانش‌آموز حذف شود؟`)) return;
    this.svc.detachGuardian(this.student().id, g.id).subscribe({
      next: () => {
        this.toast.success('اتصال حذف شد.');
        this.changed.emit();
      },
      error: () => this.toast.error('حذف انجام نشد.'),
    });
  }
}
