import { Component, forwardRef, signal, computed } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { JALALI_MONTHS, faDigits, isoToJalali, jalaliMonthLength, jalaliToIso, gregorianToJalali } from './jalali';

/**
 * ورودی تاریخ شمسی (روز/ماه/سال). مقدار فرم همیشه ISO میلادی (YYYY-MM-DD) است
 * تا با Laravel سازگار باشد.
 */
@Component({
  selector: 'app-jalali-date-input',
  standalone: true,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => JalaliDateInputComponent), multi: true },
  ],
  template: `
    <div class="grid grid-cols-[1fr_1.5fr_1.1fr] gap-2" role="group">
      <select class="input" aria-label="روز" [disabled]="disabled()" (change)="onDay($any($event.target).value)" (blur)="touch()">
        <option value="">روز</option>
        @for (x of days(); track x) {
          <option [value]="x" [selected]="x === d()">{{ fa(x) }}</option>
        }
      </select>
      <select class="input" aria-label="ماه" [disabled]="disabled()" (change)="onMonth($any($event.target).value)" (blur)="touch()">
        <option value="">ماه</option>
        @for (name of months; track $index) {
          <option [value]="$index + 1" [selected]="$index + 1 === m()">{{ name }}</option>
        }
      </select>
      <select class="input" aria-label="سال" [disabled]="disabled()" (change)="onYear($any($event.target).value)" (blur)="touch()">
        <option value="">سال</option>
        @for (x of years; track x) {
          <option [value]="x" [selected]="x === y()">{{ fa(x) }}</option>
        }
      </select>
    </div>
  `,
})
export class JalaliDateInputComponent implements ControlValueAccessor {
  months = JALALI_MONTHS;
  fa = faDigits;

  years: number[] = (() => {
    const current = gregorianToJalali(new Date().getFullYear(), 1, 1)[0];
    return Array.from({ length: 31 }, (_, i) => current - 10 + i);
  })();

  y = signal<number | null>(null);
  m = signal<number | null>(null);
  d = signal<number | null>(null);
  disabled = signal(false);

  days = computed(() => {
    const len = this.y() && this.m() ? jalaliMonthLength(this.y()!, this.m()!) : 31;
    return Array.from({ length: len }, (_, i) => i + 1);
  });

  private onChange: (v: string | null) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: string | null): void {
    const j = value ? isoToJalali(value) : null;
    this.y.set(j ? j[0] : null);
    this.m.set(j ? j[1] : null);
    this.d.set(j ? j[2] : null);
    if (j && !this.years.includes(j[0])) {
      this.years = [...this.years, j[0]].sort((a, b) => a - b);
    }
  }

  registerOnChange(fn: (v: string | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  touch(): void {
    this.onTouched();
  }

  onYear(v: string): void {
    this.y.set(v ? +v : null);
    this.emit();
  }

  onMonth(v: string): void {
    this.m.set(v ? +v : null);
    this.emit();
  }

  onDay(v: string): void {
    this.d.set(v ? +v : null);
    this.emit();
  }

  private emit(): void {
    const y = this.y();
    const m = this.m();
    let d = this.d();
    if (y && m && d) {
      const max = jalaliMonthLength(y, m);
      if (d > max) {
        d = max;
        this.d.set(d);
      }
      this.onChange(jalaliToIso(y, m, d));
    } else {
      this.onChange(null);
    }
  }
}
