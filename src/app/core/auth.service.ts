import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, of, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthUser } from './models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private tokenSignal = signal<string | null>(localStorage.getItem('token'));

  readonly user = signal<AuthUser | null>(null);
  readonly isLoggedIn = computed(() => !!this.tokenSignal());

  get token(): string | null {
    return this.tokenSignal();
  }

  login(login: string, password: string): Observable<{ token: string; user: AuthUser }> {
    return this.http
      .post<{ token: string; user: AuthUser }>(`${environment.apiUrl}/auth/login`, {
        login,
        password,
        device_name: 'web',
      })
      .pipe(
        tap((res) => {
          localStorage.setItem('token', res.token);
          this.tokenSignal.set(res.token);
          this.user.set(res.user);
        }),
      );
  }

  /** کاربر جاری را (در صورت نیاز) از سرور می‌گیرد */
  loadUser(): Observable<AuthUser | null> {
    const current = this.user();
    if (current) {
      return of(current);
    }
    return this.http.get<AuthUser>(`${environment.apiUrl}/auth/me`).pipe(tap((u) => this.user.set(u)));
  }

  logout(): void {
    const finish = () => this.clearSession(true);
    if (!this.token) {
      finish();
      return;
    }
    this.http
      .post(`${environment.apiUrl}/auth/logout`, {})
      .pipe(catchError(() => of(null)))
      .subscribe(finish);
  }

  clearSession(redirect = false): void {
    localStorage.removeItem('token');
    // کش آفلاین دفتر کلاسی (فهرست دانش‌آموزان و ...) از دستگاه پاک می‌شود؛ صف همگام‌سازی نگه داشته می‌شود
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('cb.roster.') || key.startsWith('cb.me.')) localStorage.removeItem(key);
    }
    this.tokenSignal.set(null);
    this.user.set(null);
    if (redirect) {
      this.router.navigateByUrl('/login');
    }
  }

  /** مجوز را بررسی می‌کند. چند مجوز با | جدا شوند: «یکی از آن‌ها کافی است» */
  can(permission?: string | null): boolean {
    if (!permission) {
      return true;
    }
    const perms = this.user()?.permissions ?? [];
    return perms.includes('*') || permission.split('|').some((p) => perms.includes(p));
  }
}
