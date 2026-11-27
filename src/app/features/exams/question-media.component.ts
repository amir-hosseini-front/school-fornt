import { Component, DestroyRef, effect, inject, input, signal } from '@angular/core';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { ExamsService } from './exams.service';

/** نمایش تصویر / صوت / ویدئوی سؤال. فایل با توکن کاربر دریافت می‌شود (دیسک خصوصی). */
@Component({
  selector: 'app-q-media',
  standalone: true,
  template: `
    @if (src(); as s) {
      @switch (kind()) {
        @case ('image') { <img [src]="s" alt="تصویر سؤال" class="max-h-72 max-w-full rounded-lg border border-slate-200 dark:border-slate-700" /> }
        @case ('audio') { <audio controls [src]="s" class="w-full"></audio> }
        @default { <video controls [src]="s" class="max-h-80 w-full rounded-lg bg-black"></video> }
      }
    } @else if (failed()) {
      <p class="text-xs text-red-600">بارگذاری فایل پیوست انجام نشد.</p>
    } @else {
      <p class="text-xs text-slate-500">در حال بارگذاری فایل…</p>
    }
  `,
})
export class QuestionMediaComponent {
  private api = inject(ExamsService);
  private sanitizer = inject(DomSanitizer);

  url = input.required<string>();
  mime = input<string | null>(null);

  src = signal<SafeUrl | null>(null);
  failed = signal(false);
  private objectUrl: string | null = null;

  constructor() {
    effect(() => {
      const url = this.url();
      this.release();
      this.failed.set(false);
      this.src.set(null);
      this.api.blob(url).subscribe({
        next: (blob) => {
          this.objectUrl = URL.createObjectURL(blob);
          this.src.set(this.sanitizer.bypassSecurityTrustUrl(this.objectUrl));
        },
        error: () => this.failed.set(true),
      });
    });
    inject(DestroyRef).onDestroy(() => this.release());
  }

  kind(): 'image' | 'audio' | 'video' {
    const m = this.mime() ?? '';
    return m.startsWith('audio') ? 'audio' : m.startsWith('video') ? 'video' : 'image';
  }

  private release(): void {
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
  }
}
