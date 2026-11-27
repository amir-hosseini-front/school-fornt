import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { faMoney } from '../../shared/jalali';
import { PanelConfig, ResourcePanelComponent } from '../../shared/resource-panel.component';
import { PickedStudent, StudentPickerComponent } from '../../shared/student-picker.component';
import { Row, ServicesApi, msg } from './services.api';

/** بوفه: کالاها و موجودی، سفارش‌ها */
@Component({
  selector: 'app-buffet-page',
  standalone: true,
  imports: [FormsModule, ResourcePanelComponent, StudentPickerComponent],
  template: `
    <div class="mx-auto max-w-6xl">
      <h1 class="mb-3 text-xl font-bold">بوفه</h1>
      <div class="mb-3 flex gap-1 border-b border-slate-200 dark:border-slate-700">
        @for (t of tabs; track t.key) { <button type="button" class="px-4 py-2 text-sm" [class]="tab() === t.key ? 'border-b-2 border-sky-600 font-bold text-sky-700' : 'text-slate-500'" (click)="tab.set(t.key)">{{ t.label }}</button> }
      </div>
      @if (tab() === 'items') { <app-resource-panel [cfg]="itemsCfg" [readonly]="!manage()" [reloadKey]="key()" /> }
      @if (tab() === 'orders') {
        <div class="card overflow-hidden">
          <div class="flex justify-end border-b border-slate-100 p-3 dark:border-slate-800">@if (manage()) { <button type="button" class="btn btn-primary" (click)="open()">ثبت سفارش</button> }</div>
          <table class="rtable w-full text-sm"><tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            @for (o of orders(); track o['id']) {
              <tr>
                <td class="px-4 py-2.5 font-medium" data-label="دانش‌آموز">{{ o['student']?.first_name }} {{ o['student']?.last_name }}</td>
                <td class="px-4 py-2.5" data-label="کالا">{{ o['item']?.name }} × {{ o['qty'] }}</td>
                <td class="px-4 py-2.5 text-xs" data-label="مبلغ">{{ money(o['amount']) }}</td>
                <td class="px-4 py-2.5" data-label="وضعیت"><span class="badge" [class.badge-ok]="o['status'] === 'delivered'" [class.badge-danger]="o['status'] === 'cancelled'">{{ o['status'] === 'ordered' ? 'سفارش‌داده' : o['status'] === 'delivered' ? 'تحویل‌شده' : 'لغو' }}</span></td>
                <td class="px-4 py-2 text-end" data-label="">@if (manage() && o['status'] === 'ordered') { <button type="button" class="btn btn-ghost px-2 py-1" (click)="set(o, 'delivered')">تحویل</button><button type="button" class="btn btn-ghost px-2 py-1 text-red-600" (click)="set(o, 'cancelled')">لغو (برگشت موجودی)</button> }</td>
              </tr>
            } @empty { <tr><td class="px-4 py-10 text-center text-slate-500">سفارشی نیست.</td></tr> }
          </tbody></table>
        </div>
      }
    </div>

    @if (formOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card w-full max-w-md p-5">
        <h2 class="mb-3 font-bold">ثبت سفارش بوفه</h2>
        <label class="label">دانش‌آموز</label><app-student-picker (selected)="onStudent($event)" />
        <label class="label mt-3">کالا</label><select class="input" [(ngModel)]="form['item_id']" name="bfItem"><option [ngValue]="null">انتخاب…</option>@for (i of items(); track i['id']) { <option [ngValue]="i['id']">{{ i['name'] }} — موجودی {{ i['stock'] }}</option> }</select>
        <label class="label mt-3">تعداد</label><input class="input" type="number" min="1" max="20" [(ngModel)]="form['qty']" name="bfQty" />
        @if (error()) { <p class="mt-2 rounded-lg bg-red-50 p-2 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{{ error() }}</p> }
        <div class="mt-4 flex justify-end gap-2"><button type="button" class="btn btn-secondary" (click)="formOpen.set(false)">انصراف</button><button type="button" class="btn btn-primary" [disabled]="!form['student_id'] || !form['item_id']" (click)="save()">ثبت</button></div>
      </div></div>
    }
  `,
})
export class BuffetPageComponent {
  private api = inject(ServicesApi);
  private toast = inject(ToastService);
  private auth = inject(AuthService);
  money = (v: any) => faMoney(v);
  manage = () => this.auth.can('services.manage');
  tabs = [{ key: 'items', label: 'کالاها و موجودی' }, { key: 'orders', label: 'سفارش‌ها' }];
  tab = signal('items');
  key = signal(0);
  items = signal<Row[]>([]);
  orders = signal<Row[]>([]);
  formOpen = signal(false);
  form: Row = {};
  error = signal('');

  itemsCfg: PanelConfig = {
    endpoint: 'services/buffet/items', singular: 'کالا', searchable: true,
    columns: [{ key: 'name', label: 'کالا' }, { key: 'price', label: 'قیمت', type: 'money' }, { key: 'stock', label: 'موجودی' }, { key: 'allergens', label: 'مواد حساسیت‌زا' }, { key: 'is_active', label: 'فعال', type: 'bool' }],
    fields: [
      { key: 'name', label: 'نام کالا', type: 'text', required: true }, { key: 'price', label: 'قیمت (ریال)', type: 'number', required: true }, { key: 'stock', label: 'موجودی', type: 'number', required: true, default: 0 },
      { key: 'allergens', label: 'مواد حساسیت‌زا (با ویرگول)', type: 'text', full: true }, { key: 'is_active', label: 'فعال', type: 'checkbox', default: true },
    ],
    defaults: { is_active: true, stock: 0 },
  };

  constructor() { this.refresh(); }

  refresh(): void {
    this.api.get('buffet/items', { all: 1 }).subscribe({ next: (r) => this.items.set(r.data) });
    this.api.get('buffet/orders', { per_page: 100 }).subscribe({ next: (r) => this.orders.set(r.data) });
  }
  open(): void { this.form = { student_id: null, item_id: null, qty: 1 }; this.error.set(''); this.formOpen.set(true); }
  onStudent(s: PickedStudent | null): void { this.form['student_id'] = s?.id ?? null; }
  save(): void { this.api.post('buffet/orders', this.form).subscribe({ next: () => { this.formOpen.set(false); this.toast.success('ثبت شد.'); this.refresh(); this.key.set(this.key() + 1); }, error: (e) => this.error.set(msg(e)) }); }
  set(o: Row, status: string): void { this.api.put(`buffet/orders/${o['id']}`, { status }).subscribe({ next: () => { this.refresh(); this.key.set(this.key() + 1); }, error: (e) => this.toast.error(msg(e)) }); }
}
