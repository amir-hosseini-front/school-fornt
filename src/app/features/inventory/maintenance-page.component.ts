import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { faMoney } from '../../shared/jalali';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { InventoryApi, Row, msg } from './inventory.api';

const ST: Record<string, string> = { open: 'باز', in_progress: 'در حال انجام', done: 'انجام‌شده', cancelled: 'لغو' };
const PR: Record<string, string> = { low: 'کم', normal: 'عادی', high: 'زیاد', urgent: 'اضطراری' };

/** درخواست تعمیر */
@Component({
  selector: 'app-maintenance-page',
  standalone: true,
  imports: [FormsModule, JalaliPipe],
  template: `
    <div class="mx-auto max-w-5xl">
      <div class="mb-3 flex flex-wrap items-end justify-between gap-3"><h1 class="text-xl font-bold">درخواست تعمیر</h1>
        <div class="flex gap-2"><select class="input w-auto" [(ngModel)]="fStatus" name="mfs" (change)="load()"><option value="">همه وضعیت‌ها</option>@for (k of keys; track k) { <option [value]="k">{{ st[k] }}</option> }</select><button type="button" class="btn btn-primary" (click)="open()">ثبت درخواست</button></div></div>
      <div class="card overflow-hidden"><table class="rtable w-full text-sm"><tbody class="divide-y divide-slate-100 dark:divide-slate-800">
        @for (m of rows(); track m['id']) {
          <tr>
            <td class="px-4 py-2.5" data-label="درخواست"><div class="font-medium">{{ m['title'] }}</div><div class="text-xs text-slate-500">{{ m['asset']?.name || 'بدون مال مشخص' }} · {{ m['requester']?.name }} · {{ m['created_at'] | jalali }}</div></td>
            <td class="px-4 py-2.5" data-label="اولویت"><span class="badge" [class.badge-danger]="m['priority'] === 'urgent'" [class.badge-warn]="m['priority'] === 'high'">{{ pr[m['priority']] }}</span></td>
            <td class="px-4 py-2.5" data-label="وضعیت"><span class="badge" [class.badge-ok]="m['status'] === 'done'">{{ st[m['status']] }}</span></td>
            <td class="px-4 py-2.5 text-xs" data-label="هزینه">{{ m['cost'] ? money(m['cost']) : '—' }}</td>
            <td class="px-4 py-2 text-end" data-label="">
              @if (manage()) { <button type="button" class="btn btn-ghost px-2 py-1" (click)="openManage(m)">پیگیری</button> }
              @else if (m['status'] === 'open') { <button type="button" class="btn btn-ghost px-2 py-1 text-red-600" (click)="cancel(m)">لغو</button> }
            </td>
          </tr>
        } @empty { <tr><td class="px-4 py-10 text-center text-slate-500">درخواستی نیست.</td></tr> }
      </tbody></table></div>
    </div>

    @if (formOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card w-full max-w-md p-5">
        <h2 class="mb-3 font-bold">ثبت درخواست تعمیر</h2>
        <label class="label">عنوان</label><input class="input" [(ngModel)]="form['title']" name="mTitle" />
        <label class="label mt-3">مال مربوط (اختیاری)</label><select class="input" [(ngModel)]="form['asset_id']" name="mAsset"><option [ngValue]="null">—</option>@for (a of assets(); track a['id']) { <option [ngValue]="a['id']">{{ a['name'] }} ({{ a['code'] }})</option> }</select>
        <label class="label mt-3">اولویت</label><select class="input" [(ngModel)]="form['priority']" name="mPr">@for (k of prKeys; track k) { <option [value]="k">{{ pr[k] }}</option> }</select>
        <label class="label mt-3">شرح مشکل</label><textarea class="input min-h-24" [(ngModel)]="form['description']" name="mDesc"></textarea>
        @if (error()) { <p class="mt-2 text-sm text-red-600">{{ error() }}</p> }
        <div class="mt-4 flex justify-end gap-2"><button type="button" class="btn btn-secondary" (click)="formOpen.set(false)">انصراف</button><button type="button" class="btn btn-primary" [disabled]="!form['title']" (click)="save()">ثبت</button></div>
      </div></div>
    }
    @if (editing(); as e) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card w-full max-w-md p-5">
        <h2 class="mb-3 font-bold">پیگیری «{{ e['title'] }}»</h2>
        <label class="label">وضعیت</label><select class="input" [(ngModel)]="mf['status']" name="mfSt">@for (k of keys; track k) { <option [value]="k">{{ st[k] }}</option> }</select>
        <label class="label mt-3">هزینه (ریال)</label><input class="input" type="number" [(ngModel)]="mf['cost']" name="mfCost" />
        <label class="label mt-3">توضیح نتیجه</label><input class="input" [(ngModel)]="mf['resolution_note']" name="mfNote" />
        <div class="mt-4 flex justify-end gap-2"><button type="button" class="btn btn-secondary" (click)="editing.set(null)">انصراف</button><button type="button" class="btn btn-primary" (click)="saveManage()">ذخیره</button></div>
      </div></div>
    }
  `,
})
export class MaintenancePageComponent {
  private api = inject(InventoryApi);
  private toast = inject(ToastService);
  private auth = inject(AuthService);
  st = ST; pr = PR; keys = Object.keys(ST); prKeys = Object.keys(PR);
  money = (v: any) => faMoney(v);
  manage = () => this.auth.can('inventory.manage');
  rows = signal<Row[]>([]);
  assets = signal<Row[]>([]);
  fStatus = '';
  formOpen = signal(false);
  form: Row = {};
  error = signal('');
  editing = signal<Row | null>(null);
  mf: Row = {};

  constructor() {
    this.load();
    if (this.auth.can('inventory.view') || this.manage()) this.api.get('assets', { all: 1 }).subscribe({ next: (r) => this.assets.set(r.data) });
  }
  load(): void { this.api.get('maintenance', { status: this.fStatus, per_page: 100 }).subscribe({ next: (r) => this.rows.set(r.data) }); }
  open(): void { this.form = { title: '', asset_id: null, priority: 'normal', description: '' }; this.error.set(''); this.formOpen.set(true); }
  save(): void { this.api.post('maintenance', this.form).subscribe({ next: () => { this.formOpen.set(false); this.toast.success('درخواست ثبت شد.'); this.load(); }, error: (e) => this.error.set(msg(e)) }); }
  cancel(m: Row): void { if (confirm('درخواست لغو شود؟')) this.api.post(`maintenance/${m['id']}/cancel`).subscribe({ next: () => this.load(), error: (e) => this.toast.error(msg(e)) }); }
  openManage(m: Row): void { this.editing.set(m); this.mf = { status: m['status'], cost: m['cost'], resolution_note: m['resolution_note'] ?? '' }; }
  saveManage(): void { this.api.put(`maintenance/${this.editing()!['id']}`, this.mf).subscribe({ next: () => { this.editing.set(null); this.toast.success('ذخیره شد.'); this.load(); }, error: (e) => this.toast.error(msg(e)) }); }
}
