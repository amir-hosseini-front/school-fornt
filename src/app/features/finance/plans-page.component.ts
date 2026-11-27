import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { faDigits, faMoney } from '../../shared/jalali';
import { JalaliDateInputComponent } from '../../shared/jalali-date-input.component';
import { FinancePlan, FinancePlanItem, PLAN_ITEM_KIND_LABELS } from './finance.models';
import { FinanceService } from './finance.service';

/** تعرفه‌های شهریه: تعریف اقلام، اقساط و تخصیص به کلاس/پایه */
@Component({
  selector: 'app-finance-plans',
  standalone: true,
  imports: [FormsModule, JalaliDateInputComponent],
  template: `
    <div class="mx-auto max-w-6xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">تعرفه‌های شهریه</h1>
          <p class="mt-1 text-sm text-slate-500">اقلام شهریه (شهریه، ثبت‌نام، خدمات) و تعداد اقساط</p>
        </div>
        <button type="button" class="btn btn-primary" (click)="openForm()">تعرفه جدید</button>
      </div>

      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[52rem] text-sm">
            <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">عنوان</th>
                <th class="px-4 py-3 text-start font-medium">پایه / کلاس</th>
                <th class="px-4 py-3 text-start font-medium">مبلغ کل</th>
                <th class="px-4 py-3 text-start font-medium">اقساط</th>
                <th class="px-4 py-3 text-start font-medium">تخصیص‌یافته</th>
                <th class="px-4 py-3 text-start font-medium">وضعیت</th>
                <th class="px-4 py-3"><span class="sr-only">عملیات</span></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (p of rows(); track p.id) {
                <tr>
                  <td class="px-4 py-3" data-label="عنوان">
                    <p class="font-medium">{{ p.title }}</p>
                    <p class="text-xs text-slate-500">{{ p.items.length }} قلم</p>
                  </td>
                  <td class="px-4 py-3" data-label="پایه/کلاس">{{ p.grade?.name || p.classroom?.name || 'کل مدرسه' }}</td>
                  <td class="px-4 py-3 font-medium" data-label="مبلغ کل">{{ money(p.total) }}</td>
                  <td class="px-4 py-3" data-label="اقساط">{{ fa(p.installment_count) }}</td>
                  <td class="px-4 py-3" data-label="تخصیص">@if (p.assigned) { <span class="badge badge-ok">{{ fa(p.assigned) }}</span> } @else { — }</td>
                  <td class="px-4 py-3" data-label="وضعیت">
                    <span class="badge" [class.badge-ok]="p.is_active">{{ p.is_active ? 'فعال' : 'غیرفعال' }}</span>
                  </td>
                  <td class="px-4 py-2" data-label="">
                    <div class="flex flex-wrap justify-end gap-1">
                      <button type="button" class="btn btn-secondary px-2 py-1" (click)="openAssign(p)">تخصیص</button>
                      <button type="button" class="btn btn-ghost px-2 py-1" (click)="openForm(p)">ویرایش</button>
                      <button type="button" class="btn btn-danger px-2 py-1" (click)="remove(p)">حذف</button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="7" class="px-4 py-10 text-center text-slate-500">@if (loading()) { در حال بارگذاری… } @else { تعرفه‌ای ثبت نشده است. }</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>

    @if (formOpen()) {
      <div class="fixed inset-0 z-50 overflow-auto bg-slate-950/50 p-4" role="dialog" aria-modal="true">
        <div class="card mx-auto my-8 w-full max-w-2xl p-5">
          <h2 class="mb-4 font-bold">{{ editingId() ? 'ویرایش تعرفه' : 'تعرفه جدید' }}</h2>

          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label class="label">عنوان</label>
              <input class="input" [(ngModel)]="form.title" name="title" placeholder="شهریه پایه هفتم" />
            </div>
            <div>
              <label class="label">سال تحصیلی</label>
              <select class="input" [(ngModel)]="form.academic_year_id" name="year">
                <option [ngValue]="null">انتخاب…</option>
                @for (y of years(); track y.id) { <option [ngValue]="y.id">{{ y.title }}</option> }
              </select>
            </div>
            <div>
              <label class="label">پایه (اختیاری)</label>
              <select class="input" [(ngModel)]="form.grade_id" name="grade">
                <option [ngValue]="null">همه</option>
                @for (g of grades(); track g.id) { <option [ngValue]="g.id">{{ g.name }}</option> }
              </select>
            </div>
            <div>
              <label class="label">کلاس (اختیاری)</label>
              <select class="input" [(ngModel)]="form.classroom_id" name="classroom">
                <option [ngValue]="null">همه</option>
                @for (c of classrooms(); track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
              </select>
            </div>
            <div>
              <label class="label">تعداد اقساط</label>
              <input class="input" type="number" min="1" max="24" [(ngModel)]="form.installment_count" name="count" />
            </div>
            <div>
              <label class="label">سررسید قسط اول</label>
              <app-jalali-date-input [(ngModel)]="form.first_due_date" name="due" />
            </div>
          </div>

          <label class="label mt-3">توضیحات</label>
          <textarea class="input" rows="2" [(ngModel)]="form.description" name="description"></textarea>

          <div class="mt-4">
            <div class="mb-2 flex items-center justify-between">
              <h3 class="text-sm font-bold">اقلام شهریه</h3>
              <button type="button" class="btn btn-ghost px-2 py-1" (click)="addItem()">افزودن قلم</button>
            </div>
            <div class="space-y-2">
              @for (it of form.items; track $index) {
                <div class="flex flex-wrap items-center gap-2">
                  <input class="input flex-1" [(ngModel)]="it.title" [name]="'it-title-' + $index" placeholder="عنوان قلم" />
                  <select class="input w-32" [(ngModel)]="it.kind" [name]="'it-kind-' + $index">
                    @for (k of kinds; track k) { <option [value]="k">{{ kindLabels[k] }}</option> }
                  </select>
                  <input class="input w-40" type="number" min="0" [(ngModel)]="it.amount" [name]="'it-amount-' + $index" placeholder="مبلغ (ریال)" />
                  <button type="button" class="btn btn-danger px-2 py-1" (click)="removeItem($index)" [disabled]="form.items.length === 1">حذف</button>
                </div>
              }
            </div>
            <p class="mt-2 text-sm text-slate-600 dark:text-slate-400">جمع اقلام: <span class="font-bold">{{ money(total()) }}</span></p>
          </div>

          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="btn btn-secondary" (click)="formOpen.set(false)">انصراف</button>
            <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="save()">ذخیره</button>
          </div>
        </div>
      </div>
    }

    @if (assigning(); as p) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
        <div class="card w-full max-w-md p-5">
          <h2 class="mb-1 font-bold">تخصیص تعرفه</h2>
          <p class="mb-4 text-sm text-slate-500">{{ p.title }} — برای هر دانش‌آموز یک شهریه با {{ fa(p.installment_count) }} قسط ساخته می‌شود.</p>

          <label class="label">دامنه</label>
          <select class="input" [(ngModel)]="assignType" name="assignType">
            <option value="all">همه دانش‌آموزان فعال</option>
            <option value="grade">یک پایه</option>
            <option value="classroom">یک کلاس</option>
          </select>

          @if (assignType === 'grade') {
            <label class="label mt-3">پایه</label>
            <select class="input" [(ngModel)]="assignGrade" name="assignGrade">
              <option [ngValue]="null">انتخاب…</option>
              @for (g of grades(); track g.id) { <option [ngValue]="g.id">{{ g.name }}</option> }
            </select>
          }
          @if (assignType === 'classroom') {
            <label class="label mt-3">کلاس</label>
            <select class="input" [(ngModel)]="assignClass" name="assignClass">
              <option [ngValue]="null">انتخاب…</option>
              @for (c of classrooms(); track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
            </select>
          }

          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="btn btn-secondary" (click)="assigning.set(null)">انصراف</button>
            <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="assign()">تخصیص</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class FinancePlansComponent {
  private api = inject(FinanceService);
  private toast = inject(ToastService);

  fa = faDigits;
  money = faMoney;
  kinds: FinancePlanItem['kind'][] = ['tuition', 'registration', 'service', 'other'];
  kindLabels = PLAN_ITEM_KIND_LABELS;

  rows = signal<FinancePlan[]>([]);
  years = signal<{ id: number; title: string }[]>([]);
  grades = signal<{ id: number; name: string }[]>([]);
  classrooms = signal<{ id: number; name: string }[]>([]);

  loading = signal(true);
  saving = signal(false);
  formOpen = signal(false);
  editingId = signal<number | null>(null);
  assigning = signal<FinancePlan | null>(null);

  assignType: 'all' | 'grade' | 'classroom' = 'all';
  assignGrade: number | null = null;
  assignClass: number | null = null;

  form: {
    title: string;
    academic_year_id: number | null;
    grade_id: number | null;
    classroom_id: number | null;
    installment_count: number;
    first_due_date: string | null;
    description: string;
    is_active: boolean;
    items: FinancePlanItem[];
  } = this.blank();

  constructor() {
    this.load();
    this.api.years().subscribe({ next: (r) => this.years.set(r.data) });
    this.api.gradesList().subscribe({ next: (r) => this.grades.set(r.data) });
    this.api.classroomsList().subscribe({ next: (r) => this.classrooms.set(r.data) });
  }

  private blank() {
    return {
      title: '',
      academic_year_id: null as number | null,
      grade_id: null as number | null,
      classroom_id: null as number | null,
      installment_count: 4,
      first_due_date: null as string | null,
      description: '',
      is_active: true,
      items: [{ title: 'شهریه سال تحصیلی', kind: 'tuition' as const, amount: 0 }],
    };
  }

  total(): number {
    return this.form.items.reduce((s, i) => s + (Number(i.amount) || 0), 0);
  }

  openForm(p?: FinancePlan): void {
    if (p) {
      this.editingId.set(p.id);
      this.form = {
        title: p.title,
        academic_year_id: p.academic_year_id,
        grade_id: p.grade?.id ?? null,
        classroom_id: p.classroom?.id ?? null,
        installment_count: p.installment_count,
        first_due_date: p.first_due_date,
        description: p.description ?? '',
        is_active: p.is_active,
        items: p.items.map((i) => ({ title: i.title, kind: i.kind, amount: Number(i.amount) })),
      };
    } else {
      this.editingId.set(null);
      this.form = this.blank();
      if (this.years().length) this.form.academic_year_id = this.years()[0].id;
    }
    this.formOpen.set(true);
  }

  addItem(): void {
    this.form.items.push({ title: '', kind: 'service', amount: 0 });
  }

  removeItem(i: number): void {
    this.form.items.splice(i, 1);
  }

  save(): void {
    if (!this.form.title.trim()) return this.toast.error('عنوان تعرفه را بنویسید.');
    if (!this.form.academic_year_id) return this.toast.error('سال تحصیلی را انتخاب کنید.');
    if (!this.form.items.some((i) => i.title.trim() && Number(i.amount) > 0)) return this.toast.error('دست‌کم یک قلم با مبلغ بنویسید.');

    const body = {
      ...this.form,
      description: this.form.description || null,
      items: this.form.items.filter((i) => i.title.trim()).map((i) => ({ ...i, amount: Number(i.amount) })),
    };

    this.saving.set(true);
    const id = this.editingId();
    const req = id ? this.api.updatePlan(id, body) : this.api.createPlan(body);
    req.subscribe({
      next: () => {
        this.toast.success(id ? 'تعرفه ویرایش شد.' : 'تعرفه ثبت شد.');
        this.saving.set(false);
        this.formOpen.set(false);
        this.load();
      },
      error: (e) => {
        this.saving.set(false);
        this.toast.error(e?.error?.message ?? 'ذخیره انجام نشد.');
      },
    });
  }

  openAssign(p: FinancePlan): void {
    this.assignType = 'all';
    this.assignGrade = p.grade?.id ?? null;
    this.assignClass = p.classroom?.id ?? null;
    this.assigning.set(p);
  }

  assign(): void {
    const p = this.assigning();
    if (!p) return;

    const body: Record<string, unknown> = { type: this.assignType };
    if (this.assignType === 'grade') {
      if (!this.assignGrade) return this.toast.error('پایه را انتخاب کنید.');
      body['grade_id'] = this.assignGrade;
    }
    if (this.assignType === 'classroom') {
      if (!this.assignClass) return this.toast.error('کلاس را انتخاب کنید.');
      body['classroom_id'] = this.assignClass;
    }

    this.saving.set(true);
    this.api.assignPlan(p.id, body).subscribe({
      next: (r) => {
        this.toast.success(`شهریه ساخته شد: ${r.created} مورد، ${r.skipped} رد شد.`);
        this.saving.set(false);
        this.assigning.set(null);
        this.load();
      },
      error: (e) => {
        this.saving.set(false);
        this.toast.error(e?.error?.message ?? 'تخصیص انجام نشد.');
      },
    });
  }

  remove(p: FinancePlan): void {
    if (!confirm('این تعرفه حذف شود؟')) return;
    this.api.deletePlan(p.id).subscribe({
      next: () => { this.toast.success('حذف شد.'); this.load(); },
      error: (e) => this.toast.error(e?.error?.message ?? 'حذف انجام نشد.'),
    });
  }

  private load(): void {
    this.loading.set(true);
    this.api.plans().subscribe({
      next: (r) => { this.rows.set(r.data); this.loading.set(false); },
      error: () => { this.loading.set(false); this.toast.error('دریافت تعرفه‌ها انجام نشد.'); },
    });
  }
}
