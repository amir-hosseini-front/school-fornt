import { ErrorHandler, Injectable, Injector, inject } from '@angular/core';
import { environment } from '../../environments/environment';

/** خطاهای مرورگر را (با کنترل تعداد و تکرار) برای «سلامت و خطاها» به سرور می‌فرستد. */
@Injectable()
export class ReportingErrorHandler implements ErrorHandler {
  private injector = inject(Injector);
  private seen = new Map<string, number>();
  private sent = 0;

  handleError(error: unknown): void {
    console.error(error);
    try {
      const e = error as { message?: string; stack?: string; status?: number };
      if (e?.status !== undefined) return; // خطای HTTP را خود صفحه‌ها نشان می‌دهند
      const message = String(e?.message ?? error).slice(0, 480);
      const now = Date.now();
      if (!localStorage.getItem('token') || this.sent >= 15 || now - (this.seen.get(message) ?? 0) < 300000) return;
      this.seen.set(message, now);
      this.sent++;
      fetch(`${environment.apiUrl}/platform/client-errors`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: 'Bearer ' + localStorage.getItem('token') },
        body: JSON.stringify({ message, stack: String(e?.stack ?? '').slice(0, 2800), url: location.pathname }),
      }).catch(() => undefined);
    } catch {
      // گزارش‌دهی نباید خودش خطا بسازد
    }
  }
}
