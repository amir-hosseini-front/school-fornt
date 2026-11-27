import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';
import { ToastService } from '../../../core/toast.service';
import { LineChartComponent } from '../../../shared/charts.component';
import { FieldDef } from '../../../shared/crud.types';
import { DynamicFormComponent } from '../../../shared/dynamic-form.component';
import { faDigits } from '../../../shared/jalali';
import { JalaliPipe } from '../../../shared/jalali.pipe';
import { KIND_LABELS } from '../../grades/grades.models';
import { GradesService } from '../../grades/grades.service';
import { Student } from '../student.models';

const REWARD_FIELDS: FieldDef[] = [
  { key: 'kind', label: 'نوع', type: 'select', required: true, default: 'praise', options: [{ value: 'praise', label: 'تشویق' }, { value: 'point', label: 'امتیاز آموزشی' }] },
  { key: 'reward_date', label: 'تاریخ', type: 'date', required: true },
  { key: 'title', label: 'عنوان', type: 'text', required: true, full: true },
  { key: 'points', label: 'امتیاز', type: 'number', default: 0, hint: 'عدد منفی برای کسر امتیاز' },
];

@Component({
  selector: 'app-student-grades-tab',
  standalone: true,
  imports: [FormsModule, RouterLink, LineChartComponent, DynamicFormComponent, JalaliPipe],
  template: `
    @if (progress(); as p) {
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div class="card p-3"><p class="text-xs text-slate-500">معدل آخرین ترم</p><p class="text-xl font-bold">{{ p.compare.current === null ? '—' : fa(p.compare.current) }}</p></div>
        <div class="card p-3"><p class="text-xs text-slate-500">ترم قبل</p><p class="text-xl font-bold">{{ p.compare.previous === null ? '—' : fa(p.compare.previous) }}</p></div>
        <div class="card p-3">
          <p class="text-xs text-slate-500">تغییر نسبت به خودش</p>
          <p class="text-xl font-bold" [class]="p.compare.change === null ? '' : p.compare.change < 0 ? 'text-red-700 dark:text-red-400' : 'text-brand-700 dark:text-brand-400'">{{ p.compare.change === null ? '—' : (p.compare.change > 0 ? '+' : '') + fa(p.compare.change) }}</p>
        </div>
        <div class="card p-3"><p class="text-xs text-slate-500">معدل کل</p><p class="text-xl font-bold">{{ p.overall_average === null ? '—' : fa(p.overall_average) }}</p></div>
      </div>

      <section class="card mt-5 p-4" aria-labelledby="gp-h">
        <h2 id="gp-h" class="mb-2 font-bold">نمودار پیشرفت (معدل هر ترم)</h2>
        @if (p.series.length) { <app-line-chart [points]="chartPoints()" [max]="p.scheme.max" [pass]="p.scheme.pass" /> } @else { <p class="py-6 text-center text-sm text-slate-500">هنوز نمره تأییدشده‌ای ثبت نشده است.</p> }
        @if (p.years.length) { <p class="mt-2 text-xs text-slate-500">معدل سال‌ها: @for (y of p.years; track y.year_id) { <span class="me-3">{{ y.title }}: <strong>{{ y.average === null ? '—' : fa(y.average) }}</strong></span> }</p> }
      </section>

      @if (p.subjects.length) {
        <section class="card mt-5 overflow-hidden" aria-labelledby="gs-h">
          <h2 id="gs-h" class="border-b border-slate-200 px-5 py-3 font-bold dark:border-slate-800">نمره دروس در هر ترم</h2>
          <div class="overflow-x-auto">
            <table class="rtable w-full min-w-[30rem] text-sm">
              <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                <tr><th class="px-4 py-3 text-start font-medium">درس</th>@for (t of p.terms; track t.id) { <th class="px-4 py-3 text-start font-medium">{{ t.title }}</th> }</tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                @for (s of p.subjects; track s.subject_id) {
                  <tr>
                    <td class="px-4 py-2.5 font-medium" data-label="درس">{{ s.name }}</td>
                    @for (t of p.terms; track t.id) { <td class="px-4 py-2.5" [attr.data-label]="t.title">{{ s.finals[t.id] === undefined || s.finals[t.id] === null ? '—' : fa(s.finals[t.id]) }}</td> }
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }
    } @else {
      <p class="text-center text-sm text-slate-500">{{ error() || 'در حال بارگذاری…' }}</p>
    }

    <section class="card mt-5 p-5" aria-labelledby="rc-h">
      <h2 id="rc-h" class="mb-3 font-bold">کارنامه</h2>
      <div class="grid gap-3 sm:grid-cols-3">
        <select class="input" aria-label="ترم" [ngModel]="termId()" (ngModelChange)="termId.set($event)" name="term"><option [ngValue]="null">ترم</option>@for (t of terms(); track t.id) { <option [ngValue]="t.id">{{ t.academic_year?.title }} — {{ t.title }}</option> }</select>
        <select class="input" aria-label="نوع" [ngModel]="kind()" (ngModelChange)="kind.set($event)" name="kind"><option value="midterm">میان‌ترم</option><option value="final">پایان‌ترم</option></select>
        <a class="btn btn-primary" [class.pointer-events-none]="!termId()" [class.opacity-50]="!termId()" [routerLink]="['/grades/report-cards/preview']" [queryParams]="{ student_id: student().id, term_id: termId(), kind: kind() }">پیش‌نمایش کارنامه</a>
      </div>
      <h3 class="mb-2 mt-4 text-sm font-bold">کارنامه‌های صادرشده</h3>
      <ul class="divide-y divide-slate-100 text-sm dark:divide-slate-800">
        @for (c of cards(); track c.id) {
          <li class="flex flex-wrap items-center justify-between gap-2 py-2"><span>{{ c.academic_year }} — {{ c.term }} — {{ kinds[c.kind] }} <span class="text-xs text-slate-500">(نسخه {{ c.version }})</span></span><a [routerLink]="['/grades/report-cards', c.id]" class="btn btn-secondary px-2 py-1">مشاهده</a></li>
        } @empty {
          <li class="py-2 text-slate-500">کارنامه‌ای صادر نشده است.</li>
        }
      </ul>
    </section>

    <section class="card mt-5 p-5" aria-labelledby="rw-h">
      <h2 id="rw-h" class="mb-1 font-bold">تشویق و امتیازهای آموزشی</h2>
      <p class="mb-3 text-sm text-slate-500">مجموع امتیاز: <strong>{{ fa(totalPoints()) }}</strong></p>
      <ul class="divide-y divide-slate-100 text-sm dark:divide-slate-800">
        @for (r of rewards(); track r.id) {
          <li class="flex flex-wrap items-center justify-between gap-2 py-2">
            <span>{{ r.title }} <span class="badge ms-1">{{ r.kind === 'praise' ? 'تشویق' : 'امتیاز' }}</span><span class="block text-xs text-slate-500">{{ r.reward_date | jalali }} · {{ fa(r.points) }} امتیاز</span></span>
            @if (canRecord) { <button type="button" class="btn btn-danger px-2 py-1" (click)="removeReward(r)">حذف</button> }
          </li>
        } @empty {
          <li class="py-2 text-slate-500">موردی ثبت نشده است.</li>
        }
      </ul>
      @if (canRecord) {
        @if (formOpen()) {
          <div class="mt-4 rounded-lg border border-slate-200 p-4 dark:border-slate-800">
            <app-dynamic-form [fields]="rewardFields" [errors]="errors()" [generalError]="general()" [saving]="saving()" [showCancel]="true" submitLabel="ثبت" (submitted)="addReward($event)" (cancelled)="formOpen.set(false)" />
          </div>
        } @else {
          <button type="button" class="btn btn-secondary mt-3" (click)="formOpen.set(true)">ثبت تشویق یا امتیاز</button>
        }
      }
    </section>
  `,
})
export class StudentGradesTabComponent implements OnInit {
  private api = inject(GradesService);
  private lookups = inject(ApiService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  student = input.required<Student>();

  fa = faDigits;
  kinds = KIND_LABELS;
  rewardFields = REWARD_FIELDS;

  progress = signal<any | null>(null);
  error = signal('');
  terms = signal<any[]>([]);
  cards = signal<any[]>([]);
  rewards = signal<any[]>([]);
  totalPoints = signal(0);
  termId = signal<number | null>(null);
  kind = signal<'midterm' | 'final'>('midterm');
  formOpen = signal(false);
  saving = signal(false);
  errors = signal<Record<string, string[]>>({});
  general = signal('');

  chartPoints = computed(() => (this.progress()?.series ?? []).map((s: any) => ({ label: s.label, value: s.average })));

  get canRecord(): boolean {
    return this.auth.can('grades.record|grades.approve');
  }

  ngOnInit(): void {
    const id = this.student().id;
    this.api.progress(id).subscribe({
      next: (p) => this.progress.set(p),
      error: (e: HttpErrorResponse) => this.error.set(e.status === 403 ? 'دسترسی به نمرات این دانش‌آموز مجاز نیست.' : 'دریافت اطلاعات انجام نشد.'),
    });
    this.lookups.all('structure/terms').subscribe({ next: (r) => this.terms.set(r.data), error: () => {} });
    this.api.cards({ student_id: id }).subscribe({ next: (r) => this.cards.set(r.data), error: () => {} });
    this.loadRewards();
  }

  private loadRewards(): void {
    this.api.rewards(this.student().id).subscribe({
      next: (r) => {
        this.rewards.set(r.data);
        this.totalPoints.set(r.total_points);
      },
      error: () => {},
    });
  }

  addReward(value: Record<string, any>): void {
    this.errors.set({});
    this.general.set('');
    this.saving.set(true);
    this.api.addReward(this.student().id, { ...value, points: value['points'] ?? 0 }).subscribe({
      next: () => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.toast.success('ثبت شد.');
        this.loadRewards();
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        if (e.status === 422 && e.error?.errors) this.errors.set(e.error.errors);
        else this.general.set(e.error?.message ?? 'ثبت انجام نشد.');
      },
    });
  }

  removeReward(r: any): void {
    if (!confirm('این مورد حذف شود؟')) return;
    this.api.deleteReward(this.student().id, r.id).subscribe({ next: () => this.loadRewards(), error: (e) => this.toast.error(e.error?.message ?? 'حذف انجام نشد.') });
  }
}
