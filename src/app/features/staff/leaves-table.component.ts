import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { FieldDef } from '../../shared/crud.types';
import { DynamicFormComponent } from '../../shared/dynamic-form.component';
import { faDigits } from '../../shared/jalali';
import { JalaliPipe } from '../../shared/jalali.pipe';
import {
  LEAVE_STATUS_LABELS, LEAVE_STATUS_OPTIONS, LEAVE_TYPE_LABELS, LEAVE_TYPE_OPTIONS, leaveStatusClass,
} from './staff.models';
import { StaffService } from './staff.service';

/** فهرست مرخصی، مأموریت و تأخیر؛ هم در پرونده کارمند (staffId) و هم به‌صورت صفحه کلی استفاده می‌شود. */
@Component({
  selector: 'app-leaves-table',
  standalone: true,
  imports: [FormsModule, DynamicFormComponent, JalaliPipe],
  template: `
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <select class="input w-auto" aria-label="وضعیت درخواست" [ngModel]="status()" (ngModelChange)="status.set($event); reload()">
          <option value="">همه وضعیت‌ها</option>
          @for (o of statusOptions; track o.value) { <option [value]="o.value">{{ o.label }}</option> }
        </select>
        @if (canManage && !formOpen()) {
          <button type="button" class="btn btn-primary" (click)="formOpen.set(true)">ثبت درخواست</button>
        }
      </div>

      @if (formOpen()) {
        <div class="card p-5">
          <h3 class="mb-3 font-bold">ثبت مرخصی، مأموریت یا تأخیر</h3>
          <app-dynamic-form
            [fields]="fields()" [value]="initial()" [errors]="errors()" [generalError]="generalError()" [saving]="saving()"
            [showCancel]="true" submitLabel="ثبت" (submitted)="create($event)" (cancelled)="closeForm()"
          />
        </div>
      }

      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[44rem] text-sm">
            <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                @if (!staffId()) { <th class="px-4 py-3 text-start font-medium">کارمند</th> }
                <th class="px-4 py-3 text-start font-medium">نوع</th>
                <th class="px-4 py-3 text-start font-medium">بازه</th>
                <th class="px-4 py-3 text-start font-medium">توضیحات</th>
                <th class="px-4 py-3 text-start font-medium">وضعیت</th>
                <th class="px-4 py-3"><span class="sr-only">عملیات</span></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (l of rows(); track l.id) {
                <tr>
                  @if (!staffId()) { <td data-label="کارمند" class="px-4 py-3 font-medium">{{ l.staff?.full_name }}</td> }
                  <td data-label="نوع" class="px-4 py-3">
                    {{ typeLabels[l.type] }}
                    @if (l.type === 'late' && l.minutes) { <span class="text-slate-500"> ({{ fa(l.minutes) }} دقیقه)</span> }
                  </td>
                  <td data-label="بازه" class="px-4 py-3">
                    {{ l.starts_on | jalali }}
                    @if (l.ends_on !== l.starts_on) { <span> تا {{ l.ends_on | jalali }}</span> }
                  </td>
                  <td data-label="توضیحات" class="px-4 py-3 text-slate-500">{{ l.decision_note || l.reason || '—' }}</td>
                  <td data-label="وضعیت" class="px-4 py-3"><span [class]="badge(l.status)">{{ statusLabels[l.status] }}</span></td>
                  <td data-label="" class="px-4 py-2">
                    <div class="flex justify-end gap-1">
                      @if (l.status === 'pending' && canApprove) {
                        <button type="button" class="btn btn-secondary px-2 py-1" (click)="decide(l, 'approved')">تأیید</button>
                        <button type="button" class="btn btn-danger px-2 py-1" (click)="decide(l, 'rejected')">رد</button>
                      }
                      @if (l.status === 'pending' && canManage) {
                        <button type="button" class="btn btn-ghost px-2 py-1" (click)="remove(l)">حذف</button>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td [attr.colspan]="staffId() ? 5 : 6" class="px-4 py-10 text-center text-slate-500">
                    @if (loading()) { در حال بارگذاری… } @else { درخواستی ثبت نشده است. }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        @if (lastPage() > 1) {
          <div class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-sm dark:border-slate-800">
            <span class="text-slate-500">صفحه {{ fa(page()) }} از {{ fa(lastPage()) }}</span>
            <div class="flex gap-2">
              <button type="button" class="btn btn-secondary" [disabled]="page() <= 1" (click)="go(page() - 1)">قبلی</button>
              <button type="button" class="btn btn-secondary" [disabled]="page() >= lastPage()" (click)="go(page() + 1)">بعدی</button>
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class LeavesTableComponent implements OnInit {
  private svc = inject(StaffService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  /** اگر داده شود، فقط درخواست‌های همین کارمند نمایش و ثبت می‌شود */
  staffId = input<number | null>(null);
  changed = output<void>();

  fa = faDigits;
  statusOptions = LEAVE_STATUS_OPTIONS;
  statusLabels = LEAVE_STATUS_LABELS;
  typeLabels = LEAVE_TYPE_LABELS;
  badge = leaveStatusClass;

  rows = signal<any[]>([]);
  loading = signal(false);
  page = signal(1);
  lastPage = signal(1);
  status = signal('');

  formOpen = signal(false);
  saving = signal(false);
  errors = signal<Record<string, string[]>>({});
  generalError = signal('');

  fields = computed<FieldDef[]>(() => {
    const list: FieldDef[] = [];
    if (!this.staffId()) {
      list.push({
        key: 'staff_id', label: 'کارمند', type: 'select', required: true, full: true,
        optionsFrom: { endpoint: 'staff', labelKey: 'full_name', labelFn: (s) => `${s.full_name} (${s.personnel_code})` },
      });
    }
    list.push(
      { key: 'type', label: 'نوع', type: 'select', required: true, default: 'annual', options: LEAVE_TYPE_OPTIONS },
      { key: 'minutes', label: 'مدت تأخیر (دقیقه)', type: 'number', hint: 'فقط برای نوع «تأخیر»' },
      { key: 'starts_on', label: 'از تاریخ', type: 'date', required: true },
      { key: 'ends_on', label: 'تا تاریخ', type: 'date', required: true },
      { key: 'reason', label: 'توضیحات', type: 'textarea' },
    );
    return list;
  });

  initial = computed(() => (this.staffId() ? { staff_id: this.staffId() } : null));

  get canManage(): boolean {
    return this.auth.can('staff.manage');
  }

  get canApprove(): boolean {
    return this.auth.can('staff.leave.approve');
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    const params: Record<string, any> = { page: this.page(), status: this.status() };
    if (this.staffId()) params['staff_id'] = this.staffId();

    this.svc.leaves(params).subscribe({
      next: (res) => {
        this.rows.set(res.data);
        this.lastPage.set(res.last_page);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت فهرست انجام نشد.');
      },
    });
  }

  reload(): void {
    this.page.set(1);
    this.load();
  }

  go(p: number): void {
    this.page.set(p);
    this.load();
  }

  closeForm(): void {
    this.formOpen.set(false);
    this.errors.set({});
    this.generalError.set('');
  }

  create(value: Record<string, any>): void {
    this.errors.set({});
    this.generalError.set('');
    this.saving.set(true);
    const body = this.staffId() ? { ...value, staff_id: this.staffId() } : value;

    this.svc.createLeave(body).subscribe({
      next: () => {
        this.saving.set(false);
        this.closeForm();
        this.toast.success('درخواست ثبت شد.');
        this.reload();
        this.changed.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        if (e.status === 422 && e.error?.errors) this.errors.set(e.error.errors);
        else this.generalError.set(e.error?.message ?? 'ثبت انجام نشد.');
      },
    });
  }

  decide(l: any, decision: 'approved' | 'rejected'): void {
    let note: string | null = null;
    if (decision === 'rejected') {
      note = prompt('دلیل رد درخواست (اختیاری):');
      if (note === null) return; // انصراف
    }
    this.svc.decideLeave(l.id, decision, note || null).subscribe({
      next: () => {
        this.toast.success(decision === 'approved' ? 'درخواست تأیید شد.' : 'درخواست رد شد.');
        this.load();
        this.changed.emit();
      },
      error: (e: HttpErrorResponse) => this.toast.error(e.error?.message ?? 'عملیات انجام نشد.'),
    });
  }

  remove(l: any): void {
    if (!confirm('این درخواست حذف شود؟')) return;
    this.svc.deleteLeave(l.id).subscribe({
      next: () => {
        this.toast.success('حذف شد.');
        this.load();
      },
      error: (e: HttpErrorResponse) => this.toast.error(e.error?.message ?? 'حذف انجام نشد.'),
    });
  }
}
