import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { ToastService } from '../../../core/toast.service';
import { FieldDef } from '../../../shared/crud.types';
import { DynamicFormComponent } from '../../../shared/dynamic-form.component';
import { faDigits } from '../../../shared/jalali';
import { JalaliPipe } from '../../../shared/jalali.pipe';
import { Evaluation, Staff } from '../staff.models';
import { StaffService } from '../staff.service';

const SCORE_OPTIONS = [
  { value: 5, label: '۵ — عالی' },
  { value: 4, label: '۴ — خوب' },
  { value: 3, label: '۳ — متوسط' },
  { value: 2, label: '۲ — ضعیف' },
  { value: 1, label: '۱ — بسیار ضعیف' },
];

@Component({
  selector: 'app-evaluations-tab',
  standalone: true,
  imports: [DynamicFormComponent, JalaliPipe],
  template: `
    <div class="space-y-4">
      <p class="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
        ارزیابی‌ها محرمانه‌اند و فقط برای کاربران دارای دسترسی «ارزیابی عملکرد» نمایش داده می‌شوند.
      </p>

      @for (e of evaluations(); track e.id) {
        <article class="card p-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="font-bold">{{ e.evaluated_on | jalali }}@if (e.academic_year) { <span class="font-normal text-slate-500"> — {{ e.academic_year.title }}</span> }</h3>
              <p class="text-xs text-slate-500">ارزیاب: {{ e.evaluator?.name ?? '—' }}</p>
            </div>
            <div class="flex items-center gap-3">
              <span class="rounded-lg bg-brand-50 px-3 py-1 text-sm font-bold text-brand-800 dark:bg-brand-900/40 dark:text-brand-300">میانگین {{ fa(e.overall_score) }} از ۵</span>
              <button type="button" class="btn btn-danger px-2 py-1" (click)="remove(e)">حذف</button>
            </div>
          </div>

          <ul class="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            @for (c of criteriaList(); track c.key) {
              <li class="flex justify-between gap-3"><span>{{ c.label }}</span><strong>{{ fa(e.scores[c.key] ?? 0) }}</strong></li>
            }
          </ul>
          @if (e.strengths) { <p class="mt-3 text-sm"><span class="text-slate-500">نقاط قوت:</span> {{ e.strengths }}</p> }
          @if (e.improvements) { <p class="mt-1 text-sm"><span class="text-slate-500">موارد قابل بهبود:</span> {{ e.improvements }}</p> }
        </article>
      } @empty {
        <p class="card p-6 text-center text-sm text-slate-500">@if (loading()) { در حال بارگذاری… } @else { هنوز ارزیابی‌ای ثبت نشده است. }</p>
      }

      @if (formOpen()) {
        <div class="card p-5">
          <h3 class="mb-3 font-bold">ثبت ارزیابی جدید</h3>
          <app-dynamic-form
            [fields]="fields()" [errors]="errors()" [generalError]="generalError()" [saving]="saving()"
            [showCancel]="true" submitLabel="ثبت ارزیابی" (submitted)="save($event)" (cancelled)="formOpen.set(false)"
          />
        </div>
      } @else if (criteriaList().length) {
        <button type="button" class="btn btn-secondary" (click)="formOpen.set(true)">ثبت ارزیابی جدید</button>
      }
    </div>
  `,
})
export class EvaluationsTabComponent implements OnInit {
  private svc = inject(StaffService);
  private toast = inject(ToastService);

  staff = input.required<Staff>();
  fa = faDigits;

  evaluations = signal<Evaluation[]>([]);
  criteria = signal<Record<string, string>>({});
  loading = signal(true);
  formOpen = signal(false);
  saving = signal(false);
  errors = signal<Record<string, string[]>>({});
  generalError = signal('');

  criteriaList = computed(() => Object.entries(this.criteria()).map(([key, label]) => ({ key, label })));

  fields = computed<FieldDef[]>(() => [
    { key: 'evaluated_on', label: 'تاریخ ارزیابی', type: 'date', required: true },
    { key: 'academic_year_id', label: 'سال تحصیلی', type: 'select', optionsFrom: { endpoint: 'structure/academic-years', labelKey: 'title' } },
    ...this.criteriaList().map<FieldDef>((c) => ({ key: 'score_' + c.key, label: c.label, type: 'select', required: true, options: SCORE_OPTIONS })),
    { key: 'strengths', label: 'نقاط قوت', type: 'textarea' },
    { key: 'improvements', label: 'موارد قابل بهبود', type: 'textarea' },
  ]);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.svc.evaluations(this.staff().id).subscribe({
      next: (r) => {
        this.evaluations.set(r.data);
        this.criteria.set(r.criteria);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت ارزیابی‌ها انجام نشد.');
      },
    });
  }

  save(value: Record<string, any>): void {
    this.errors.set({});
    this.generalError.set('');

    const scores: Record<string, number> = {};
    for (const c of this.criteriaList()) scores[c.key] = value['score_' + c.key];

    this.saving.set(true);
    this.svc
      .addEvaluation(this.staff().id, {
        evaluated_on: value['evaluated_on'],
        academic_year_id: value['academic_year_id'],
        strengths: value['strengths'],
        improvements: value['improvements'],
        scores,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.formOpen.set(false);
          this.toast.success('ارزیابی ثبت شد.');
          this.load();
        },
        error: (e: HttpErrorResponse) => {
          this.saving.set(false);
          if (e.status === 422 && e.error?.errors) this.errors.set(e.error.errors);
          else this.generalError.set(e.error?.message ?? 'ثبت انجام نشد.');
        },
      });
  }

  remove(e: Evaluation): void {
    if (!confirm('این ارزیابی حذف شود؟')) return;
    this.svc.deleteEvaluation(this.staff().id, e.id).subscribe({
      next: () => {
        this.toast.success('حذف شد.');
        this.load();
      },
      error: () => this.toast.error('حذف انجام نشد.'),
    });
  }
}
