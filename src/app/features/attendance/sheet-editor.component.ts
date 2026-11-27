import { Component, input, model, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LEAVE_TYPE_LABELS } from '../staff/staff.models';
import { faDigits } from '../../shared/jalali';
import { DAILY_LABELS, DAILY_STATUSES, DailyStatus, SheetRow, dailyActiveClass } from './attendance.models';

/** ویرایشگر برگه حضور و غیاب (مشترک بین دانش‌آموزان و کارکنان) با ثبت دسته‌جمعی */
@Component({
  selector: 'app-sheet-editor',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
      <div class="flex flex-wrap gap-x-4 gap-y-1 text-slate-600 dark:text-slate-400">
        @for (st of statuses; track st) { <span>{{ labels[st] }}: <strong>{{ fa(count(st)) }}</strong></span> }
      </div>
      <button type="button" class="btn btn-secondary" (click)="markAll('present')">همه حاضر</button>
    </div>

    <ul class="card divide-y divide-slate-100 dark:divide-slate-800">
      @for (r of rows(); track r.key) {
        <li class="space-y-2 p-3">
          <div class="flex flex-wrap items-center gap-2">
            <span class="min-w-0 flex-1 text-sm font-medium">{{ r.name }} <span class="text-xs font-normal text-slate-500">({{ r.code }})</span></span>
            @if (r.request) {
              <span class="badge bg-sky-100 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300" [attr.title]="r.request.reason">درخواست موجه‌سازی</span>
              <button type="button" class="btn btn-ghost px-2 py-1 text-xs" (click)="useRequest(r)">ثبت به‌عنوان موجه</button>
            }
            @if (r.leave) { <span class="badge bg-sky-100 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300">{{ leaveLabels[r.leave.type] }} تأییدشده</span> }
            @if (r.recordId) { <button type="button" class="btn btn-ghost px-2 py-1 text-xs" (click)="attach.emit(r)">مدارک</button> }
          </div>

          <div class="flex w-full gap-1" role="radiogroup" [attr.aria-label]="'وضعیت ' + r.name">
            @for (st of statuses; track st) {
              <button
                type="button" role="radio" [attr.aria-checked]="r.status === st"
                class="flex-1 rounded-md border px-1.5 py-2 text-xs font-medium sm:px-3"
                [class]="r.status === st ? active(st) : 'border-slate-300 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'"
                (click)="set(r, { status: st })"
              >{{ labels[st] }}</button>
            }
          </div>

          @if (r.status === 'late') {
            <div class="grid grid-cols-2 gap-2">
              <input type="number" min="0" class="input py-1.5" placeholder="دقیقه تأخیر" [attr.aria-label]="'دقیقه تأخیر ' + r.name" [ngModel]="r.late_minutes" (ngModelChange)="set(r, { late_minutes: $event })" />
              <input type="time" dir="ltr" class="input py-1.5" [attr.aria-label]="'ساعت ورود ' + r.name" [ngModel]="r.arrival_time" (ngModelChange)="set(r, { arrival_time: $event })" />
            </div>
          }

          <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
            <label class="flex items-center gap-2 text-xs">
              <input type="checkbox" class="size-4 accent-brand-600" [ngModel]="r.early_leave" (ngModelChange)="set(r, { early_leave: $event })" />
              خروج زودهنگام
            </label>
            @if (r.early_leave) {
              <input type="time" dir="ltr" class="input w-auto py-1" [attr.aria-label]="'ساعت خروج ' + r.name" [ngModel]="r.departure_time" (ngModelChange)="set(r, { departure_time: $event })" />
            }
          </div>

          @if (r.status !== 'present' || r.early_leave || r.reason) {
            <input type="text" class="input py-1.5" placeholder="علت غیبت / توضیح" [attr.aria-label]="'علت ' + r.name" [ngModel]="r.reason" (ngModelChange)="set(r, { reason: $event })" />
          }
        </li>
      } @empty {
        <li class="p-6 text-center text-sm text-slate-500">فهرستی برای نمایش نیست.</li>
      }
    </ul>
  `,
})
export class SheetEditorComponent {
  rows = model.required<SheetRow[]>();
  attach = output<SheetRow>();

  fa = faDigits;
  statuses = DAILY_STATUSES;
  labels = DAILY_LABELS;
  leaveLabels = LEAVE_TYPE_LABELS;
  active = dailyActiveClass;

  count(st: DailyStatus): number {
    return this.rows().filter((r) => r.status === st).length;
  }

  set(row: SheetRow, patch: Partial<SheetRow>): void {
    this.rows.update((list) => list.map((r) => (r.key === row.key ? { ...r, ...patch } : r)));
  }

  markAll(st: DailyStatus): void {
    this.rows.update((list) => list.map((r) => ({ ...r, status: st })));
  }

  useRequest(row: SheetRow): void {
    if (!row.request) return;
    this.set(row, { status: 'excused', reason: row.reason || row.request.reason });
  }
}
