import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { faMoney } from '../../shared/jalali';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { PanelConfig, ResourcePanelComponent } from '../../shared/resource-panel.component';
import { PickedStudent, StudentPickerComponent } from '../../shared/student-picker.component';
import { Row, ServicesApi, msg } from './services.api';

const STATUS: Record<string, string> = { ordered: 'سفارش‌داده', delivered: 'تحویل‌شده', cancelled: 'لغو' };

/** منو و سفارش غذا */
@Component({
  selector: 'app-food-page',
  standalone: true,
  imports: [FormsModule, ResourcePanelComponent, StudentPickerComponent, JalaliPipe],
  template: `
    <div class="mx-auto max-w-6xl">
      <h1 class="mb-3 text-xl font-bold">منو و سفارش غذا</h1>
      <div class="mb-3 flex gap-1 border-b border-slate-200 dark:border-slate-700">
        @for (t of tabs; track t.key) { <button type="button" class="px-4 py-2 text-sm" [class]="tab() === t.key ? 'border-b-2 border-sky-600 font-bold text-sky-700' : 'text-slate-500'" (click)="tab.set(t.key)">{{ t.label }}</button> }
      </div>

      @if (tab() === 'menus') { <app-resource-panel [cfg]="menusCfg" [readonly]="!manage()" /> }

      @if (tab() === 'orders') {
        <div class="card overflow-hidden">
          <div class="flex flex-wrap items-end gap-3 border-b border-slate-100 p-3 dark:border-slate-800">
            <div><label class="label">منو</label><select class="input" [(ngModel)]="fMenu" name="fMenu" (change)="load()"><option value="">همه</option>@for (m of menus(); track m['id']) { <option [value]="m['id']">{{ m['menu_date'] | jalali }} — {{ m['title'] }}</option> }</select></div>
            <div><label class="label">وضعیت</label><select class="input" [(ngModel)]="fStatus" name="fSt" (change)="load()"><option value="">همه</option>@for (k of statusKeys; track k) { <option [value]="k">{{ st[k] }}</option> }</select></div>
            <span class="flex-1"></span>
            @if (manage()) { <button type="button" class="btn btn-primary" (click)="openCreate()">ثبت سفارش</button> }
          </div>
          <table class="rtable w-full text-sm"><tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            @for (o of orders(); track o['id']) {
              <tr>
                <td class="px-4 py-2.5 font-medium" data-label="دانش‌آموز">{{ o['student']?.first_name }} {{ o['student']?.last_name }}</td>
                <td class="px-4 py-2.5" data-label="غذا">{{ o['menu']?.title }} <span class="text-xs text-slate-500">{{ o['menu']?.menu_date | jalali }}</span></td>
                <td class="px-4 py-2.5 text-xs" data-label="مبلغ">{{ money(o['amount']) }}</td>
                <td class="px-4 py-2.5" data-label="وضعیت"><span class="badge" [class.badge-ok]="o['status'] === 'delivered'" [class.badge-danger]="o['status'] === 'cancelled'">{{ st[o['status']] }}</span> @if (o['is_paid']) { <span class="badge badge-ok">پرداخت‌شده</span> }</td>
                <td class="px-4 py-2 text-end" data-label="">
                  @if (manage() && o['status'] === 'ordered') {
                    <button type="button" class="btn btn-ghost px-2 py-1" (click)="set(o, { status: 'delivered' })">تحویل</button>
                    <button type="button" class="btn btn-ghost px-2 py-1 text-red-600" (click)="set(o, { status: 'cancelled' })">لغو</button>
                  }
                  @if (manage() && !o['is_paid'] && o['status'] !== 'cancelled') { <button type="button" class="btn btn-ghost px-2 py-1" (click)="set(o, { is_paid: true })">پرداخت شد</button> }
                </td>
              </tr>
            } @empty { <tr><td class="px-4 py-10 text-center text-slate-500">سفارشی نیست.</td></tr> }
          </tbody></table>
        </div>
      }
    </div>

    @if (createOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card w-full max-w-md p-5">
        <h2 class="mb-3 font-bold">ثبت سفارش غذا</h2>
        <label class="label">دانش‌آموز</label><app-student-picker (selected)="onStudent($event)" />
        <label class="label mt-3">منو</label>
        <select class="input" [(ngModel)]="form['menu_id']" name="oMenu"><option [ngValue]="null">انتخاب…</option>@for (m of menus(); track m['id']) { <option [ngValue]="m['id']">{{ m['menu_date'] | jalali }} — {{ m['title'] }}</option> }</select>
        <label class="label mt-3">تعداد</label><input class="input" type="number" min="1" max="5" [(ngModel)]="form['qty']" name="oQty" />
        @if (error()) { <p class="mt-2 rounded-lg bg-red-50 p-2 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{{ error() }}</p> }
        <div class="mt-4 flex justify-end gap-2"><button type="button" class="btn btn-secondary" (click)="createOpen.set(false)">انصراف</button><button type="button" class="btn btn-primary" [disabled]="!form['student_id'] || !form['menu_id']" (click)="create()">ثبت</button></div>
      </div></div>
    }
  `,
})
export class FoodPageComponent {
  private api = inject(ServicesApi);
  private toast = inject(ToastService);
  private auth = inject(AuthService);
  st = STATUS;
  statusKeys = Object.keys(STATUS);
  money = (v: any) => faMoney(v);
  manage = () => this.auth.can('services.manage');

  tabs = [{ key: 'menus', label: 'منو' }, { key: 'orders', label: 'سفارش‌ها' }];
  tab = signal('menus');
  menus = signal<Row[]>([]);
  orders = signal<Row[]>([]);
  fMenu = '';
  fStatus = '';
  createOpen = signal(false);
  form: Row = {};
  error = signal('');

  menusCfg: PanelConfig = {
    endpoint: 'services/food/menus', singular: 'منو', searchable: true,
    columns: [{ key: 'menu_date', label: 'تاریخ', type: 'date' }, { key: 'title', label: 'غذا' }, { key: 'allergens', label: 'مواد حساسیت‌زا' }, { key: 'price', label: 'قیمت', type: 'money' }, { key: 'ordered', label: 'سفارش' }, { key: 'capacity', label: 'ظرفیت' }, { key: 'is_active', label: 'فعال', type: 'bool' }],
    fields: [
      { key: 'menu_date', label: 'تاریخ', type: 'date', required: true }, { key: 'title', label: 'نام غذا', type: 'text', required: true },
      { key: 'items', label: 'مواد/همراه‌ها', type: 'textarea', full: true }, { key: 'allergens', label: 'مواد حساسیت‌زا (با ویرگول)', type: 'text', hint: 'مثلاً: گلوتن، شیر، آجیل — برای هشدار خودکار حساسیت', full: true },
      { key: 'price', label: 'قیمت (ریال)', type: 'number' }, { key: 'capacity', label: 'ظرفیت', type: 'number' },
      { key: 'order_deadline', label: 'مهلت سفارش (تاریخ)', type: 'date' }, { key: 'is_active', label: 'فعال', type: 'checkbox', default: true },
    ],
    defaults: { is_active: true },
    payload: (v) => ({ ...v, order_deadline: v['order_deadline'] ? v['order_deadline'] + ' 08:00:00' : null }),
  };

  constructor() {
    this.api.get('food/menus', { all: 1 }).subscribe({ next: (r) => this.menus.set(r.data) });
    this.load();
  }

  load(): void { this.api.get('food/orders', { menu_id: this.fMenu, status: this.fStatus, per_page: 100 }).subscribe({ next: (r) => this.orders.set(r.data) }); }
  openCreate(): void { this.form = { student_id: null, menu_id: null, qty: 1 }; this.error.set(''); this.createOpen.set(true); }
  onStudent(s: PickedStudent | null): void { this.form['student_id'] = s?.id ?? null; }
  create(): void {
    this.api.post('food/orders', this.form).subscribe({ next: () => { this.createOpen.set(false); this.toast.success('سفارش ثبت شد.'); this.load(); }, error: (e) => this.error.set(msg(e)) });
  }
  set(o: Row, patch: Row): void { this.api.put(`food/orders/${o['id']}`, patch).subscribe({ next: () => this.load(), error: (e) => this.toast.error(msg(e)) }); }
}
