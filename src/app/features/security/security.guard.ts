import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { SecurityService } from './security.service';

/**
 * پس از ورود، وضعیت امنیتی حساب را می‌پرسد و در صورت نیاز کاربر را به صفحهٔ مربوط می‌برد:
 * تأیید دومرحله‌ای ← تغییر رمز ← فعال‌سازی دومرحله‌ای اجباری ← پذیرش رضایت‌نامهٔ الزامی.
 * اگر سرور پاسخ ندهد، اجازه می‌دهد (اجبار واقعی همیشه سمت سرور است).
 */
export const securityGateGuard: CanActivateFn = () => {
  const api = inject(SecurityService);
  const router = inject(Router);
  return api.me().pipe(
    map((m) => {
      if (m['two_factor_pending']) return router.createUrlTree(['/security-verify']);
      if (m['password_change_required']) return router.createUrlTree(['/security/account'], { queryParams: { need: 'password' } });
      if (m['two_factor_setup_required']) return router.createUrlTree(['/security/account'], { queryParams: { need: '2fa' } });
      if (m['pending_consents'] > 0) return router.createUrlTree(['/security/privacy'], { queryParams: { need: 'consent' } });
      return true;
    }),
    catchError(() => of(true)),
  );
};
