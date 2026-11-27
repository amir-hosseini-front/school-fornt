import { HttpErrorResponse } from '@angular/common/http';
import { Component, HostListener, OnInit, inject, input, output, signal } from '@angular/core';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon.component';
import { formatBytes } from '../classbook/classbook.models';
import { AttAttachment } from './attendance.models';
import { AttendanceService } from './attendance.service';

/** مدارک غیبت (نامه پزشک و ...) برای یک رکورد حضور و غیاب یا درخواست موجه‌سازی */
@Component({
  selector: 'app-attendance-attachments',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 sm:items-center sm:p-4" (click)="closed.emit()">
      <div class="card w-full max-w-md rounded-b-none p-5 shadow-xl sm:rounded-b-xl" role="dialog" aria-modal="true" aria-label="مدارک" style="padding-bottom:max(1.25rem,env(safe-area-inset-bottom))" (click)="$event.stopPropagation()">
        <div class="mb-3 flex items-center justify-between">
          <h2 class="text-lg font-bold">مدارک</h2>
          <button type="button" class="btn-icon btn-ghost" (click)="closed.emit()" aria-label="بستن"><app-icon name="x" [size]="18" /></button>
        </div>

        <ul class="divide-y divide-slate-100 text-sm dark:divide-slate-800">
          @for (f of files(); track f.id) {
            <li class="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>{{ f.original_name }} <span class="text-xs text-slate-500">({{ size(f.size) }})</span></span>
              <span class="flex gap-1">
                <button type="button" class="btn btn-secondary px-2 py-1" (click)="download(f)">دانلود</button>
                @if (canEdit()) { <button type="button" class="btn btn-danger px-2 py-1" (click)="remove(f)">حذف</button> }
              </span>
            </li>
          } @empty {
            <li class="py-3 text-slate-500">مدرکی ثبت نشده است.</li>
          }
        </ul>

        @if (canEdit()) {
          <div class="mt-3">
            <label class="label" for="att-file">افزودن مدرک (تصویر، PDF یا Word؛ حداکثر ۱۰ مگابایت)</label>
            <input id="att-file" type="file" class="input" accept=".jpg,.jpeg,.png,.webp,.pdf,.doc,.docx" (change)="upload($any($event.target))" [disabled]="uploading()" />
            @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
          </div>
        }
      </div>
    </div>
  `,
})
export class AttendanceAttachmentsComponent implements OnInit {
  private api = inject(AttendanceService);
  private toast = inject(ToastService);

  type = input.required<'record' | 'request'>();
  targetId = input.required<number>();
  canEdit = input(true);
  closed = output<void>();

  size = formatBytes;
  files = signal<AttAttachment[]>([]);
  uploading = signal(false);
  error = signal('');

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closed.emit();
  }

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    this.api.attachments(this.type(), this.targetId()).subscribe({ next: (r) => this.files.set(r.data), error: () => {} });
  }

  upload(input: HTMLInputElement): void {
    const file = input.files?.[0];
    if (!file) return;
    this.error.set('');
    this.uploading.set(true);
    this.api.upload(this.type(), this.targetId(), file).subscribe({
      next: () => {
        this.uploading.set(false);
        input.value = '';
        this.toast.success('مدرک افزوده شد.');
        this.load();
      },
      error: (e: HttpErrorResponse) => {
        this.uploading.set(false);
        this.error.set(e.error?.errors?.file?.[0] ?? e.error?.message ?? 'آپلود انجام نشد.');
      },
    });
  }

  download(f: AttAttachment): void {
    this.api.download(f.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = f.original_name;
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.toast.error('دانلود انجام نشد.'),
    });
  }

  remove(f: AttAttachment): void {
    if (!confirm(`«${f.original_name}» حذف شود؟`)) return;
    this.api.deleteAttachment(f.id).subscribe({
      next: () => this.load(),
      error: () => this.toast.error('حذف انجام نشد.'),
    });
  }
}
