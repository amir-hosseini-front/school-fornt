import { HttpErrorResponse } from '@angular/common/http';
import { Component, HostListener, OnInit, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon.component';
import { NOTE_CATEGORY_LABELS, StudentNote } from './classbook.models';
import { ClassbookService } from './classbook.service';

/** یادداشت‌های معلم درباره یک دانش‌آموز؛ «خصوصی» فقط برای نویسنده است. */
@Component({
  selector: 'app-student-notes-dialog',
  standalone: true,
  imports: [FormsModule, IconComponent],
  template: `
    <div class="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 sm:items-center sm:p-4" (click)="closed.emit()">
      <div class="card max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-b-none p-5 shadow-xl sm:rounded-b-xl" role="dialog" aria-modal="true" style="padding-bottom:max(1.25rem,env(safe-area-inset-bottom))" [attr.aria-label]="'یادداشت‌های ' + studentName()" (click)="$event.stopPropagation()">
        <div class="mb-3 flex items-center justify-between">
          <h2 class="text-lg font-bold">یادداشت‌ها — {{ studentName() }}</h2>
          <button type="button" class="btn-icon btn-ghost" (click)="closed.emit()" aria-label="بستن"><app-icon name="x" [size]="18" /></button>
        </div>

        <ul class="space-y-2">
          @for (n of notes(); track n.id) {
            <li class="rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-800">
              <div class="mb-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span class="badge">{{ categories[n.category] }}</span>
                <span [class]="n.visibility === 'private' ? 'badge' : 'badge badge-ok'">{{ n.visibility === 'private' ? 'خصوصی' : 'قابل مشاهده برای مدیران' }}</span>
                <span>{{ n.author?.name }}</span>
                @if (n.mine) { <button type="button" class="ms-auto text-red-600 hover:underline dark:text-red-400" (click)="remove(n)">حذف</button> }
              </div>
              <p class="whitespace-pre-line">{{ n.body }}</p>
            </li>
          } @empty {
            <li class="py-4 text-center text-sm text-slate-500">{{ loading() ? 'در حال بارگذاری…' : 'یادداشتی ثبت نشده است.' }}</li>
          }
        </ul>

        <form class="mt-4 space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800" (ngSubmit)="add()">
          <div class="grid gap-3 sm:grid-cols-2">
            <select class="input" name="cat" aria-label="نوع" [ngModel]="category()" (ngModelChange)="category.set($event)">
              <option value="note">یادداشت</option>
              <option value="educational">مشکل آموزشی</option>
              <option value="behavioral">مشکل رفتاری</option>
            </select>
            <select class="input" name="vis" aria-label="سطح نمایش" [ngModel]="visibility()" (ngModelChange)="visibility.set($event)">
              <option value="private">خصوصی (فقط خودم)</option>
              <option value="school">قابل مشاهده برای مدیران مدرسه</option>
            </select>
          </div>
          <textarea rows="3" class="input" name="body" placeholder="متن یادداشت" aria-label="متن یادداشت" [ngModel]="body()" (ngModelChange)="body.set($event)"></textarea>
          @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
          <div class="flex justify-end"><button type="submit" class="btn btn-primary" [disabled]="saving() || !body().trim()">ثبت یادداشت</button></div>
        </form>
      </div>
    </div>
  `,
})
export class StudentNotesDialogComponent implements OnInit {
  private api = inject(ClassbookService);
  private toast = inject(ToastService);

  studentId = input.required<number>();
  studentName = input('');
  sessionId = input<number | null>(null);
  closed = output<void>();

  categories = NOTE_CATEGORY_LABELS;
  notes = signal<StudentNote[]>([]);
  loading = signal(true);
  saving = signal(false);
  error = signal('');
  category = signal<'note' | 'educational' | 'behavioral'>('note');
  visibility = signal<'private' | 'school'>('private');
  body = signal('');

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closed.emit();
  }

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    this.api.notes(this.studentId()).subscribe({
      next: (r) => {
        this.notes.set(r.data);
        this.loading.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(e.error?.message ?? 'دریافت یادداشت‌ها انجام نشد.');
      },
    });
  }

  add(): void {
    this.error.set('');
    this.saving.set(true);
    this.api
      .addNote(this.studentId(), { category: this.category(), visibility: this.visibility(), body: this.body().trim(), session_id: this.sessionId() })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.body.set('');
          this.toast.success('یادداشت ثبت شد.');
          this.load();
        },
        error: (e: HttpErrorResponse) => {
          this.saving.set(false);
          this.error.set(e.error?.message ?? 'ثبت انجام نشد.');
        },
      });
  }

  remove(n: StudentNote): void {
    if (!confirm('این یادداشت حذف شود؟')) return;
    this.api.deleteNote(this.studentId(), n.id).subscribe({
      next: () => this.load(),
      error: () => this.toast.error('حذف انجام نشد.'),
    });
  }
}
