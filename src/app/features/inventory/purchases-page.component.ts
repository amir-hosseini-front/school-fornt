import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { faMoney } from '../../shared/jalali';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { InventoryApi, Row, msg } from './inventory.api';

const ST: Record<string, string> = { pending: 'در انتظار تأیید', approved: 'تأییدشده', rejected: 'ردشده', ordered: 'سفارش‌داده', received: 'دریافت‌شده' };

/** درخواست خرید و پیگیری تا دریافت */
@Component({
  selector: 'app-purchases-page',
  standalone: true,
  imports: [FormsModule, JalaliPipe],
  template: `
    <div class="mx-auto max-w-5xl">
      <div class="mb-3 flex flex-wrap items-end justify-between gap-3"><h1 class="text-xl font-bold">درخواست خرید</h1>
        <div class="flex gap-2"><select class="input w-auto" [(ngModel)]="fStatus" name="pfs" (change)="load()"><option value="">همه</option>@for (k of keys; track k) { <option [value]="k">{{ st[k] }}</option> }</select><button type="button" class="btn btn-primary" (click)="open()">ثبت درخواست</button></div></div>
      @for (p of rows(); track p['id']) {
        <div class="card mb-3 p-4">
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="font-bold">{{ p['title'] }}</h2><span class="badge" [class.badge-ok]="p['status'] === 'received'" [class.badge-danger]="p['status'] === 'rejected'" [class.badge-warn]="p['status'] === 'pending'">{{ st[p['status']] }}</span>
            <span class="text-xs text-slate-500">{{ p['requester']?.name }} · {{ p['created_at'] | jalali }}</span><span class="ms-auto text-sm font-medium">{{ money(p['total_estimate']) }}</span>
          </div>
          <ul class="mt-2 list-disc ps-5 text-sm">@for (i of p['items']; track i['id']) { <li>{{ i['description'] }} — {{ i['qty'] }} × {{ money(i['unit_cost']) }}</li> }</ul>
          @if (p['decision_note']) { <p class="mt-1 text-xs text-slate-500">توضیح مدیر: {{ p['decision_note'] }}</p> }
          <div class="mt-2 flex flex-wrap gap-2">
            @if (manage() && p['status'] === 'pending') { <button type="button" class="btn btn-primary px-3 py-1" (click)="decide(p, 'approved')">تأیید</button><button type="button" class="btn btn-danger px-3 py-1" (click)="decide(p, 'rejected')">رد</button> }
            @if (manage() && p['status'] === 'approved') { <button type="button" class="btn btn-secondary px-3 py-1" (click)="order(p)">ثبت سفارش به تأمین‌کننده</button> }
            @if (manage() && p['status'] === 'ordered') { <button type="button" class="btn btn-secondary px-3 py-1" (click)="receive(p)">دریافت کالا (ورود به انبار)</button> }
            @if (p['status'] === 'pending' && !manage()) { <button type="button" class="btn btn-ghost px-3 py-1 text-red-600" (click)="cancel(p)">لغو درخواست</button> }
          </div>
        </div>
      } @empty { <div class="card p-10 text-center text-slate-500">درخواستی ثبت نشده است.</div> }
    </div>

    @if (formOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card max-h-[90vh] w-full max-w-2xl overflow-auto p-5">
        <h2 class="mb-3 font-bold">ثبت درخواست خرید</h2>
        <label class="label">عنوان</label><input class="input" [(ngModel)]="form['title']" name="pTitle" />
        <label class="label mt-3">دلیل / توضیح</label><input class="input" [(ngModel)]="form['reason']" name="pReason" />
        <h3 class="mb-1 mt-4 text-sm font-bold">اقلام</h3>
        @for (i of items(); track $index; let idx = $index) {
          <div class="mb-2 grid grid-cols-[1fr_5rem_8rem_auto] gap-2">
            <input class="input" placeholder="شرح کالا" [(ngModel)]="i['description']" [name]="'pd' + idx" />
            <input class="input" type="number" min="0" placeholder="تعداد" [(ngModel)]="i['qty']" [name]="'pq' + idx" />
            <input class="input" type="number" min="0" placeholder="بهای واحد" [(ngModel)]="i['unit_cost']" [name]="'pc' + idx" />
            <button type="button" class="text-xs text-red-600" (click)="removeItem(idx)">حذف</button>
          </div>
        }
        <button type="button" class="btn btn-ghost px-2 py-1" (click)="addItem()">+ افزودن قلم</button>
        @if (error()) { <p class="mt-2 text-sm text-red-600">{{ error() }}</p> }
        <div class="mt-4 flex justify-end gap-2"><button type="button" class="btn btn-secondary" (click)="formOpen.set(false)">انصراف</button><button type="button" class="btn btn-primary" (click)="save()">ثبت</button></div>
      </div></div>
    }
  `,
})
export class PurchasesPageComponent {
  private api = inject(InventoryApi);
  private toast = inject(ToastService);
  private auth = inject(AuthService);
  st = ST; keys = Object.keys(ST);
  money = (v: any) => faMoney(v);
  manage = () => this.auth.can('inventory.manage');
  rows = signal<Row[]>([]);
  fStatus = '';
  formOpen = signal(false);
  form: Row = {};
  items = signal<Row[]>([]);
  error = signal('');

  constructor() { this.load(); }
  load(): void { this.api.get('purchases', { status: this.fStatus, per_page: 100 }).subscribe({ next: (r) => this.rows.set(r.data) }); }
  open(): void { this.form = { title: '', reason: '' }; this.items.set([{ description: '', qty: 1, unit_cost: 0 }]); this.error.set(''); this.formOpen.set(true); }
  addItem(): void { this.items.update((l) => [...l, { description: '', qty: 1, unit_cost: 0 }]); }
  removeItem(i: number): void { this.items.update((l) => l.filter((_, k) => k !== i)); }
  save(): void {
    const items = this.items().filter((i) => i['description']?.trim());
    this.api.post('purchases', { ...this.form, items }).subscribe({ next: () => { this.formOpen.set(false); this.toast.success('درخواست ثبت شد.'); this.load(); }, error: (e) => this.error.set(msg(e)) });
  }
  decide(p: Row, decision: 'approved' | 'rejected'): void {
    const note = decision === 'rejected' ? prompt('دلیل رد (اختیاری):') ?? '' : '';
    this.api.post(`purchases/${p['id']}/decision`, { decision, note }).subscribe({ next: () => this.load(), error: (e) => this.toast.error(msg(e)) });
  }
  order(p: Row): void { const supplier = prompt('نام تأمین‌کننده:') ?? ''; this.api.post(`purchases/${p['id']}/order`, { supplier }).subscribe({ next: () => this.load(), error: (e) => this.toast.error(msg(e)) }); }
  receive(p: Row): void { if (confirm('کالاهای متصل به انبار با دریافت، به موجودی افزوده می‌شود. ادامه؟')) this.api.post(`purchases/${p['id']}/receive`).subscribe({ next: () => { this.toast.success('دریافت ثبت شد.'); this.load(); }, error: (e) => this.toast.error(msg(e)) }); }
  cancel(p: Row): void { if (confirm('لغو شود؟')) this.api.del(`purchases/${p['id']}`).subscribe({ next: () => this.load(), error: (e) => this.toast.error(msg(e)) }); }
}
