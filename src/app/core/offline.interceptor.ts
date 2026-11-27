import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, of, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { OfflineService } from './offline.service';
import { ToastService } from './toast.service';

/** فقط ثبت‌های ضروریِ قابل‌تکرار امن (آفلاین صف می‌شوند). برای افزودن مورد جدید یک خط اضافه کنید. */
const OFFLINE_RULES: { method: string; re: RegExp; label: string }[] = [
  { method: 'PUT', re: /\/attendance\/students\/sheet$/, label: 'حضور و غیاب دانش‌آموزان' },
  { method: 'PUT', re: /\/attendance\/staff\/sheet$/, label: 'حضور و غیاب کارکنان' },
  { method: 'PUT', re: /\/grades\/exams\/\d+\/scores$/, label: 'ثبت نمرات آزمون' },
  { method: 'POST', re: /\/classbook\/sessions$/, label: 'ثبت جلسهٔ دفتر کلاسی' },
  { method: 'PUT', re: /\/classbook\/sessions\/\d+$/, label: 'ویرایش جلسهٔ دفتر کلاسی' },
];

export const offlineInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl) || req.method === 'GET' || req.headers.has('X-Offline-Replay')) {
    return next(req);
  }
  const path = req.url.split('?')[0];
  const rule = OFFLINE_RULES.find((r) => r.method === req.method && r.re.test(path));
  if (!rule || req.body instanceof FormData) {
    return next(req);
  }

  const offline = inject(OfflineService);
  const toast = inject(ToastService);
  const queue = () => {
    offline.enqueue(req.method, req.url, req.body, rule.label);
    toast.success('اینترنت قطع است؛ «' + rule.label + '» روی دستگاه ذخیره شد و پس از اتصال خودکار ارسال می‌شود.');

    return of(new HttpResponse({ status: 202, body: { queued: true, message: 'در صف ارسال آفلاین قرار گرفت.' } }));
  };

  if (!navigator.onLine) {
    return queue();
  }
  // کلید یکتا: اگر پاسخ در راه گم شود و دوباره بفرستیم، سرور دوبار ثبت نمی‌کند
  return next(req.clone({ setHeaders: { 'X-Idempotency-Key': crypto.randomUUID() } })).pipe(
    catchError((err: unknown) => (err instanceof HttpErrorResponse && err.status === 0 ? queue() : throwError(() => err))),
  );
};
