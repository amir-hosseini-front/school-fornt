import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { errMsg } from './security.models';
import { SecurityService } from './security.service';

/** فراموشی رمز: ۱) دریافت کد پیامکی ۲) وارد کردن کد و رمز جدید */
@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="flex min-h-screen items-center justify-center p-4">
      <div class="card w-full max-w-sm p-6">
        <h1 class="text-lg font-bold">بازیابی رمز عبور</h1>

        @if (step() === 1) {
          <p class="mt-1 text-sm text-slate-500">شمارهٔ موبایل یا ایمیل حساب خود را وارد کنید تا کد بازیابی برایتان پیامک شود.</p>
          <label class="label mt-4" for="fpLogin">شماره موبایل یا ایمیل</label>
          <input id="fpLogin" class="input" dir="ltr" [(ngModel)]="login" name="fpLogin" (keyup.enter)="send()" />
          <button type="button" class="btn btn-primary mt-4 w-full" [disabled]="busy() || !login" (click)="send()">ارسال کد</button>
        } @else {
          <p class="mt-1 text-sm text-slate-500">اگر حسابی با این مشخصات باشد، کد به موبایل ثبت‌شده پیامک شده است (تا ۱۰ دقیقه معتبر).</p>
          <label class="label mt-4">کد پیامک‌شده</label>
          <input class="input text-center tracking-widest" dir="ltr" inputmode="numeric" maxlength="6" [(ngModel)]="code" name="fpCode" />
          <label class="label mt-3">رمز جدید</label>
          <input class="input" type="password" autocomplete="new-password" [(ngModel)]="password" name="fpPw" />
          <label class="label mt-3">تکرار رمز جدید</label>
          <input class="input" type="password" autocomplete="new-password" [(ngModel)]="confirm" name="fpPw2" />
          <label class="label mt-3">کد برنامهٔ احراز هویت (فقط اگر دومرحله‌ای دارید)</label>
          <input class="input" dir="ltr" inputmode="numeric" maxlength="12" [(ngModel)]="twoFactor" name="fpTf" />
          <button type="button" class="btn btn-primary mt-4 w-full" [disabled]="busy() || !code || !password" (click)="reset()">تغییر رمز</button>
          <button type="button" class="mt-3 w-full text-sm text-sky-600" (click)="step.set(1)">ارسال دوبارهٔ کد</button>
        }
        <a routerLink="/login" class="mt-4 block text-center text-sm text-slate-500">بازگشت به ورود</a>
      </div>
    </div>
  `,
})
export class ForgotPasswordComponent {
  private api = inject(SecurityService);
  private toast = inject(ToastService);
  private router = inject(Router);
  step = signal(1);
  busy = signal(false);
  login = '';
  code = '';
  password = '';
  confirm = '';
  twoFactor = '';

  send(): void {
    this.busy.set(true);
    this.api.recoveryRequest(this.login).subscribe({
      next: (r) => { this.busy.set(false); this.toast.success(r['message']); this.step.set(2); },
      error: (e) => { this.busy.set(false); this.toast.error(errMsg(e)); },
    });
  }

  reset(): void {
    this.busy.set(true);
    const body: Record<string, any> = { login: this.login, code: this.code, password: this.password, password_confirmation: this.confirm };
    if (this.twoFactor) body['two_factor_code'] = this.twoFactor;
    this.api.recoveryReset(body).subscribe({
      next: (r) => { this.busy.set(false); this.toast.success(r['message']); this.router.navigateByUrl('/login'); },
      error: (e) => { this.busy.set(false); this.toast.error(errMsg(e)); },
    });
  }
}
