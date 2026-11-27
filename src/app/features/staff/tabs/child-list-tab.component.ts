import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, output, signal } from '@angular/core';
import { AuthService } from '../../../core/auth.service';
import { ToastService } from '../../../core/toast.service';
import { DynamicFormComponent } from '../../../shared/dynamic-form.component';
import { JalaliPipe } from '../../../shared/jalali.pipe';
import { Staff } from '../staff.models';
import { StaffService } from '../staff.service';
import { ChildColumn, ChildTabConfig } from './staff-tabs.config';

/** تب عمومی برای مدارک تحصیلی، مسئولیت‌ها و دوره‌های آموزشی */
@Component({
  selector: 'app-child-list-tab',
  standalone: true,
  imports: [DynamicFormComponent, JalaliPipe],
  template: `
    <div class="space-y-4">
      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[34rem] text-sm">
            <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                @for (c of config().columns; track c.key) { <th class="px-4 py-3 text-start font-medium">{{ c.label }}</th> }
                @if (canManage) { <th class="w-32 px-4 py-3"><span class="sr-only">عملیات</span></th> }
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (row of config().items(staff()); track row.id) {
                <tr>
                  @for (c of config().columns; track c.key) {
                    <td [attr.data-label]="c.label" class="px-4 py-3">
                      @if (c.type === 'date') { {{ row[c.key] | jalali }} } @else { {{ text(row, c) }} }
                    </td>
                  }
                  @if (canManage) {
                    <td data-label="" class="px-4 py-2">
                      <div class="flex justify-end gap-1">
                        <button type="button" class="btn btn-ghost px-2 py-1" (click)="edit(row)">ویرایش</button>
                        <button type="button" class="btn btn-danger px-2 py-1" (click)="remove(row)">حذف</button>
                      </div>
                    </td>
                  }
                </tr>
              } @empty {
                <tr><td [attr.colspan]="config().columns.length + (canManage ? 1 : 0)" class="px-4 py-10 text-center text-slate-500">{{ config().empty }}</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      @if (canManage) {
        @if (formOpen()) {
          <div class="card p-5">
            <h3 class="mb-3 font-bold">{{ editing() ? 'ویرایش' : 'افزودن' }} {{ config().title }}</h3>
            <app-dynamic-form
              [fields]="config().fields" [value]="editing()" [errors]="errors()" [generalError]="generalError()" [saving]="saving()"
              [showCancel]="true" submitLabel="ذخیره" (submitted)="save($event)" (cancelled)="close()"
            />
          </div>
        } @else {
          <button type="button" class="btn btn-secondary" (click)="openNew()">{{ config().addLabel }}</button>
        }
      }
    </div>
  `,
})
export class ChildListTabComponent {
  private svc = inject(StaffService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  staff = input.required<Staff>();
  config = input.required<ChildTabConfig>();
  changed = output<void>();

  formOpen = signal(false);
  editing = signal<any | null>(null);
  saving = signal(false);
  errors = signal<Record<string, string[]>>({});
  generalError = signal('');

  get canManage(): boolean {
    return this.auth.can('staff.manage');
  }

  text(row: any, c: ChildColumn): string {
    const v = row[c.key];
    if (v === null || v === undefined || v === '') return '—';
    return c.map ? (c.map[v] ?? v) : String(v);
  }

  openNew(): void {
    this.editing.set(null);
    this.formOpen.set(true);
  }

  edit(row: any): void {
    this.editing.set(row);
    this.formOpen.set(true);
  }

  close(): void {
    this.formOpen.set(false);
    this.editing.set(null);
    this.errors.set({});
    this.generalError.set('');
  }

  save(value: Record<string, any>): void {
    this.errors.set({});
    this.generalError.set('');
    this.saving.set(true);

    const cfg = this.config();
    const row = this.editing();
    const request = row
      ? this.svc.updateChild(this.staff().id, cfg.relation, row.id, value)
      : this.svc.addChild(this.staff().id, cfg.relation, value);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.close();
        this.toast.success('ذخیره شد.');
        this.changed.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        if (e.status === 422 && e.error?.errors) this.errors.set(e.error.errors);
        else this.generalError.set(e.error?.message ?? 'ذخیره انجام نشد.');
      },
    });
  }

  remove(row: any): void {
    if (!confirm('این مورد حذف شود؟')) return;
    this.svc.deleteChild(this.staff().id, this.config().relation, row.id).subscribe({
      next: () => {
        this.toast.success('حذف شد.');
        this.changed.emit();
      },
      error: () => this.toast.error('حذف انجام نشد.'),
    });
  }
}
