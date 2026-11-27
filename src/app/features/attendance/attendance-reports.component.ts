import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { JalaliDateInputComponent } from '../../shared/jalali-date-input.component';
import { faDigits } from '../../shared/jalali';
import { percentClass } from './attendance.models';
import { AttendanceService } from './attendance.service';

type Kind = 'students' | 'classes' | 'periods' | 'staff';

interface Col {
  key: string;
  label: string;
  percent?: boolean;
}

const DAILY_COLS: Col[] = [
  { key: 'days', label: 'روز ثبت‌شده' },
  { key: 'present', label: 'حاضر' },
  { key: 'late', label: 'تأخیر' },
  { key: 'excused', label: 'غیبت موجه' },
  { key: 'unexcused', label: 'غیبت غیرموجه' },
  { key: 'early_leave', label: 'خروج زودهنگام' },
  { key: 'percent', label: 'درصد حضور', percent: true },
];

@Component({
  selector: 'app-attendance-reports',
  standalone: true,
  imports: [FormsModule, JalaliDateInputComponent],
  template: `
    <div class="mx-auto max-w-5xl">
      <h1 class="mb-4 text-xl font-bold">گزارش‌های حضور و غیاب</h1>

      <div class="mb-5 overflow-x-auto border-b border-slate-200 dark:border-slate-800" role="tablist">
        <div class="flex min-w-max gap-1">
          @for (t of tabs(); track t.id) {
            <button type="button" role="tab" [attr.aria-selected]="kind() === t.id"
              class="-mb-px border-b-2 px-4 py-2.5 text-sm font-medium"
              [class]="kind() === t.id ? 'border-brand-600 text-brand-800 dark:border-brand-400 dark:text-brand-300' : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'"
              (click)="select(t.id)">{{ t.label }}</button>
          }
        </div>
      </div>

      <div class="card mb-4 grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div><span class="label">از تاریخ</span><app-jalali-date-input name="from" [ngModel]="from()" (ngModelChange)="from.set($event)" /></div>
        <div><span class="label">تا تاریخ</span><app-jalali-date-input name="to" [ngModel]="to()" (ngModelChange)="to.set($event)" /></div>
        @if (kind() === 'students' || kind() === 'periods') {
          <div>
            <label class="label" for="ar-class">کلاس</label>
            <select id="ar-class" class="input" [ngModel]="classroomId()" (ngModelChange)="classroomId.set($event)">
              <option [ngValue]="null">همه کلاس‌ها</option>
              @for (c of classrooms(); track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
            </select>
          </div>
        }
        @if (kind() === 'periods') {
          <div>
            <label class="label" for="ar-by">گزارش بر اساس</label>
            <select id="ar-by" class="input" [ngModel]="by()" (ngModelChange)="by.set($event)">
              <option value="subject">درس</option>
              <option value="staff">معلم</option>
            </select>
          </div>
        }
        <div class="sm:col-span-2 lg:col-span-4"><button type="button" class="btn btn-primary" [disabled]="loading()" (click)="load()">نمایش گزارش</button></div>
      </div>

      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[40rem] text-sm">
            <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">{{ nameLabel() }}</th>
                @for (c of cols(); track c.key) { <th class="px-4 py-3 text-start font-medium">{{ c.label }}</th> }
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (r of rows(); track $index) {
                <tr>
                  <td class="px-4 py-3 font-medium" [attr.data-label]="nameLabel()">{{ r.name }}@if (r.classroom) { <span class="block text-xs font-normal text-slate-500">{{ r.classroom }}</span> }</td>
                  @for (c of cols(); track c.key) {
                    <td class="px-4 py-3" [attr.data-label]="c.label">
                      @if (c.percent) { <span [class]="pc(r[c.key])">{{ r[c.key] === null ? '—' : fa(r[c.key]) + '٪' }}</span> } @else { {{ fa(r[c.key] ?? 0) }} }
                    </td>
                  }
                </tr>
              } @empty {
                <tr><td [attr.colspan]="cols().length + 1" class="px-4 py-10 text-center text-slate-500">@if (loading()) { در حال بارگذاری… } @else { داده‌ای در این بازه ثبت نشده است. }</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class AttendanceReportsComponent implements OnInit {
  private api = inject(AttendanceService);
  private lookups = inject(ApiService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  fa = faDigits;
  pc = percentClass;

  kind = signal<Kind>('students');
  from = signal<string | null>(this.daysAgo(30));
  to = signal<string | null>(this.daysAgo(0));
  classroomId = signal<number | null>(null);
  by = signal<'subject' | 'staff'>('subject');
  classrooms = signal<any[]>([]);
  rows = signal<any[]>([]);
  loading = signal(false);

  tabs = computed(() => {
    const list: { id: Kind; label: string }[] = [
      { id: 'students', label: 'دانش‌آموزان' },
      { id: 'classes', label: 'کلاس‌ها' },
      { id: 'periods', label: 'زنگ‌ها (درس / معلم)' },
    ];
    if (this.auth.can('attendance.manage')) list.push({ id: 'staff', label: 'کارکنان' });
    return list;
  });

  cols = computed<Col[]>(() => {
    switch (this.kind()) {
      case 'periods':
        return [
          { key: 'total', label: 'کل ثبت‌ها' },
          { key: 'present', label: 'حاضر' },
          { key: 'late', label: 'تأخیر' },
          { key: 'absent', label: 'غایب' },
          { key: 'excused', label: 'موجه' },
          { key: 'percent', label: 'درصد حضور', percent: true },
        ];
      case 'staff':
        return [...DAILY_COLS.slice(0, 6), { key: 'late_minutes', label: 'دقیقه تأخیر' }, DAILY_COLS[6]];
      default:
        return DAILY_COLS;
    }
  });

  nameLabel = computed(() => ({ students: 'دانش‌آموز', classes: 'کلاس', periods: this.by() === 'staff' ? 'معلم' : 'درس', staff: 'کارمند' } as Record<string, string>)[this.kind()]);

  ngOnInit(): void {
    this.lookups.all('structure/classrooms').subscribe({ next: (r) => this.classrooms.set(r.data), error: () => {} });
    this.load();
  }

  select(k: Kind): void {
    this.kind.set(k);
    this.rows.set([]);
    this.load();
  }

  load(): void {
    this.loading.set(true);
    const params: Record<string, any> = { from: this.from(), to: this.to() };
    if (this.kind() === 'students' || this.kind() === 'periods') params['classroom_id'] = this.classroomId();
    if (this.kind() === 'periods') params['by'] = this.by();

    this.api.report(this.kind(), params).subscribe({
      next: (r) => {
        this.rows.set(r.data);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت گزارش انجام نشد.');
      },
    });
  }

  private daysAgo(n: number): string {
    const d = new Date(Date.now() - n * 86400000);
    const p = (x: number) => String(x).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
}
