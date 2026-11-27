import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { faDigits, Row, errMsg, fmtDateTime } from './security.models';
import { SecurityService } from './security.service';

const AUDIENCES: Record<string, string> = { all: 'همه', guardian: 'اولیا', student: 'دانش‌آموزان', staff: 'کارکنان' };

/** تنظیمات امنیتی، رضایت‌نامه‌ها و مجوز موقت مدیران سامانه */
@Component({
  selector: 'app-settings-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-4xl">
      <h1 class="mb-3 text-xl font-bold">تنظیمات امنیتی</h1>
      <div class="mb-3 flex gap-1 border-b border-slate-200 dark:border-slate-700">
        @for (t of tabs; track t.key) {
          <button type="button" class="px-4 py-2 text-sm" [class]="tab() === t.key ? 'border-b-2 border-sky-600 font-bold text-sky-700' : 'text-slate-500'" (click)="setTab(t.key)">{{ t.label }}</button>
        }
      </div>

      @if (tab() === 'policies' && s(); as s) {
        <div class="space-y-4">
          <div class="card p-5">
            <h2 class="mb-3 font-bold">رمز عبور</h2>
            <div class="grid gap-3 sm:grid-cols-3">
              <div><label class="label">حداقل طول</label><input class="input" type="number" min="6" max="64" [(ngModel)]="s['password']['min_length']" name="pMin" /></div>
              <div><label class="label">انقضای رمز (روز؛ ۰ = بدون انقضا)</label><input class="input" type="number" min="0" [(ngModel)]="s['password']['max_age_days']" name="pAge" /></div>
              <div class="space-y-1 pt-6 text-sm">
                <label class="flex items-center gap-2"><input type="checkbox" [(ngModel)]="s['password']['require_number']" name="pNum" /> الزام عدد</label>
                <label class="flex items-center gap-2"><input type="checkbox" [(ngModel)]="s['password']['require_mixed']" name="pMix" /> الزام حروف بزرگ و کوچک انگلیسی</label>
              </div>
            </div>
          </div>

          <div class="card p-5">
            <h2 class="mb-1 font-bold">احراز هویت دومرحله‌ای اجباری برای نقش‌ها</h2>
            <p class="mb-2 text-xs text-slate-500">کاربران این نقش‌ها تا فعال‌کردن دومرحله‌ای به سایر بخش‌ها دسترسی ندارند.</p>
            <div class="flex flex-wrap gap-x-5 gap-y-1">
              @for (r of roles(); track r['name']) {
                <label class="flex items-center gap-1.5 text-sm"><input type="checkbox" [checked]="s['two_factor']['required_roles'].includes(r['name'])" (change)="toggleRole(r['name'])" /> {{ r['label'] }}</label>
              }
            </div>
          </div>

          <div class="card p-5">
            <h2 class="mb-3 font-bold">نشست‌ها و هشدارها</h2>
            <div class="grid gap-3 sm:grid-cols-3">
              <div><label class="label">پایان نشست بی‌فعالیت (دقیقه؛ ۰ = خاموش)</label><input class="input" type="number" min="0" [(ngModel)]="s['session']['idle_timeout_minutes']" name="sIdle" /></div>
              <div><label class="label">حداکثر نشست هم‌زمان هر کاربر (۰ = نامحدود)</label><input class="input" type="number" min="0" [(ngModel)]="s['session']['max_sessions']" name="sMax" /></div>
              <div><label class="label">عمر هر نشست (روز؛ ۰ = نامحدود)</label><input class="input" type="number" min="0" [(ngModel)]="s['session']['token_lifetime_days']" name="sLife" /></div>
            </div>
            <div class="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
              <label class="flex items-center gap-2"><input type="checkbox" [(ngModel)]="s['alerts']['suspicious_login']" name="aSus" /> اعلان ورود مشکوک به خود کاربر</label>
              <label class="flex items-center gap-2"><input type="checkbox" [(ngModel)]="s['alerts']['notify_admins']" name="aAdm" /> اعلان ورود مشکوک به مدیر مدرسه</label>
            </div>
          </div>

          @if (canGlobal()) {
            <div class="card p-5">
              <h2 class="mb-1 font-bold">قفل حساب پس از ورود ناموفق <span class="badge">سراسری</span></h2>
              <div class="grid gap-3 sm:grid-cols-4">
                <div><label class="label">تعداد تلاش مجاز</label><input class="input" type="number" min="3" max="20" [(ngModel)]="s['lockout']['max_attempts']" name="lMax" /></div>
                <div><label class="label">در بازهٔ (دقیقه)</label><input class="input" type="number" min="1" [(ngModel)]="s['lockout']['window_minutes']" name="lWin" /></div>
                <div><label class="label">مدت قفل (دقیقه)</label><input class="input" type="number" min="1" [(ngModel)]="s['lockout']['lock_minutes']" name="lLock" /></div>
                <div><label class="label">سقف خطا برای یک IP</label><input class="input" type="number" min="0" [(ngModel)]="s['lockout']['ip_max_attempts']" name="lIp" /></div>
              </div>
            </div>
          }

          <div class="card p-5">
            <h2 class="mb-3 font-bold">دانلود، اشتراک‌گذاری و پرونده‌های محرمانه</h2>
            <div class="flex flex-wrap gap-x-6 gap-y-1 text-sm">
              <label class="flex items-center gap-2"><input type="checkbox" [(ngModel)]="s['downloads']['log']" name="dLog" /> ثبت همهٔ دانلودها و خروجی‌ها</label>
              <label class="flex items-center gap-2"><input type="checkbox" [(ngModel)]="s['downloads']['restrict']" name="dRes" /> محدودیت تعداد دانلود برای هر کاربر</label>
              <label class="flex items-center gap-2"><input type="checkbox" [(ngModel)]="s['confidential']['log_views']" name="cLog" /> ثبت مشاهدهٔ پرونده‌های محرمانه</label>
              <label class="flex items-center gap-2"><input type="checkbox" [(ngModel)]="s['confidential']['enforce']" name="cEnf" /> دسترسی به پرونده محرمانه فقط با مجوز موقت</label>
            </div>
            @if (s['downloads']['restrict']) {
              <div class="mt-3 grid gap-3 sm:grid-cols-2">
                <div><label class="label">سقف در ساعت</label><input class="input" type="number" min="1" [(ngModel)]="s['downloads']['max_per_hour']" name="dHour" /></div>
                <div><label class="label">سقف در روز</label><input class="input" type="number" min="1" [(ngModel)]="s['downloads']['max_per_day']" name="dDay" /></div>
              </div>
            }
          </div>

          <div class="card p-5">
            <h2 class="mb-3 font-bold">دسترسی مدیران سامانه به داده‌های مدرسه</h2>
            <select class="input max-w-md" [(ngModel)]="s['system_access']['mode']" name="saMode">
              <option value="allowed">آزاد (همراه با ثبت و اعلان به مدیر مدرسه)</option>
              <option value="grant_required">فقط با مجوز موقت که مدیر مدرسه صادر می‌کند</option>
            </select>
          </div>

          <div class="card p-5">
            <h2 class="mb-3 font-bold">سیاست نگهداری و حذف اطلاعات (روز)</h2>
            <div class="grid gap-3 sm:grid-cols-4">
              <div><label class="label">سوابق ورود</label><input class="input" type="number" min="30" [(ngModel)]="s['retention']['login_logs_days']" name="rLogin" /></div>
              <div><label class="label">رویدادهای امنیتی</label><input class="input" type="number" min="30" [(ngModel)]="s['retention']['events_days']" name="rEv" /></div>
              <div><label class="label">خروجی گزارش‌های ارسالی</label><input class="input" type="number" min="30" [(ngModel)]="s['retention']['report_runs_days']" name="rRun" /></div>
              <div><label class="label">نشست‌های پایان‌یافته</label><input class="input" type="number" min="7" [(ngModel)]="s['retention']['sessions_days']" name="rSess" /></div>
            </div>
          </div>

          @if (canGlobal()) {
            <div class="card p-5">
              <h2 class="mb-3 font-bold">پشتیبان‌گیری خودکار <span class="badge">سراسری</span></h2>
              <div class="grid items-end gap-3 sm:grid-cols-3">
                <label class="flex items-center gap-2 text-sm"><input type="checkbox" [(ngModel)]="s['backup']['auto']" name="bAuto" /> روزانه خودکار</label>
                <div><label class="label">ساعت (۰ تا ۲۳)</label><input class="input" type="number" min="0" max="23" [(ngModel)]="s['backup']['hour']" name="bHour" /></div>
                <div><label class="label">نگهداری آخرین N پشتیبان خودکار</label><input class="input" type="number" min="1" max="90" [(ngModel)]="s['backup']['keep']" name="bKeep" /></div>
              </div>
              <label class="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" [(ngModel)]="s['recovery']['enabled']" name="rcOn" /> فراموشی رمز با کد پیامکی (برای کاربران مدرسه‌ای دارای موبایل)</label>
              <p class="mt-2 text-xs text-slate-500">به cron سرور نیاز دارد: <span dir="ltr">* * * * * php artisan schedule:run</span></p>
            </div>
          }

          <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="save()">ذخیرهٔ تنظیمات</button>
        </div>
      }

      @if (tab() === 'consents') {
        <div class="mb-3 flex justify-end"><button type="button" class="btn btn-primary" (click)="openConsent()">متن جدید</button></div>
        <div class="space-y-3">
          @for (c of consents(); track c['id']) {
            <div class="card p-4">
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="font-bold">{{ c['title'] }}</h3>
                <span class="badge">{{ audiences[c['audience']] }}</span>
                <span class="badge">نسخهٔ {{ fa(c['version']) }}</span>
                @if (c['is_required']) { <span class="badge badge-warn">الزامی</span> }
                @if (!c['is_active']) { <span class="badge">غیرفعال</span> }
                <span class="text-xs text-slate-500">پذیرفته: {{ fa(c['accepted_count']) }}</span>
                <span class="ms-auto flex gap-1">
                  <button type="button" class="btn btn-ghost px-2 py-1" (click)="showReport(c)">گزارش پذیرش</button>
                  <button type="button" class="btn btn-ghost px-2 py-1" (click)="openConsent(c)">ویرایش</button>
                  <button type="button" class="btn btn-danger px-2 py-1" (click)="removeConsent(c)">حذف</button>
                </span>
              </div>
            </div>
          } @empty { <div class="card p-10 text-center text-slate-500">متنی تعریف نشده است (مثلاً «سیاست حریم خصوصی» یا «رضایت‌نامهٔ استفاده از تصویر دانش‌آموز»).</div> }
        </div>
      }

      @if (tab() === 'support') {
        <div class="card overflow-hidden">
          <div class="flex items-center justify-between p-4">
            <p class="text-sm text-slate-500">وقتی «دسترسی مدیران سامانه» روی «فقط با مجوز موقت» باشد، مدیر سامانه فقط در این بازه‌ها به مدرسهٔ شما دسترسی دارد.</p>
            <button type="button" class="btn btn-primary shrink-0" (click)="openGrant()">صدور مجوز</button>
          </div>
          <table class="rtable w-full text-sm"><tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            @for (g of grants(); track g['id']) {
              <tr>
                <td class="px-4 py-2.5 font-medium" data-label="مدیر سامانه">{{ g['user_name'] }}</td>
                <td class="px-4 py-2.5 text-xs" data-label="دلیل">{{ g['reason'] }}</td>
                <td class="px-4 py-2.5 text-xs" data-label="انقضا">{{ dt(g['expires_at']) }}</td>
                <td class="px-4 py-2.5" data-label="وضعیت">@if (g['revoked_at']) { <span class="badge">لغو شده</span> } @else { <span class="badge badge-ok">صادرشده</span> }</td>
                <td class="px-4 py-2 text-end" data-label="">@if (!g['revoked_at']) { <button type="button" class="btn btn-danger px-2 py-1" (click)="revokeGrant(g)">لغو</button> }</td>
              </tr>
            } @empty { <tr><td class="px-4 py-6 text-center text-slate-500">مجوزی صادر نشده است.</td></tr> }
          </tbody></table>
        </div>
      }
    </div>

    @if (consentForm(); as cf) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card flex max-h-[90vh] w-full max-w-2xl flex-col p-5">
        <h2 class="mb-3 font-bold">{{ cf['id'] ? 'ویرایش متن' : 'متن جدید' }}</h2>
        <div class="flex-1 space-y-3 overflow-auto">
          <div><label class="label">عنوان</label><input class="input" [(ngModel)]="cf['title']" name="cfTitle" /></div>
          <div><label class="label">متن کامل</label><textarea class="input min-h-48" [(ngModel)]="cf['body']" name="cfBody"></textarea></div>
          <div class="grid gap-3 sm:grid-cols-3">
            <div><label class="label">مخاطب</label><select class="input" [(ngModel)]="cf['audience']" name="cfAud">@for (a of audKeys; track a) { <option [value]="a">{{ audiences[a] }}</option> }</select></div>
            <label class="flex items-center gap-2 pt-6 text-sm"><input type="checkbox" [(ngModel)]="cf['is_required']" name="cfReq" /> پذیرش الزامی</label>
            <label class="flex items-center gap-2 pt-6 text-sm"><input type="checkbox" [(ngModel)]="cf['is_active']" name="cfAct" /> فعال</label>
          </div>
          @if (cf['id']) { <p class="text-xs text-slate-500">با تغییر متن، نسخه بالا می‌رود و همه باید دوباره بپذیرند.</p> }
        </div>
        <div class="mt-4 flex justify-end gap-2"><button type="button" class="btn btn-secondary" (click)="consentForm.set(null)">انصراف</button><button type="button" class="btn btn-primary" (click)="saveConsent()">ذخیره</button></div>
      </div></div>
    }

    @if (report(); as rp) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card flex max-h-[90vh] w-full max-w-lg flex-col p-5">
        <h2 class="mb-1 font-bold">گزارش پذیرش</h2>
        <p class="mb-3 text-sm">{{ fa(rp['accepted']) }} نفر از {{ fa(rp['total']) }} نفر پذیرفته‌اند.</p>
        <div class="flex-1 overflow-auto text-sm">
          <div class="mb-1 text-xs text-slate-500">هنوز نپذیرفته‌اند (حداکثر ۱۰۰ نفر):</div>
          @for (u of rp['pending']; track u['id']) { <div class="border-b border-slate-100 py-1 dark:border-slate-800">{{ u['name'] }} <span class="text-xs text-slate-500" dir="ltr">{{ u['mobile'] }}</span></div> }
        </div>
        <button type="button" class="btn btn-secondary mt-3" (click)="report.set(null)">بستن</button>
      </div></div>
    }

    @if (grantForm(); as gf) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card w-full max-w-md p-5">
        <h2 class="mb-3 font-bold">مجوز دسترسی مدیر سامانه</h2>
        <label class="label">مدیر سامانه</label>
        <select class="input" [(ngModel)]="gf['user_id']" name="gfUser">@for (u of systemUsers(); track u['id']) { <option [ngValue]="u['id']">{{ u['name'] }}</option> }</select>
        <label class="label mt-3">مدت (ساعت)</label><input class="input" type="number" min="1" max="168" [(ngModel)]="gf['hours']" name="gfHours" />
        <label class="label mt-3">دلیل</label><input class="input" [(ngModel)]="gf['reason']" name="gfReason" />
        <div class="mt-4 flex justify-end gap-2"><button type="button" class="btn btn-secondary" (click)="grantForm.set(null)">انصراف</button><button type="button" class="btn btn-primary" (click)="saveGrant()">صدور</button></div>
      </div></div>
    }
  `,
})
export class SettingsPageComponent {
  private api = inject(SecurityService);
  private toast = inject(ToastService);
  fa = faDigits;
  dt = fmtDateTime;
  audiences = AUDIENCES;
  audKeys = Object.keys(AUDIENCES);
  tabs = [{ key: 'policies', label: 'سیاست‌ها' }, { key: 'consents', label: 'رضایت‌نامه و حریم خصوصی' }, { key: 'support', label: 'دسترسی مدیر سامانه' }];

  tab = signal('policies');
  s = signal<Row | null>(null);
  roles = signal<Row[]>([]);
  canGlobal = signal(false);
  saving = signal(false);

  consents = signal<Row[]>([]);
  consentForm = signal<Row | null>(null);
  report = signal<Row | null>(null);

  grants = signal<Row[]>([]);
  systemUsers = signal<Row[]>([]);
  grantForm = signal<Row | null>(null);

  constructor() {
    this.api.settings().subscribe({ next: (r) => { this.s.set(r['settings']); this.roles.set(r['roles']); this.canGlobal.set(r['can_edit_global']); }, error: (e) => this.toast.error(errMsg(e)) });
  }

  setTab(k: string): void {
    this.tab.set(k);
    if (k === 'consents') this.loadConsents();
    if (k === 'support') this.loadGrants();
  }

  toggleRole(n: string): void {
    const s = this.s()!;
    const cur: string[] = s['two_factor']['required_roles'];
    s['two_factor']['required_roles'] = cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n];
  }

  save(): void {
    const body: Row = { ...this.s()! };
    if (!this.canGlobal()) { delete body['lockout']; delete body['backup']; }
    this.saving.set(true);
    this.api.saveSettings(body).subscribe({
      next: (r) => { this.saving.set(false); this.s.set(r['settings']); this.toast.success('تنظیمات ذخیره شد.'); },
      error: (e) => { this.saving.set(false); this.toast.error(errMsg(e)); },
    });
  }

  loadConsents(): void { this.api.consents().subscribe({ next: (r) => this.consents.set(r['data']), error: (e) => this.toast.error(errMsg(e)) }); }
  openConsent(c?: Row): void { this.consentForm.set(c ? { ...c } : { title: '', body: '', audience: 'all', is_required: false, is_active: true }); }
  saveConsent(): void {
    const f = this.consentForm()!;
    if (!f['title']?.trim() || !f['body']?.trim()) return this.toast.error('عنوان و متن را بنویسید.');
    const body = { title: f['title'], body: f['body'], audience: f['audience'], is_required: !!f['is_required'], is_active: !!f['is_active'] };
    const req = f['id'] ? this.api.updateConsent(f['id'], body) : this.api.createConsent(body);
    req.subscribe({ next: () => { this.consentForm.set(null); this.toast.success('ذخیره شد.'); this.loadConsents(); }, error: (e) => this.toast.error(errMsg(e)) });
  }
  removeConsent(c: Row): void {
    if (!confirm('این متن حذف شود؟ سوابق پذیرش آن هم پاک می‌شود.')) return;
    this.api.deleteConsent(c['id']).subscribe({ next: () => { this.toast.success('حذف شد.'); this.loadConsents(); }, error: (e) => this.toast.error(errMsg(e)) });
  }
  showReport(c: Row): void { this.api.consentReport(c['id']).subscribe({ next: (r) => this.report.set(r), error: (e) => this.toast.error(errMsg(e)) }); }

  loadGrants(): void { this.api.supportGrants().subscribe({ next: (r) => { this.grants.set(r['data']); this.systemUsers.set(r['system_users']); }, error: (e) => this.toast.error(errMsg(e)) }); }
  openGrant(): void { this.grantForm.set({ user_id: this.systemUsers()[0]?.['id'] ?? null, hours: 4, reason: '' }); }
  saveGrant(): void {
    const f = this.grantForm()!;
    if (!f['user_id'] || !f['reason']?.trim()) return this.toast.error('مدیر سامانه و دلیل را مشخص کنید.');
    this.api.createSupportGrant(f).subscribe({ next: () => { this.grantForm.set(null); this.toast.success('مجوز صادر شد.'); this.loadGrants(); }, error: (e) => this.toast.error(errMsg(e)) });
  }
  revokeGrant(g: Row): void { this.api.revokeSupportGrant(g['id']).subscribe({ next: () => { this.toast.success('لغو شد.'); this.loadGrants(); }, error: (e) => this.toast.error(errMsg(e)) }); }
}
