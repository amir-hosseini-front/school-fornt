import { Component, OnInit, effect, inject, input, output, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { FieldDef, Option } from './crud.types';
import { JalaliDateInputComponent } from './jalali-date-input.component';

/**
 * فرم عمومی بر اساس لیست FieldDef.
 * خطاهای سرور (۴۲۲) را از ورودی errors نمایش می‌دهد و مقدار نهایی را با رویداد submitted می‌دهد.
 */
@Component({
  selector: 'app-dynamic-form',
  standalone: true,
  imports: [ReactiveFormsModule, JalaliDateInputComponent],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()" class="grid gap-4 sm:grid-cols-2">
      @for (f of fields(); track f.key) {
        <div [class.sm:col-span-2]="f.full || f.type === 'checkbox' || f.type === 'textarea'">
          @if (f.type === 'checkbox') {
            <label class="flex items-center gap-2 text-sm">
              <input type="checkbox" class="size-4 rounded accent-brand-600" [formControlName]="f.key" />
              {{ f.label }}
            </label>
          } @else {
            <label class="label" [attr.for]="uid + f.key">
              {{ f.label }} @if (f.required) { <span class="text-red-600 dark:text-red-400">*</span> }
            </label>
            @switch (f.type) {
              @case ('select') {
                <select class="input" [id]="uid + f.key" [formControlName]="f.key">
                  <option [ngValue]="null">انتخاب کنید</option>
                  @for (o of optionsFor(f); track o.value) {
                    <option [ngValue]="o.value">{{ o.label }}</option>
                  }
                </select>
              }
              @case ('date') { <app-jalali-date-input [formControlName]="f.key" /> }
              @case ('number') { <input type="number" class="input" [id]="uid + f.key" [formControlName]="f.key" /> }
              @case ('password') { <input type="password" class="input" dir="ltr" autocomplete="new-password" [id]="uid + f.key" [formControlName]="f.key" /> }
              @case ('textarea') { <textarea rows="3" class="input" [id]="uid + f.key" [formControlName]="f.key"></textarea> }
              @default { <input type="text" class="input" [id]="uid + f.key" [formControlName]="f.key" /> }
            }
          }
          @if (f.hint) { <p class="mt-1 text-xs text-slate-500">{{ f.hint }}</p> }
          @if (err(f.key); as e) { <p class="field-error">{{ e }}</p> }
        </div>
      }

      @if (generalError()) {
        <p class="field-error sm:col-span-2" role="alert">{{ generalError() }}</p>
      }

      <div class="mt-2 flex justify-end gap-2 sm:col-span-2">
        @if (showCancel()) {
          <button type="button" class="btn btn-secondary" (click)="cancelled.emit()">انصراف</button>
        }
        <button type="submit" class="btn btn-primary" [disabled]="saving()">
          {{ saving() ? 'در حال ذخیره…' : submitLabel() }}
        </button>
      </div>
    </form>
  `,
})
export class DynamicFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private api = inject(ApiService);

  fields = input.required<FieldDef[]>();
  value = input<Record<string, any> | null>(null);
  errors = input<Record<string, string[]>>({});
  generalError = input('');
  saving = input(false);
  submitLabel = input('ذخیره');
  showCancel = input(false);

  submitted = output<Record<string, any>>();
  cancelled = output<void>();

  form!: FormGroup;
  uid = 'df-' + Math.random().toString(36).slice(2, 7) + '-';
  private remote = signal<Record<string, Option[]>>({});
  private local = signal<Record<string, string[]>>({});

  constructor() {
    effect(() => {
      const v = this.value();
      if (this.form) {
        this.form.reset(this.initial(v));
        this.local.set({});
      }
    });
  }

  ngOnInit(): void {
    const controls: Record<string, any> = {};
    for (const f of this.fields()) {
      controls[f.key] = [this.defaultFor(f), f.required ? [Validators.required] : []];
    }
    this.form = this.fb.group(controls);
    this.form.reset(this.initial(this.value()));

    for (const f of this.fields()) {
      if (f.optionsFrom) {
        const { endpoint, labelKey, labelFn } = f.optionsFrom;
        this.api.all(endpoint).subscribe({
          next: (res) =>
            this.remote.update((o) => ({
              ...o,
              [f.key]: res.data.map((x: any) => ({ value: x.id, label: labelFn ? labelFn(x) : x[labelKey] })),
            })),
          error: () => {},
        });
      }
    }
  }

  optionsFor(f: FieldDef): Option[] {
    return this.remote()[f.key] ?? f.options ?? [];
  }

  err(key: string): string | null {
    return this.errors()[key]?.[0] ?? this.local()[key]?.[0] ?? null;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      const missing: Record<string, string[]> = {};
      for (const f of this.fields()) {
        if (this.form.get(f.key)?.errors?.['required']) missing[f.key] = ['این فیلد الزامی است.'];
      }
      this.local.set(missing);
      return;
    }
    this.local.set({});

    const raw = this.form.getRawValue();
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(raw)) {
      out[k] = typeof v === 'string' && v.trim() === '' ? null : v;
    }
    this.submitted.emit(out);
  }

  private defaultFor(f: FieldDef): any {
    if (f.default !== undefined) return f.default;
    return f.type === 'checkbox' ? false : null;
  }

  private initial(v: Record<string, any> | null): Record<string, any> {
    const out: Record<string, any> = {};
    for (const f of this.fields()) {
      const x = v ? v[f.key] : undefined;
      out[f.key] = x === undefined || x === null ? this.defaultFor(f) : x;
    }
    return out;
  }
}
