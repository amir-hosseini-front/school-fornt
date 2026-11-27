import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from './auth.service';

/** فقط کاربران واردشده */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isLoggedIn()) {
    return router.parseUrl('/login');
  }

  return auth.loadUser().pipe(
    map(() => true),
    catchError(() => {
      auth.clearSession();
      return of(router.parseUrl('/login'));
    }),
  );
};

/** صفحه ورود: کاربر واردشده به داشبورد می‌رود */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isLoggedIn() ? inject(Router).parseUrl('/') : true;
};

/** مجوز مسیر از data.permission خوانده می‌شود */
export const permissionGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  return auth.can(route.data['permission']) || inject(Router).parseUrl('/');
};
