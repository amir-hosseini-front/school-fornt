import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { EVENT_LABELS, Row, errMsg, fmtDateTime } from './security.models';
import { SecurityService } from './security.service';

/** پرونده‌های محرمانه: مجوز موقت دسترسی + سابقهٔ مشاهده */
@Component({
  selector: 'app-confidential-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-5xl space-y-4">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">پرونده‌های محرمانه</h1>
          <p class="mt-1 text-sm text-slate-500">هر مشاهدهٔ پروندهٔ محرمانه ثبت می‌شود. اگر در «تنظیمات» حالت اجباری روشن باشد، فقط مدیر و دارندگان مجوز موقت (زیر) به آن دسترسی دارند.</p>
        </div>
        <button type="button" class="btn btn-primary" (click)="openForm()">صدور مجوز موقت</button>
      </div>

      <div class="card overflow-hidden">
        <h2 class="p-4 font-bold">مجوزها</h2>
        <table class="rtable w-full text-sm">
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            @for (g of grants(); track g['id']) {
              <tr>
                <td class="px-4 py-2.5 font-medium" data-label="کاربر">{{ g['user_name'] }}</td>
                <td class="px-4 py-2.5" data-label="نوع">{{ types()[g['resource_type']] || g['resource_type'] }}{{ g['resource_id'] ? ' #' + g['resource_id'] : ' (همه)' }}</td>
                <td class="px-4 py-2.5 text-xs" data-label="دلیل">{{ g['reason'] }}</td>
                <td class="px-4 py-2.5 text-xs" data-label="انقضا">{{ dt(g['expires_at']) }}</td>
                <td class="px-4 py-2.5" data-label="وضعیت">
                  @if (g['revoked_at']) { <span class="badge">لغو شده</span> } @else if (expired(g)) { <span class="badge">منقضی</span> } @else { <span class="badge badge-ok">فعال</span> }
                </td>
                <td class="px-4 py-2 text-end" data-label="">@if (!g['revoked_at'] && !expired(g)) { <button type="button" class="btn btn-danger px-2 py-1" (click)="revoke(g)">لغو</button> }</td>
              </tr>
            } @empty { <tr><td class="px-4 py-6 text-center text-slate-500">مجوزی صادر نشده است.</td></tr> }
          </tbody>
        </table>
      </div>

      <div class="card overflow-hidden">
        <h2 class="p-4 font-bold">سابقهٔ دسترسی</h2>
        <table class="rtable w-full text-sm">
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            @for (l of log(); track l['id']) {
              <tr>
                <td class="px-4 py-2.5" data-label="رویداد"><span [class]="l['event'] === 'confidential.denied' ? 'badge badge-danger' : 'badge'">{{ ev[l['event']] || l['event'] }}</span></td>
                <td class="px-4 py-2.5" data-label="کاربر">{{ l['user_name'] || '—' }}</td>
                <td class="px-4 py-2.5 text-xs" data-label="پرونده">{{ types()[l['subject_type']] || l['subject_type'] || '—' }}{{ l['subject_id'] ? ' #' + l['subject_id'] : '' }}</td>
                <td class="px-4 py-2.5 text-xs" data-label="زمان">{{ dt(l['created_at']) }}</td>
              </tr>
            } @empty { <tr><td class="px-4 py-6 text-center text-slate-500">سابقه‌ای نیست.</td></tr> }
          </tbody>
        </table>
        <div class="flex items-center justify-between p-3 text-sm">
          <button type="button" class="btn btn-secondary" [disabled]="page() <= 1" (click)="loadLog(page() - 1)">قبلی</button>
          <span class="text-slate-500">صفحهٔ {{ page() }} از {{ last() }}</span>
          <button type="button" class="btn btn-secondary" [disabled]="page() >= last()" (click)="loadLog(page() + 1)">بعدی</button>
        </div>
      </div>
    </div>

    @if (formOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card w-full max-w-lg p-5">
        <h2 class="mb-3 font-bold">صدور مجوز موقت</h2>
        <label class="label">شناسهٔ کاربر (از صفحهٔ «کاربران»)</label>
        <input class="input" type="number" [(ngModel)]="form['user_id']" name="gUser" />
        <div class="mt-3 grid gap-3 sm:grid-cols-2">
          <div><label class="label">نوع پرونده</label><select class="input" [(ngModel)]="form['resource_type']" name="gType">@for (t of typeKeys(); track t) { <option [value]="t">{{ types()[t] }}</option> }</select></div>
          <div><label class="label">شناسهٔ پرونده (خالی = همه)</label><input class="input" type="number" [(ngModel)]="form['resource_id']" name="gRes" /></div>
        </div>
        <div class="mt-3"><label class="label">مدت اعتبار (ساعت)</label><input class="input" type="number" min="1" max="720" [(ngModel)]="form['hours']" name="gHours" /></div>
        <div class="mt-3"><label class="label">دلیل</label><input class="input" [(ngModel)]="form['reason']" name="gReason" /></div>
        <div class="mt-4 flex justify-end gap-2"><button type="button" class="btn btn-secondary" (click)="formOpen.set(false)">انصراف</button><button type="button" class="btn btn-primary" (click)="save()">صدور</button></div>
      </div></div>
    }
  `,
})
export class ConfidentialPageComponent {
  private api = inject(SecurityService);
  private toast = inject(ToastService);
  dt = fmtDateTime;
  ev = EVENT_LABELS;
  grants = signal<Row[]>([]);
  types = signal<Record<string, string>>({});
  typeKeys = signal<string[]>([]);
  log = signal<Row[]>([]);
  page = signal(1);
  last = signal(1);
  formOpen = signal(false);
  form: Row = {};

  constructor() { this.load(); this.loadLog(1); }

  load(): void {
    this.api.confidentialGrants().subscribe({ next: (r) => { this.grants.set(r['data']); this.types.set(r['types']); this.typeKeys.set(Object.keys(r['types'])); }, error: (e) => this.toast.error(errMsg(e)) });
  }
  loadLog(p: number): void {
    this.api.confidentialLog(p).subscribe({ next: (r) => { this.log.set(r['data']); this.page.set(r['current_page']); this.last.set(r['last_page']); } });
  }
  expired(g: Row): boolean { return new Date(String(g['expires_at']).replace(' ', 'T') + 'Z').getTime() < Date.now(); }
  openForm(): void { this.form = { user_id: null, resource_type: this.typeKeys()[0] ?? 'student_medical', resource_id: null, hours: 24, reason: '' }; this.formOpen.set(true); }
  save(): void {
    if (!this.form['user_id'] || !this.form['reason']?.trim()) return this.toast.error('کاربر و دلیل را وارد کنید.');
    this.api.createConfidentialGrant(this.form).subscribe({ next: () => { this.formOpen.set(false); this.toast.success('مجوز صادر شد.'); this.load(); }, error: (e) => this.toast.error(errMsg(e)) });
  }
  revoke(g: Row): void { this.api.revokeConfidentialGrant(g['id']).subscribe({ next: () => { this.toast.success('لغو شد.'); this.load(); }, error: (e) => this.toast.error(errMsg(e)) }); }
}
