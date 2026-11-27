import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }

  const auth = inject(AuthService);
  const headers: Record<string, string> = { Accept: 'application/json', 'Accept-Language': 'fa' };

  if (auth.token) {
    headers['Authorization'] = `Bearer ${auth.token}`;
  }
  // مدیر کل می‌تواند مدرسه فعال را انتخاب کند (برای نسخه‌های بعد)
  const schoolId = localStorage.getItem('school_id');
  if (schoolId) {
    headers['X-School-Id'] = schoolId;
  }

  return next(req.clone({ setHeaders: headers })).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401 && !req.url.endsWith('/auth/login')) {
        auth.clearSession(true);
      }
      return throwError(() => err);
    }),
  );
};
