import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliDateInputComponent } from '../../shared/jalali-date-input.component';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { CASE_STATUS_LABELS, CaseRow, behaviorBadge } from './behavior.models';
import { BehaviorService } from './behavior.service';

/** پرونده‌های مشاوره (محرمانه) */
@Component({
  selector: 'app-cases-page',
  standalone: true,
  imports: [FormsModule, RouterLink, JalaliPipe, JalaliDateInputComponent],
  template: `
    <div class="mx-auto max-w-5xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">پرونده‌های مشاوره</h1>
          <p class="mt-1 text-sm text-slate-500">دسترسی محدود به مشاور و مدیر — یادداشت‌ها محرمانه‌اند</p>
        </div>
        <button type="button" class="btn btn-primary" (click)="openForm()">پرونده جدید</button>
      </div>

      <div class="mb-3 flex flex-wrap items-center gap-2">
        <select class="input w-36" [ngModel]="status()" (ngModelChange)="setStatus($event)" name="status">
          <option value="">همه</option>
          <option value="open">باز</option>
          <option value="monitoring">در پایش</option>
          <option value="closed">بسته</option>
        </select>
      </div>

      <div class="space-y-2">
        @for (c of rows(); track c.id) {
          <a [routerLink]="['/behavior/cases', c.id]" class="card block p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div class="min-w-0">
                <p class="font-bold">{{ c.title }}</p>
                <p class="mt-1 text-xs text-slate-500">{{ c.student?.first_name }} {{ c.student?.last_name }} · باز: {{ c.opened_on | jalali }}</p>
              </div>
              <div class="flex items-center gap-2">
                <span class="badge">{{ fa(c.sessions_count || 0) }} جلسه</span>
                <span class="badge">{{ fa(c.referrals_count || 0) }} ارجاع</span>
                <span class="badge" [class.badge-ok]="c.status === 'closed'">{{ statusLabels[c.status] }}</span>
              </div>
            </div>
          </a>
        } @empty {
          <p class="card p-10 text-center text-slate-500">@if (loading()) { در حال بارگذاری… } @else { پرونده‌ای با این فیلتر نیست. }</p>
        }
      </div>
    </div>

    @if (formOpen()) {
      <div class="fixed inset-0 z-50 overflow-auto bg-slate-950/50 p-4" role="dialog" aria-modal="true">
        <div class="card mx-auto my-8 w-full max-w-lg p-5">
          <h2 class="mb-4 font-bold">پرونده جدید</h2>

          <label class="label">دانش‌آموز</label>
          <select class="input" [(ngModel)]="form.student_id" name="student">
            <option [ngValue]="null">انتخاب…</option>
            @for (s of students(); track s.id) { <option [ngValue]="s.id">{{ s.full_name }} — {{ s.student_code }}</option> }
          </select>

          <label class="label mt-3">موضوع</label>
          <input class="input" [(ngModel)]="form.title" name="title" />

          <label class="label mt-3">علت ارجاع/تشکیل پرونده</label>
          <textarea class="input" rows="2" [(ngModel)]="form.reason" name="reason"></textarea>

          <label class="label mt-3">تاریخ شروع</label>
          <app-jalali-date-input [(ngModel)]="form.opened_on" name="opened" />

          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="btn btn-secondary" (click)="formOpen.set(false)">انصراف</button>
            <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="save()">ثبت</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class CasesPageComponent {
  private api = inject(BehaviorService);
  private toast = inject(ToastService);

  fa = faDigits;
  badge = behaviorBadge;
  statusLabels = CASE_STATUS_LABELS;

  rows = signal<CaseRow[]>([]);
  students = signal<{ id: number; full_name: string; student_code: string }[]>([]);
  loading = signal(true);
  saving = signal(false);
  formOpen = signal(false);
  status = signal('');

  form: { student_id: number | null; title: string; reason: string; opened_on: string | null } = this.blank();

  constructor() {
    this.load();
    this.api.students().subscribe({ next: (r) => this.students.set(r.data) });
  }

  private blank() {
    return { student_id: null as number | null, title: '', reason: '', opened_on: new Date().toISOString().slice(0, 10) };
  }

  setStatus(v: string): void { this.status.set(v); this.load(); }

  openForm(): void {
    this.form = this.blank();
    this.formOpen.set(true);
  }

  save(): void {
    if (!this.form.student_id) return this.toast.error('دانش‌آموز را انتخاب کنید.');
    if (!this.form.title.trim()) return this.toast.error('موضوع را بنویسید.');

    this.saving.set(true);
    this.api.createCase(this.form).subscribe({
      next: () => {
        this.toast.success('پرونده ثبت شد.');
        this.saving.set(false);
        this.formOpen.set(false);
        this.load();
      },
      error: (e) => {
        this.saving.set(false);
        this.toast.error(e?.error?.message ?? 'ثبت انجام نشد.');
      },
    });
  }

  private load(): void {
    this.loading.set(true);
    const params: Record<string, string> = {};
    if (this.status()) params['status'] = this.status();

    this.api.cases(params).subscribe({
      next: (r) => { this.rows.set(r.data); this.loading.set(false); },
      error: () => { this.loading.set(false); this.toast.error('دریافت پرونده‌ها انجام نشد.'); },
    });
  }
}
