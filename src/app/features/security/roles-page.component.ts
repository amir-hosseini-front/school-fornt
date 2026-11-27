import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { faDigits, Row, errMsg } from './security.models';
import { SecurityService } from './security.service';

/** نقش‌ها و ماتریس مجوزها */
@Component({
  selector: 'app-roles-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-5xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">نقش‌ها و مجوزها</h1>
          <p class="mt-1 text-sm text-slate-500">نقش‌های سیستمی بین همهٔ مدرسه‌ها مشترک‌اند. برای نیاز خاص مدرسهٔ خود «نقش سفارشی» بسازید؛ فقط مجوزهایی را می‌توانید بدهید که خودتان دارید.</p>
        </div>
        <button type="button" class="btn btn-primary" (click)="open()">نقش سفارشی جدید</button>
      </div>

      <div class="card overflow-hidden">
        <table class="rtable w-full text-sm">
          <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
            <tr><th class="px-4 py-3 text-start font-medium">نقش</th><th class="px-4 py-3 text-start font-medium">نوع</th><th class="px-4 py-3 text-start font-medium">مجوزها</th><th class="px-4 py-3 text-start font-medium">کاربران</th><th class="px-4 py-3"></th></tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            @for (r of rows(); track r['id']) {
              <tr>
                <td class="px-4 py-3 font-medium" data-label="نقش">{{ r['label'] }}<br /><span class="text-xs font-normal text-slate-500">{{ r['description'] }}</span></td>
                <td class="px-4 py-3" data-label="نوع"><span class="badge">{{ r['is_system'] ? 'سیستمی' : 'سفارشی' }}</span></td>
                <td class="px-4 py-3" data-label="مجوزها">{{ fa(r['permissions_count']) }}</td>
                <td class="px-4 py-3" data-label="کاربران">{{ fa(r['users_count']) }}</td>
                <td class="px-4 py-2" data-label="">
                  <div class="flex justify-end gap-1">
                    <button type="button" class="btn btn-ghost px-2 py-1" (click)="open(r)">{{ r['editable'] ? 'ویرایش' : 'مشاهده' }}</button>
                    <button type="button" class="btn btn-ghost px-2 py-1" title="ساخت نقش سفارشی با همین مجوزها" (click)="open(undefined, r)">کپی</button>
                    @if (r['is_system'] && canSystem() && r['name'] !== 'admin') { <button type="button" class="btn btn-ghost px-2 py-1" (click)="reset(r)">پیش‌فرض</button> }
                    @if (!r['is_system']) { <button type="button" class="btn btn-danger px-2 py-1" (click)="remove(r)">حذف</button> }
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    @if (formOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
        <div class="card flex max-h-[90vh] w-full max-w-3xl flex-col p-5">
          <h2 class="mb-3 font-bold">{{ editing() ? (readonly() ? 'مشاهدهٔ نقش' : 'ویرایش نقش') : 'نقش سفارشی جدید' }}</h2>
          @if (!isSystem()) {
            <div class="grid gap-3 sm:grid-cols-2">
              <div><label class="label">نام نقش</label><input class="input" [(ngModel)]="form['label']" name="rLabel" [disabled]="readonly()" /></div>
              <div><label class="label">توضیح</label><input class="input" [(ngModel)]="form['description']" name="rDesc" [disabled]="readonly()" /></div>
            </div>
          } @else { <p class="text-sm text-amber-700">این نقش بین همهٔ مدرسه‌ها مشترک است؛ تغییر آن روی همهٔ مدرسه‌ها اثر می‌گذارد.</p> }

          <div class="mt-3 flex-1 space-y-3 overflow-auto">
            @for (g of groups(); track g['key']) {
              <div class="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
                <div class="mb-2 flex items-center justify-between">
                  <span class="font-medium">{{ g['label'] }}</span>
                  @if (!readonly()) { <button type="button" class="text-xs text-sky-600" (click)="toggleGroup(g)">{{ allOn(g) ? 'برداشتن همه' : 'انتخاب همه' }}</button> }
                </div>
                <div class="flex flex-wrap gap-x-5 gap-y-1.5">
                  @for (i of g['items']; track i['name']) {
                    <label class="flex items-center gap-1.5 text-sm" [class.opacity-50]="!i['can_grant'] && !has(i['name'])" [title]="i['name']">
                      <input type="checkbox" [checked]="has(i['name'])" [disabled]="readonly() || (!i['can_grant'] && !has(i['name']))" (change)="toggle(i['name'])" />
                      {{ i['label'] }}
                    </label>
                  }
                </div>
              </div>
            }
          </div>
          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="btn btn-secondary" (click)="formOpen.set(false)">بستن</button>
            @if (!readonly()) { <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="save()">ذخیره</button> }
          </div>
        </div>
      </div>
    }
  `,
})
export class RolesPageComponent {
  private api = inject(SecurityService);
  private toast = inject(ToastService);
  fa = faDigits;

  rows = signal<Row[]>([]);
  canSystem = signal(false);
  groups = signal<Row[]>([]);
  perms = signal<string[]>([]);
  formOpen = signal(false);
  saving = signal(false);
  editing = signal<number | null>(null);
  isSystem = signal(false);
  readonly = signal(false);
  form: Row = {};
  private copyFrom: number | null = null;

  constructor() {
    this.load();
    this.api.permissions().subscribe({ next: (r) => this.groups.set(r['data']) });
  }

  load(): void {
    this.api.roles().subscribe({ next: (r) => { this.rows.set(r['data']); this.canSystem.set(r['can_edit_system']); } });
  }

  open(role?: Row, copyOf?: Row): void {
    this.copyFrom = null;
    this.form = { label: '', description: '' };
    this.perms.set([]);
    this.editing.set(role?.['id'] ?? null);
    this.isSystem.set(!!role?.['is_system']);
    this.readonly.set(!!role && !role['editable']);
    if (role) {
      this.form = { label: role['label'], description: role['description'] ?? '' };
      this.api.role(role['id']).subscribe({ next: (r) => this.perms.set(r['permissions']) });
    } else if (copyOf) {
      this.form = { label: copyOf['label'] + ' (سفارشی)', description: '' };
      this.copyFrom = copyOf['id'];
      this.api.role(copyOf['id']).subscribe({ next: (r) => this.perms.set(r['permissions']) });
    }
    this.formOpen.set(true);
  }

  has(n: string): boolean { return this.perms().includes(n); }
  toggle(n: string): void { this.perms.update((p) => (p.includes(n) ? p.filter((x) => x !== n) : [...p, n])); }
  private grantable(g: Row): string[] { return g['items'].filter((i: Row) => i['can_grant']).map((i: Row) => i['name']); }
  allOn(g: Row): boolean { return this.grantable(g).every((n) => this.has(n)); }
  toggleGroup(g: Row): void {
    const names = this.grantable(g);
    this.perms.update((p) => (this.allOn(g) ? p.filter((x) => !names.includes(x)) : [...new Set([...p, ...names])]));
  }

  save(): void {
    if (!this.isSystem() && !this.form['label']?.trim()) return this.toast.error('نام نقش را بنویسید.');
    const body: Row = { ...this.form, permissions: this.perms() };
    if (this.copyFrom) body['copy_from'] = this.copyFrom;
    const req = this.editing() ? this.api.updateRole(this.editing()!, body) : this.api.createRole(body);
    this.saving.set(true);
    req.subscribe({
      next: () => { this.saving.set(false); this.formOpen.set(false); this.toast.success('ذخیره شد.'); this.load(); },
      error: (e) => { this.saving.set(false); this.toast.error(errMsg(e)); },
    });
  }

  remove(r: Row): void {
    if (!confirm('نقش «' + r['label'] + '» حذف شود؟')) return;
    this.api.deleteRole(r['id']).subscribe({ next: () => { this.toast.success('حذف شد.'); this.load(); }, error: (e) => this.toast.error(errMsg(e)) });
  }

  reset(r: Row): void {
    if (!confirm('مجوزهای نقش «' + r['label'] + '» در همهٔ مدرسه‌ها به پیش‌فرض ماژول‌ها برگردد؟')) return;
    this.api.resetRole(r['id']).subscribe({ next: () => { this.toast.success('بازنشانی شد.'); this.load(); }, error: (e) => this.toast.error(errMsg(e)) });
  }
}
