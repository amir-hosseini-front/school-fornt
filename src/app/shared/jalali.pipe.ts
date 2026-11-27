import { Pipe, PipeTransform } from '@angular/core';

/** نمایش تاریخ میلادی ISO (مثل 2025-03-20) به‌صورت شمسی: «۱ فروردین ۱۴۰۴» */
@Pipe({ name: 'jalali', standalone: true })
export class JalaliPipe implements PipeTransform {
  private fmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });

  transform(value: string | null | undefined): string {
    if (!value) return '—';
    const date = new Date(value.length === 10 ? `${value}T00:00:00Z` : value);
    return isNaN(date.getTime()) ? '—' : this.fmt.format(date);
  }
}

/** تاریخ و ساعت (به وقت دستگاه) به‌صورت شمسی: «۱ آبان ۱۴۰۵، ۲۳:۵۹» */
@Pipe({ name: 'jalaliTime', standalone: true })
export class JalaliTimePipe implements PipeTransform {
  private fmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  transform(value: string | null | undefined): string {
    if (!value) return '—';
    const date = new Date(value);
    return isNaN(date.getTime()) ? '—' : this.fmt.format(date);
  }
}
