import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, output, signal } from '@angular/core';
import { ToastService } from '../../core/toast.service';
import { formatBytes } from '../classbook/classbook.models';
import { HwFile } from './homework.models';
import { HomeworkService } from './homework.service';

/** فهرست پیوست‌ها + دانلود + (اختیاری) آپلود و حذف. در پنل دانش‌آموز، ورودی فایل مستقیم دوربین گوشی را هم پیشنهاد می‌دهد. */
@Component({
  selector: 'app-hw-files',
  standalone: true,
  template: `
    <ul class="divide-y divide-slate-100 text-sm dark:divide-slate-800">
      @for (f of files(); track f.id) {
        <li class="flex flex-wrap items-center justify-between gap-2 py-2">
          <span class="min-w-0 break-words">{{ f.original_name }} <span class="text-xs text-slate-500">({{ size(f.size) }})</span></span>
          <span class="flex gap-1">
            <button type="button" class="btn btn-secondary px-2 py-1" (click)="download(f)">دانلود</button>
            @if (canDelete()) { <button type="button" class="btn btn-danger px-2 py-1" (click)="remove(f)">حذف</button> }
          </span>
        </li>
      } @empty {
        <li class="py-2 text-slate-500">{{ emptyText() }}</li>
      }
    </ul>

    @if (uploader(); as up) {
      <div class="mt-3 flex flex-wrap gap-2">
        <label class="btn btn-secondary cursor-pointer">
          افزودن فایل
          <input type="file" class="sr-only" (change)="pick($any($event.target), up)" [disabled]="uploading()" />
        </label>
        @if (camera()) {
          <label class="btn btn-secondary cursor-pointer">
            عکس‌گرفتن با دوربین
            <input type="file" accept="image/*" capture="environment" class="sr-only" (change)="pick($any($event.target), up)" [disabled]="uploading()" />
          </label>
        }
      </div>
      <p class="mt-1 text-xs text-slate-500">تصویر، PDF، متن، صوت یا ویدئو؛ حداکثر ۲۰ مگابایت.</p>
      @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
    }
  `,
})
export class HwFilesComponent {
  private api = inject(HomeworkService);
  private toast = inject(ToastService);

  files = input<HwFile[]>([]);
  canDelete = input(false);
  camera = input(false);
  emptyText = input('پیوستی ندارد.');
  /** تابع آپلود؛ اگر داده شود دکمه افزودن نمایش داده می‌شود */
  uploader = input<((file: File) => any) | null>(null);
  changed = output<void>();

  size = formatBytes;
  uploading = signal(false);
  error = signal('');

  download(f: HwFile): void {
    this.api.download(f.id).subscribe({ next: (b) => HomeworkService.save(b, f.original_name), error: () => this.toast.error('دانلود انجام نشد.') });
  }

  remove(f: HwFile): void {
    if (!confirm(`«${f.original_name}» حذف شود؟`)) return;
    this.api.deleteFile(f.id).subscribe({ next: () => this.changed.emit(), error: (e: HttpErrorResponse) => this.toast.error(e.error?.message ?? 'حذف انجام نشد.') });
  }

  pick(input: HTMLInputElement, up: (file: File) => any): void {
    const file = input.files?.[0];
    if (!file) return;
    this.error.set('');
    this.uploading.set(true);
    up(file).subscribe({
      next: () => {
        this.uploading.set(false);
        input.value = '';
        this.changed.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.uploading.set(false);
        input.value = '';
        this.error.set(e.error?.errors?.file?.[0] ?? e.error?.message ?? 'آپلود انجام نشد.');
      },
    });
  }
}
