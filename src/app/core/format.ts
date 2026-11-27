import { Injectable, Pipe, PipeTransform, inject, signal } from '@angular/core';
import { PlatformService } from '../features/platform/platform.service';

const FA = '۰۱۲۳۴۵۶۷۸۹';

/** تبدیل ارقام لاتین/عربی به فارسی: {{ x | faNum }} */
@Pipe({ name: 'faNum', standalone: true })
export class FaNumPipe implements PipeTransform {
  transform(v: unknown): string {
    return String(v ?? '').replace(/\d/g, (d) => FA[+d]).replace(/[٠-٩]/g, (d) => FA[d.charCodeAt(0) - 0x0660]);
  }
}

/** واحد نمایش مبلغ (از تنظیمات مدرسه): مقدارها در پایگاه‌داده ریال‌اند */
@Injectable({ providedIn: 'root' })
export class DisplayService {
  private api = inject(PlatformService);
  readonly currency = signal<'rial' | 'toman'>('rial');
  constructor() {
    this.api.display().subscribe({ next: (r) => this.currency.set(r['currency'] === 'toman' ? 'toman' : 'rial'), error: () => undefined });
  }
}

/** مبلغ با جداکنندهٔ هزارگان و واحد: {{ amountInRial | money }} → «۱٬۲۵۰٬۰۰۰ تومان» */
@Pipe({ name: 'money', standalone: true, pure: false })
export class MoneyPipe implements PipeTransform {
  private display = inject(DisplayService);
  transform(rial: number | string | null | undefined, withUnit = true): string {
    if (rial === null || rial === undefined || rial === '') return '—';
    const n = Number(rial);
    if (Number.isNaN(n)) return '—';
    const toman = this.display.currency() === 'toman';
    const v = toman ? Math.round(n / 10) : Math.round(n);
    const s = new Intl.NumberFormat('fa-IR').format(v);

    return withUnit ? s + (toman ? ' تومان' : ' ریال') : s;
  }
}
