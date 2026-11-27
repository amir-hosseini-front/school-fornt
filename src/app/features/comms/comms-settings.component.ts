import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { CATEGORY_LABELS, extractError } from './comms.models';
import { CommsService } from './comms.service';

/** تنظیمات ارتباطات (ساعات مجاز ارسال، محدودیت‌ها) و قالب‌های پیام */
@Component({
  selector: 'app-comms-settings',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-3xl">
      <h1 class="mb-4 text-xl font-bold">قالب‌ها و تنظیمات ارتباطات</h1>

      @if (st(); as s) {
        <form class="card mb-6 space-y-4 p-5" (ngSubmit)="saveSettings()">
          <h2 class="font-bold">ساعات مجاز و محدودیت‌ها</h2>
          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label class="label" for="s-qs">شروع ساعت سکوت</label>
              <input id="s-qs" type="time" dir="ltr" class="input" [ngModel]="s.quiet_start" (ngModelChange)="s.quiet_start = $event" [ngModelOptions]="{ standalone: true }" />
            </div>
            <div>
              <label class="label" for="s-qe">پایان ساعت سکوت</label>
              <input id="s-qe" type="time" dir="ltr" class="input" [ngModel]="s.quiet_end" (ngModelChange)="s.quiet_end = $event" [ngModelOptions]="{ standalone: true }" />
            </div>
          </div>
          <p class="text-xs text-slate-500">پیامک و ایمیل در این بازه فرستاده نمی‌شود و تا پایان آن به تعویق می‌افتد. اعلان‌های درون‌برنامه تحت تأثیر نیست.</p>
          <div class="space-y-2 text-sm">
            <label class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-brand-600" [ngModel]="s.urgent_bypass" (ngModelChange)="s.urgent_bypass = $event" [ngModelOptions]="{ standalone: true }" /> اعلان‌های «فوری» از محدودیت ساعت معاف باشند</label>
            <label class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-brand-600" [ngModel]="s.allow_parent_message" (ngModelChange)="s.allow_parent_message = $event" [ngModelOptions]="{ standalone: true }" /> اولیا بتوانند به معلم‌های فرزندشان پیام دهند</label>
            <label class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-brand-600" [ngModel]="s.allow_student_message" (ngModelChange)="s.allow_student_message = $event" [ngModelOptions]="{ standalone: true }" /> دانش‌آموزان بتوانند به معلم‌هایشان پیام دهند</label>
            <label class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-brand-600" [ngModel]="s.sms_enabled" (ngModelChange)="s.sms_enabled = $event" [ngModelOptions]="{ standalone: true }" /> کانال پیامک فعال باشد</label>
            <label class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-brand-600" [ngModel]="s.email_enabled" (ngModelChange)="s.email_enabled = $event" [ngModelOptions]="{ standalone: true }" /> کانال ایمیل فعال باشد</label>
          </div>
          @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
          <button type="submit" class="btn btn-primary">ذخیره تنظیمات</button>
        </form>
      }

      <h2 class="mb-2 font-bold">قالب‌های آماده پیام</h2>
      <form class="card mb-3 grid gap-3 p-4 sm:grid-cols-2" (ngSubmit)="saveTemplate()">
        <div>
          <label class="label" for="t-name">نام قالب</label>
          <input id="t-name" type="text" class="input" [ngModel]="name()" (ngModelChange)="name.set($event)" [ngModelOptions]="{ standalone: true }" />
        </div>
        <div>
          <label class="label" for="t-cat">دسته</label>
          <select id="t-cat" class="input" [ngModel]="category()" (ngModelChange)="category.set($event)" [ngModelOptions]="{ standalone: true }">
            @for (c of catKeys; track c) { <option [value]="c">{{ cats[c] }}</option> }
          </select>
        </div>
        <div class="sm:col-span-2">
          <label class="label" for="t-title">عنوان پیام</label>
          <input id="t-title" type="text" class="input" [ngModel]="title()" (ngModelChange)="title.set($event)" [ngModelOptions]="{ standalone: true }" />
        </div>
        <div class="sm:col-span-2">
          <label class="label" for="t-body">متن</label>
          <textarea id="t-body" rows="3" class="input" [ngModel]="body()" (ngModelChange)="body.set($event)" [ngModelOptions]="{ standalone: true }"></textarea>
          <p class="mt-1 text-xs text-slate-500">متغیرها: {{ placeholders().join('  ') }}</p>
        </div>
        @if (tError()) { <p class="field-error sm:col-span-2" role="alert">{{ tError() }}</p> }
        <div class="flex gap-2 sm:col-span-2">
          <button type="submit" class="btn btn-primary">{{ editId() ? 'ذخیره تغییر' : 'افزودن قالب' }}</button>
          @if (editId()) { <button type="button" class="btn btn-secondary" (click)="resetForm()">انصراف</button> }
        </div>
      </form>

      <ul class="space-y-2">
        @for (t of templates(); track t.id) {
          <li class="card flex flex-wrap items-start justify-between gap-2 p-3 text-sm">
            <span><strong>{{ t.name }}</strong> <span class="badge ms-1">{{ cats[t.category] }}</span><span class="block text-slate-600 dark:text-slate-400">{{ t.body }}</span></span>
            <span class="flex gap-1">
              <button type="button" class="btn btn-ghost px-2 py-1" (click)="edit(t)" [attr.aria-label]="'ویرایش ' + t.name">ویرایش</button>
              <button type="button" class="btn btn-ghost px-2 py-1 text-red-600" (click)="remove(t)" [attr.aria-label]="'حذف ' + t.name">حذف</button>
            </span>
          </li>
        } @empty {
          <li class="card px-4 py-8 text-center text-slate-500">قالبی تعریف نشده است.</li>
        }
      </ul>
    </div>
  `,
})
export class CommsSettingsComponent implements OnInit {
  private api = inject(CommsService);
  private toast = inject(ToastService);

  cats = CATEGORY_LABELS;
  catKeys = Object.keys(CATEGORY_LABELS);
  st = signal<any>(null);
  templates = signal<any[]>([]);
  placeholders = signal<string[]>([]);
  error = signal('');
  tError = signal('');

  editId = signal<number | null>(null);
  name = signal('');
  category = signal('general');
  title = signal('');
  body = signal('');

  ngOnInit(): void {
    this.api.settings().subscribe({ next: (r) => this.st.set(r), error: () => this.toast.error('دریافت تنظیمات انجام نشد.') });
    this.loadTemplates();
  }

  loadTemplates(): void {
    this.api.templates().subscribe({
      next: (r) => {
        this.templates.set(r.data);
        this.placeholders.set(r.placeholders);
      },
      error: () => {},
    });
  }

  saveSettings(): void {
    this.error.set('');
    const s = this.st();
    this.api.saveSettings({
      quiet_start: s.quiet_start, quiet_end: s.quiet_end, urgent_bypass: !!s.urgent_bypass, allow_parent_message: !!s.allow_parent_message,
      allow_student_message: !!s.allow_student_message, sms_enabled: !!s.sms_enabled, email_enabled: !!s.email_enabled,
    }).subscribe({
      next: (r) => {
        this.st.set(r);
        this.toast.success('تنظیمات ذخیره شد.');
      },
      error: (e) => this.error.set(extractError(e, 'ذخیره انجام نشد.')),
    });
  }

  edit(t: any): void {
    this.editId.set(t.id);
    this.name.set(t.name);
    this.category.set(t.category);
    this.title.set(t.title);
    this.body.set(t.body);
  }

  resetForm(): void {
    this.editId.set(null);
    this.name.set('');
    this.title.set('');
    this.body.set('');
    this.tError.set('');
  }

  saveTemplate(): void {
    this.tError.set('');
    if (!this.name().trim() || !this.title().trim() || !this.body().trim()) {
      this.tError.set('نام، عنوان و متن را وارد کنید.');
      return;
    }
    this.api.saveTemplate(this.editId(), { name: this.name().trim(), category: this.category(), title: this.title().trim(), body: this.body().trim() }).subscribe({
      next: () => {
        this.toast.success('قالب ذخیره شد.');
        this.resetForm();
        this.loadTemplates();
      },
      error: (e) => this.tError.set(extractError(e, 'ذخیره انجام نشد.')),
    });
  }

  remove(t: any): void {
    if (!confirm(`قالب «${t.name}» حذف شود؟`)) return;
    this.api.deleteTemplate(t.id).subscribe({ next: () => this.loadTemplates(), error: (e) => this.toast.error(extractError(e, 'حذف انجام نشد.')) });
  }
}
