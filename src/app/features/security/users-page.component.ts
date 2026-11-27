import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { SCOPE_LABELS, Row, errMsg, fmtDateTime } from './security.models';
import { SecurityService } from './security.service';

/** حساب کاربران: نقش‌ها، محدودیت کلاس/درس، قفل، رمز موقت، نشست‌ها، دومرحله‌ای */
@Component({
  selector: 'app-users-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-6xl">
      <h1 class="mb-1 text-xl font-bold">کاربران و دسترسی‌ها</h1>
      <p class="mb-4 text-sm text-slate-500">نقش هر کاربر را تعیین کنید و برای معلمان در صورت نیاز دسترسی را به چند کلاس یا درس محدود کنید.</p>

      <div class="card mb-3 flex flex-wrap items-end gap-3 p-3">
        <div class="min-w-48 flex-1"><label class="label">جست‌وجو</label><input class="input" [(ngModel)]="search" name="uSearch" placeholder="نام، نام کاربری یا موبایل" (keyup.enter)="load(1)" /></div>
        <div><label class="label">نقش</label>
          <select class="input" [(ngModel)]="roleFilter" name="uRole" (change)="load(1)"><option value="">همه</option>@for (r of assignable(); track r['name']) { <option [value]="r['name']">{{ r['label'] }}</option> }</select>
        </div>
        <button type="button" class="btn btn-primary" (click)="load(1)">جست‌وجو</button>
      </div>

      <div class="card overflow-hidden">
        <table class="rtable w-full text-sm">
          <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
            <tr><th class="px-4 py-3 text-start font-medium">کاربر</th><th class="px-4 py-3 text-start font-medium">نقش‌ها</th><th class="px-4 py-3 text-start font-medium">وضعیت</th><th class="px-4 py-3 text-start font-medium">آخرین ورود</th><th class="px-4 py-3"></th></tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            @for (u of rows(); track u['id']) {
              <tr>
                <td class="px-4 py-3 font-medium" data-label="کاربر">{{ u['name'] }}<br /><span class="text-xs font-normal text-slate-500" dir="ltr">{{ u['username'] || u['mobile'] }}</span></td>
                <td class="px-4 py-3" data-label="نقش‌ها">@for (r of u['roles']; track r) { <span class="badge me-1">{{ labels()[r] || r }}</span> }</td>
                <td class="px-4 py-3 text-xs" data-label="وضعیت">
                  @if (u['two_factor']) { <span class="badge badge-ok">۲مرحله‌ای</span> }
                  @if (u['locked']) { <span class="badge badge-danger">قفل</span> }
                  @if (u['must_change_password']) { <span class="badge badge-warn">تغییر رمز</span> }
                  @if (!u['is_active']) { <span class="badge">غیرفعال</span> }
                  @if (u['sessions']) { <span class="text-slate-500">{{ u['sessions'] }} نشست</span> }
                </td>
                <td class="px-4 py-3 text-xs" data-label="آخرین ورود">{{ dt(u['last_login']) }}</td>
                <td class="px-4 py-2" data-label="">
                  <div class="flex flex-wrap justify-end gap-1">
                    @if (auth.can('security.roles')) {
                      <button type="button" class="btn btn-ghost px-2 py-1" (click)="openRoles(u)">نقش</button>
                      @if (u['school_id']) { <button type="button" class="btn btn-ghost px-2 py-1" (click)="openScopes(u)">محدودیت</button> }
                    }
                    @if (auth.can('security.users')) {
                      @if (u['locked']) { <button type="button" class="btn btn-ghost px-2 py-1" (click)="act(u, 'unlock')">بازکردن قفل</button> }
                      <button type="button" class="btn btn-ghost px-2 py-1" (click)="act(u, 'reset')">رمز موقت</button>
                      @if (u['sessions']) { <button type="button" class="btn btn-ghost px-2 py-1" (click)="act(u, 'sessions')">بستن نشست‌ها</button> }
                      @if (u['two_factor']) { <button type="button" class="btn btn-ghost px-2 py-1" (click)="act(u, '2fa')">حذف ۲مرحله‌ای</button> }
                    }
                  </div>
                </td>
              </tr>
            } @empty { <tr><td colspan="5" class="px-4 py-10 text-center text-slate-500">کاربری پیدا نشد.</td></tr> }
          </tbody>
        </table>
      </div>
      <div class="mt-3 flex items-center justify-between text-sm">
        <button type="button" class="btn btn-secondary" [disabled]="page() <= 1" (click)="load(page() - 1)">قبلی</button>
        <span class="text-slate-500">صفحهٔ {{ page() }} از {{ last() }}</span>
        <button type="button" class="btn btn-secondary" [disabled]="page() >= last()" (click)="load(page() + 1)">بعدی</button>
      </div>
    </div>

    @if (tempPw()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card w-full max-w-sm p-5">
        <h2 class="mb-2 font-bold">رمز موقت</h2>
        <div class="rounded-lg bg-slate-100 p-3 text-center font-mono text-lg dark:bg-slate-800" dir="ltr">{{ tempPw() }}</div>
        <p class="mt-2 text-xs text-slate-500">فقط همین یک بار نمایش داده می‌شود. کاربر در اولین ورود باید رمز را تغییر دهد.</p>
        <button type="button" class="btn btn-primary mt-3 w-full" (click)="tempPw.set('')">فهمیدم</button>
      </div></div>
    }

    @if (roleUser(); as ru) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card w-full max-w-md p-5">
        <h2 class="mb-3 font-bold">نقش‌های {{ ru['name'] }}</h2>
        @for (r of assignable(); track r['name']) {
          <label class="flex items-center gap-2 py-1 text-sm"><input type="checkbox" [checked]="pickedRoles().includes(r['name'])" (change)="toggleRole(r['name'])" /> {{ r['label'] }}</label>
        }
        <div class="mt-4 flex justify-end gap-2"><button type="button" class="btn btn-secondary" (click)="roleUser.set(null)">انصراف</button><button type="button" class="btn btn-primary" (click)="saveRoles()">ذخیره</button></div>
      </div></div>
    }

    @if (scopeUser(); as su) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card flex max-h-[90vh] w-full max-w-2xl flex-col p-5">
        <h2 class="mb-1 font-bold">محدودیت دسترسی {{ su['name'] }}</h2>
        <p class="mb-3 text-xs text-slate-500">اگر برای یک نوع هیچ موردی انتخاب نشود، کاربر محدودیتی ندارد. کاربر فقط داده‌های همین کلاس/درس/پایه‌ها (دانش‌آموزان، دفتر کلاسی، حضور و غیاب، تکالیف، آزمون‌ها، برنامه هفتگی، کلاس آنلاین) را می‌بیند و ثبت می‌کند.</p>
        <div class="flex-1 space-y-3 overflow-auto">
          @for (t of scopeTypes; track t) {
            <div>
              <div class="mb-1 text-sm font-medium">{{ scopeLabels[t] }}</div>
              <div class="flex flex-wrap gap-x-4 gap-y-1">
                @for (o of options()[t] || []; track o['id']) {
                  <label class="flex items-center gap-1.5 text-sm"><input type="checkbox" [checked]="picked()[t].includes(o['id'])" (change)="toggleScope(t, o['id'])" /> {{ o['name'] || o['title'] || o['id'] }}</label>
                } @empty { <span class="text-xs text-slate-500">موردی تعریف نشده است.</span> }
              </div>
            </div>
          }
        </div>
        <div class="mt-4 flex justify-end gap-2"><button type="button" class="btn btn-secondary" (click)="scopeUser.set(null)">انصراف</button><button type="button" class="btn btn-primary" (click)="saveScopes()">ذخیره</button></div>
      </div></div>
    }
  `,
})
export class UsersPageComponent {
  private api = inject(SecurityService);
  private toast = inject(ToastService);
  auth = inject(AuthService);
  dt = fmtDateTime;
  scopeLabels = SCOPE_LABELS;
  scopeTypes = ['classroom', 'subject', 'grade'];

  search = '';
  roleFilter = '';
  rows = signal<Row[]>([]);
  page = signal(1);
  last = signal(1);
  labels = signal<Record<string, string>>({});
  assignable = signal<Row[]>([]);
  tempPw = signal('');

  roleUser = signal<Row | null>(null);
  pickedRoles = signal<string[]>([]);

  scopeUser = signal<Row | null>(null);
  options = signal<Record<string, Row[]>>({});
  picked = signal<Record<string, number[]>>({ classroom: [], subject: [], grade: [] });

  constructor() { this.load(1); }

  load(p: number): void {
    this.api.users({ search: this.search, role: this.roleFilter, page: p }).subscribe({
      next: (r) => { this.rows.set(r['data']); this.page.set(r['current_page']); this.last.set(r['last_page']); this.labels.set(r['role_labels']); this.assignable.set(r['assignable_roles']); },
      error: (e) => this.toast.error(errMsg(e)),
    });
  }

  act(u: Row, kind: 'unlock' | 'reset' | 'sessions' | '2fa'): void {
    const texts: Record<string, string> = { unlock: 'قفل این حساب باز شود؟', reset: 'رمز موقت جدید برای این کاربر ساخته شود؟ رمز فعلی و نشست‌ها از بین می‌رود.', sessions: 'همهٔ نشست‌های این کاربر بسته شود؟', '2fa': 'احراز هویت دومرحلهٔ این کاربر حذف شود؟' };
    if (!confirm(texts[kind])) return;
    const req = kind === 'unlock' ? this.api.unlockUser(u['id']) : kind === 'reset' ? this.api.resetUserPassword(u['id']) : kind === 'sessions' ? this.api.revokeUserSessions(u['id']) : this.api.disableUser2fa(u['id']);
    req.subscribe({
      next: (r) => { if (kind === 'reset') this.tempPw.set(r['temporary_password']); else this.toast.success('انجام شد.'); this.load(this.page()); },
      error: (e) => this.toast.error(errMsg(e)),
    });
  }

  openRoles(u: Row): void { this.pickedRoles.set([...u['roles']]); this.roleUser.set(u); }
  toggleRole(n: string): void { this.pickedRoles.update((p) => (p.includes(n) ? p.filter((x) => x !== n) : [...p, n])); }
  saveRoles(): void {
    const u = this.roleUser()!;
    this.api.setUserRoles(u['id'], this.pickedRoles()).subscribe({
      next: () => { this.toast.success('نقش‌ها ذخیره شد.'); this.roleUser.set(null); this.load(this.page()); },
      error: (e) => this.toast.error(errMsg(e)),
    });
  }

  openScopes(u: Row): void {
    this.picked.set({ classroom: [], subject: [], grade: [] });
    this.scopeUser.set(u);
    this.api.scopes(u['id']).subscribe({ next: (r) => this.picked.set({ classroom: r['classroom'], subject: r['subject'], grade: r['grade'] }) });
    const items = (x: any): Row[] => (Array.isArray(x) ? x : x?.data ?? []);
    this.api.structureList('classrooms').subscribe({ next: (r) => this.options.update((o) => ({ ...o, classroom: items(r) })) });
    this.api.structureList('subjects').subscribe({ next: (r) => this.options.update((o) => ({ ...o, subject: items(r) })) });
    this.api.structureList('grades').subscribe({ next: (r) => this.options.update((o) => ({ ...o, grade: items(r) })) });
  }
  toggleScope(t: string, id: number): void {
    this.picked.update((p) => ({ ...p, [t]: p[t].includes(id) ? p[t].filter((x) => x !== id) : [...p[t], id] }));
  }
  saveScopes(): void {
    const u = this.scopeUser()!;
    this.api.setScopes(u['id'], this.picked()).subscribe({
      next: () => { this.toast.success('ذخیره شد.'); this.scopeUser.set(null); },
      error: (e) => this.toast.error(errMsg(e)),
    });
  }
}
