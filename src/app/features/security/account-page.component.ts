import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { LOGIN_BADGE, LOGIN_STATUS, Row, errMsg, fmtDateTime } from './security.models';
import { SecurityService } from './security.service';

/** امنیت حساب من: رمز عبور، احراز هویت دومرحله‌ای، نشست‌ها و سوابق ورود */
@Component({
  selector: 'app-account-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-4xl space-y-4">
      <h1 class="text-xl font-bold">امنیت حساب من</h1>

      @if (need() === 'password') { <div class="card border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">برای ادامه باید رمز عبور خود را تغییر دهید.</div> }
      @if (need() === '2fa') { <div class="card border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">برای نقش شما فعال‌سازی احراز هویت دومرحله‌ای اجباری است. آن را در بخش پایین فعال کنید.</div> }

      <div class="card p-5">
        <h2 class="mb-3 font-bold">تغییر رمز عبور</h2>
        <div class="grid gap-3 sm:grid-cols-3">
          <div><label class="label">رمز فعلی</label><input class="input" type="password" autocomplete="current-password" [(ngModel)]="pw['current_password']" name="pwCur" /></div>
          <div><label class="label">رمز جدید</label><input class="input" type="password" autocomplete="new-password" [(ngModel)]="pw['password']" name="pwNew" /></div>
          <div><label class="label">تکرار رمز جدید</label><input class="input" type="password" autocomplete="new-password" [(ngModel)]="pw['password_confirmation']" name="pwRep" /></div>
        </div>
        <p class="mt-2 text-xs text-slate-500">پس از تغییر، سایر نشست‌های شما بسته می‌شود.</p>
        <button type="button" class="btn btn-primary mt-3" [disabled]="busy()" (click)="changePassword()">تغییر رمز</button>
      </div>

      <div class="card p-5">
        <h2 class="mb-1 font-bold">احراز هویت دومرحله‌ای</h2>
        <p class="mb-3 text-sm text-slate-500">با یک برنامهٔ احراز هویت (Google Authenticator، Microsoft Authenticator، Aegis و ...) در هر ورود یک کد شش‌رقمی هم لازم می‌شود.</p>

        @if (tf()['enabled']) {
          <p class="mb-3 text-sm"><span class="badge badge-ok">فعال</span> کدهای بازیابی باقی‌مانده: {{ tf()['recovery_left'] }}</p>
          <div class="grid gap-3 sm:grid-cols-3">
            <div><label class="label">رمز عبور</label><input class="input" type="password" [(ngModel)]="off['password']" name="offPw" /></div>
            <div><label class="label">کد فعلی برنامه</label><input class="input" inputmode="numeric" maxlength="6" [(ngModel)]="off['code']" name="offCode" /></div>
            <div class="flex items-end gap-2">
              <button type="button" class="btn btn-danger" [disabled]="busy()" (click)="disable()">غیرفعال‌سازی</button>
              <button type="button" class="btn btn-secondary" [disabled]="busy()" (click)="regen()">کدهای بازیابی جدید</button>
            </div>
          </div>
        } @else if (setup()) {
          <ol class="list-decimal space-y-2 ps-5 text-sm">
            <li>در برنامهٔ احراز هویت «افزودن دستی / وارد کردن کلید» را بزنید و این کلید را وارد کنید :</li>
          </ol>
          <div class="my-3 rounded-lg bg-slate-100 p-3 text-center font-mono text-lg tracking-widest dark:bg-slate-800" dir="ltr">{{ grouped(setup()!['secret']) }}</div>
          <p class="text-xs text-slate-500">نوع کلید: مبتنی بر زمان (TOTP)، ۶ رقمی، ۳۰ ثانیه‌ای.</p>
          <div class="mt-3 flex items-end gap-3">
            <div><label class="label">کد شش‌رقمی نمایش‌داده‌شده در برنامه</label><input class="input w-40" inputmode="numeric" maxlength="6" dir="ltr" [(ngModel)]="code" name="enCode" /></div>
            <button type="button" class="btn btn-primary" [disabled]="busy()" (click)="enable()">تأیید و فعال‌سازی</button>
          </div>
        } @else {
          <p class="mb-3 text-sm"><span class="badge">غیرفعال</span></p>
          <button type="button" class="btn btn-primary" [disabled]="busy()" (click)="startSetup()">راه‌اندازی</button>
        }

        @if (codes().length) {
          <div class="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-3 dark:bg-amber-950/30">
            <p class="mb-2 text-sm font-medium">کدهای بازیابی را همین حالا جای امنی ذخیره کنید؛ هرکدام یک بار مصرف است و دوباره نمایش داده نمی‌شود.</p>
            <div class="grid grid-cols-2 gap-1 font-mono text-sm sm:grid-cols-4" dir="ltr">@for (c of codes(); track c) { <span>{{ c }}</span> }</div>
          </div>
        }
      </div>

      <div class="card overflow-hidden">
        <div class="flex items-center justify-between p-4">
          <h2 class="font-bold">نشست‌های فعال</h2>
          <button type="button" class="btn btn-secondary" (click)="revokeOthers()">بستن سایر نشست‌ها</button>
        </div>
        <table class="rtable w-full text-sm">
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            @for (s of sessions(); track s['id']) {
              <tr>
                <td class="px-4 py-3" data-label="دستگاه">{{ s['device'] }} @if (s['current']) { <span class="badge badge-ok">این دستگاه</span> }</td>
                <td class="px-4 py-3 text-xs" data-label="IP" dir="ltr">{{ s['ip'] || '—' }}</td>
                <td class="px-4 py-3 text-xs" data-label="آخرین فعالیت">{{ dt(s['last_seen_at']) }}</td>
                <td class="px-4 py-2 text-end" data-label=""><button type="button" class="btn btn-ghost px-2 py-1" (click)="revoke(s)">بستن</button></td>
              </tr>
            } @empty { <tr><td class="px-4 py-6 text-center text-slate-500">نشستی نیست.</td></tr> }
          </tbody>
        </table>
      </div>

      <div class="card overflow-hidden">
        <h2 class="p-4 font-bold">سوابق ورود اخیر من</h2>
        <table class="rtable w-full text-sm">
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            @for (h of history(); track $index) {
              <tr>
                <td class="px-4 py-2.5" data-label="رویداد"><span [class]="badges[h['status']] || 'badge'">{{ statuses[h['status']] || h['status'] }}</span></td>
                <td class="px-4 py-2.5 text-xs" data-label="دستگاه">{{ h['device'] || '—' }}</td>
                <td class="px-4 py-2.5 text-xs" data-label="IP" dir="ltr">{{ h['ip'] || '—' }}</td>
                <td class="px-4 py-2.5 text-xs" data-label="زمان">{{ dt(h['created_at']) }}</td>
              </tr>
            } @empty { <tr><td class="px-4 py-6 text-center text-slate-500">سابقه‌ای نیست.</td></tr> }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class AccountPageComponent {
  private api = inject(SecurityService);
  private toast = inject(ToastService);
  need = signal<string>(inject(ActivatedRoute).snapshot.queryParamMap.get('need') ?? '');

  busy = signal(false);
  pw: Row = {};
  off: Row = {};
  code = '';
  tf = signal<Row>({});
  setup = signal<Row | null>(null);
  codes = signal<string[]>([]);
  sessions = signal<Row[]>([]);
  history = signal<Row[]>([]);
  dt = fmtDateTime;
  statuses = LOGIN_STATUS;
  badges = LOGIN_BADGE;

  constructor() {
    this.loadAll();
  }

  loadAll(): void {
    this.api.twoFactor().subscribe({ next: (r) => this.tf.set(r) });
    this.api.sessions().subscribe({ next: (r) => this.sessions.set(r['data']) });
    this.api.loginHistory().subscribe({ next: (r) => this.history.set(r['data']) });
  }

  grouped(s: string): string { return s.replace(/(.{4})/g, '$1 ').trim(); }

  private run(obs: any, ok: (r: any) => void): void {
    this.busy.set(true);
    obs.subscribe({ next: (r: any) => { this.busy.set(false); ok(r); }, error: (e: any) => { this.busy.set(false); this.toast.error(errMsg(e)); } });
  }

  changePassword(): void {
    if (!this.pw['current_password'] || !this.pw['password']) return this.toast.error('رمز فعلی و جدید را وارد کنید.');
    this.run(this.api.changePassword(this.pw), (r) => { this.toast.success(r['message']); this.pw = {}; this.need.set(''); this.loadAll(); });
  }

  startSetup(): void { this.run(this.api.twoFactorSetup(), (r) => { this.setup.set(r); this.codes.set([]); }); }

  enable(): void {
    this.run(this.api.twoFactorEnable(this.code), (r) => { this.codes.set(r['recovery_codes']); this.setup.set(null); this.code = ''; this.need.set(''); this.toast.success('احراز هویت دومرحله‌ای فعال شد.'); this.loadAll(); });
  }

  disable(): void { this.run(this.api.twoFactorDisable(this.off), (r) => { this.toast.success(r['message']); this.off = {}; this.codes.set([]); this.loadAll(); }); }

  regen(): void {
    if (!this.off['password']) return this.toast.error('رمز عبور را وارد کنید.');
    this.run(this.api.recoveryCodes(this.off['password']), (r) => { this.codes.set(r['recovery_codes']); this.loadAll(); });
  }

  revoke(s: Row): void {
    this.api.revokeSession(s['id']).subscribe({
      next: () => { this.toast.success('نشست بسته شد.'); if (s['current']) location.href = '/login'; else this.loadAll(); },
      error: (e) => this.toast.error(errMsg(e)),
    });
  }

  revokeOthers(): void {
    this.api.revokeOthers().subscribe({ next: (r) => { this.toast.success(r['closed'] + ' نشست بسته شد.'); this.loadAll(); }, error: (e) => this.toast.error(errMsg(e)) });
  }
}
