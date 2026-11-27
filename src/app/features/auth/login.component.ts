import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ThemeService } from '../../core/theme.service';
import { IconComponent } from '../../shared/icon.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, IconComponent, RouterLink],
  template: `
    <div class="relative grid min-h-screen place-items-center px-4">
      <button type="button" class="btn btn-ghost absolute end-4 top-4" (click)="theme.cycle()" aria-label="تغییر تم">
        <app-icon [name]="theme.mode() === 'dark' ? 'moon' : theme.mode() === 'light' ? 'sun' : 'monitor'" [size]="18" />
      </button>

      <main class="card w-full max-w-sm p-6 shadow-sm sm:p-8">
        <span class="mb-4 flex size-11 items-center justify-center rounded-xl bg-brand-700 text-white dark:bg-brand-500 dark:text-slate-950">
          <app-icon name="school" [size]="24" />
        </span>
        <h1 class="text-xl font-bold">ورود به سامانه مدرسه</h1>
        <p class="mt-1 text-sm text-slate-500">با شماره موبایل یا ایمیل خود وارد شوید.</p>

        <form [formGroup]="form" (ngSubmit)="submit()" class="mt-6 space-y-4">
          <div>
            <label class="label" for="login">شماره موبایل یا ایمیل</label>
            <input id="login" type="text" class="input" dir="ltr" autocomplete="username" inputmode="email" formControlName="login" />
            @if (fieldError('login'); as e) { <p class="field-error">{{ e }}</p> }
          </div>

          <div>
            <label class="label" for="password">رمز عبور</label>
            <input id="password" type="password" class="input" dir="ltr" autocomplete="current-password" formControlName="password" />
            @if (fieldError('password'); as e) { <p class="field-error">{{ e }}</p> }
          </div>

          @if (message()) {
            <p class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300" role="alert">{{ message() }}</p>
          }

          <button type="submit" class="btn btn-primary w-full" [disabled]="loading()">
            {{ loading() ? 'در حال ورود…' : 'ورود' }}
          </button>
          <p class="text-center text-sm"><a routerLink="/forgot-password" class="text-sky-600">رمز عبور را فراموش کرده‌اید؟</a></p>
        </form>
      </main>
    </div>
  `,
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  theme = inject(ThemeService);

  loading = signal(false);
  message = signal('');
  serverErrors = signal<Record<string, string[]>>({});

  form = this.fb.nonNullable.group({
    login: ['', Validators.required],
    password: ['', Validators.required],
  });

  fieldError(key: 'login' | 'password'): string | null {
    const server = this.serverErrors()[key]?.[0];
    if (server) return server;
    const c = this.form.controls[key];
    return c.touched && c.hasError('required') ? 'این فیلد الزامی است.' : null;
  }

  submit(): void {
    this.message.set('');
    this.serverErrors.set({});

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    const { login, password } = this.form.getRawValue();

    this.auth.login(login, password).subscribe({
      next: () => this.router.navigateByUrl('/'),
      error: (e: HttpErrorResponse) => {
        this.loading.set(false);
        if (e.status === 422) {
          this.serverErrors.set(e.error?.errors ?? {});
        } else if (e.status === 0) {
          this.message.set('ارتباط با سرور برقرار نشد. آدرس API و اجرای بک‌اند را بررسی کنید.');
        } else if (e.status === 429) {
          this.message.set('تعداد تلاش‌ها زیاد بود. چند لحظه بعد دوباره امتحان کنید.');
        } else {
          this.message.set('ورود انجام نشد. دوباره تلاش کنید.');
        }
      },
    });
  }
}
