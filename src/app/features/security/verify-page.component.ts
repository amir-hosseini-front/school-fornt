import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { errMsg } from './security.models';
import { SecurityService } from './security.service';

/** تأیید دومرحله‌ای پس از ورود (خارج از قالب اصلی برنامه) */
@Component({
  selector: 'app-verify-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="flex min-h-screen items-center justify-center p-4">
      <div class="card w-full max-w-sm p-6">
        <h1 class="text-lg font-bold">تأیید دومرحله‌ای</h1>
        @if (!useRecovery()) {
          <p class="mt-1 text-sm text-slate-500">کد شش‌رقمی برنامهٔ احراز هویت خود را وارد کنید.</p>
          <input class="input mt-4 text-center text-xl tracking-widest" dir="ltr" inputmode="numeric" maxlength="6" autofocus [(ngModel)]="code" name="vCode" (keyup.enter)="submit()" />
        } @else {
          <p class="mt-1 text-sm text-slate-500">یکی از کدهای بازیابی ذخیره‌شده را وارد کنید (هر کد فقط یک بار).</p>
          <input class="input mt-4 text-center" dir="ltr" autofocus [(ngModel)]="recovery" name="vRec" placeholder="xxxx-xxxx" (keyup.enter)="submit()" />
        }
        <button type="button" class="btn btn-primary mt-4 w-full" [disabled]="busy()" (click)="submit()">تأیید</button>
        <button type="button" class="mt-3 w-full text-sm text-sky-600" (click)="useRecovery.set(!useRecovery())">{{ useRecovery() ? 'استفاده از کد برنامه' : 'استفاده از کد بازیابی' }}</button>
      </div>
    </div>
  `,
})
export class VerifyPageComponent {
  private api = inject(SecurityService);
  private router = inject(Router);
  private toast = inject(ToastService);
  code = '';
  recovery = '';
  busy = signal(false);
  useRecovery = signal(false);

  submit(): void {
    const body = this.useRecovery() ? { recovery_code: this.recovery } : { code: this.code };
    this.busy.set(true);
    this.api.twoFactorVerify(body).subscribe({
      next: () => { this.busy.set(false); this.router.navigateByUrl('/'); },
      error: (e) => {
        this.busy.set(false);
        this.toast.error(errMsg(e));
        if (e?.status === 429 || e?.status === 401) location.href = '/login';
      },
    });
  }
}
