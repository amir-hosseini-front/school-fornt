import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { JalaliTimePipe } from '../../shared/jalali.pipe';
import { PanelConfig, ResourcePanelComponent } from '../../shared/resource-panel.component';
import { InventoryApi, Row, msg } from './inventory.api';

const TY: Record<string, string> = { in: 'ورود', out: 'خروج', adjust: 'شمارش/اصلاح' };

/** کالاهای مصرفی و موجودی انبار */
@Component({
  selector: 'app-stock-page',
  standalone: true,
  imports: [FormsModule, ResourcePanelComponent, JalaliTimePipe],
  template: `
    <div class="mx-auto max-w-6xl">
      <h1 class="mb-3 text-xl font-bold">انبار و موجودی</h1>
      <div class="mb-3 flex gap-1 border-b border-slate-200 dark:border-slate-700">
        @for (t of tabs; track t.key) { <button type="button" class="px-4 py-2 text-sm" [class]="tab() === t.key ? 'border-b-2 border-sky-600 font-bold text-sky-700' : 'text-slate-500'" (click)="tab.set(t.key); loadMoves()">{{ t.label }}</button> }
      </div>
      @if (tab() === 'items') { <app-resource-panel [cfg]="cfg" [reloadKey]="key()" [readonly]="!manage()" /> }
      @if (tab() === 'moves') {
        <div class="card overflow-hidden"><table class="rtable w-full text-sm"><tbody class="divide-y divide-slate-100 dark:divide-slate-800">
          @for (m of moves(); track m['id']) { <tr><td class="px-4 py-2.5 font-medium" data-label="کالا">{{ m['item']?.name }}</td><td class="px-4 py-2.5" data-label="نوع"><span class="badge" [class.badge-ok]="m['type'] === 'in'" [class.badge-danger]="m['type'] === 'out'">{{ ty[m['type']] }}</span></td><td class="px-4 py-2.5" data-label="مقدار">{{ m['qty'] }} {{ m['item']?.unit }}</td><td class="px-4 py-2.5" data-label="موجودی بعد">{{ m['balance_after'] }}</td><td class="px-4 py-2.5 text-xs text-slate-500" data-label="علت">{{ m['reason'] }} — {{ m['user']?.name }}</td><td class="px-4 py-2.5 text-xs" data-label="زمان">{{ m['created_at'] | jalaliTime }}</td></tr> }
          @empty { <tr><td class="px-4 py-10 text-center text-slate-500">گردشی ثبت نشده است.</td></tr> }
        </tbody></table></div>
      }
    </div>

    @if (moving(); as it) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card w-full max-w-md p-5">
        <h2 class="mb-1 font-bold">گردش «{{ it['name'] }}»</h2><p class="mb-3 text-xs text-slate-500">موجودی فعلی: {{ it['quantity'] }} {{ it['unit'] }}</p>
        <label class="label">نوع</label><select class="input" [(ngModel)]="mv['type']" name="mvT"><option value="in">ورود به انبار</option><option value="out">خروج (مصرف)</option><option value="adjust">اصلاح بر اساس شمارش</option></select>
        <label class="label mt-3">{{ mv['type'] === 'adjust' ? 'موجودی شمارش‌شده' : 'مقدار' }}</label><input class="input" type="number" step="any" [(ngModel)]="mv['qty']" name="mvQ" />
        @if (mv['type'] === 'in') { <label class="label mt-3">بهای واحد (ریال، اختیاری)</label><input class="input" type="number" [(ngModel)]="mv['unit_cost']" name="mvC" /> }
        <label class="label mt-3">علت</label><input class="input" [(ngModel)]="mv['reason']" name="mvR" />
        @if (error()) { <p class="mt-2 text-sm text-red-600">{{ error() }}</p> }
        <div class="mt-4 flex justify-end gap-2"><button type="button" class="btn btn-secondary" (click)="moving.set(null)">انصراف</button><button type="button" class="btn btn-primary" (click)="saveMove()">ثبت</button></div>
      </div></div>
    }
  `,
})
export class StockPageComponent {
  private api = inject(InventoryApi);
  private toast = inject(ToastService);
  private auth = inject(AuthService);
  ty = TY;
  manage = () => this.auth.can('inventory.manage');
  tabs = [{ key: 'items', label: 'کالاها' }, { key: 'moves', label: 'گردش انبار' }];
  tab = signal('items');
  key = signal(0);
  moves = signal<Row[]>([]);
  moving = signal<Row | null>(null);
  mv: Row = {};
  error = signal('');

  cfg: PanelConfig = {
    endpoint: 'inventory/stock/items', singular: 'کالا', searchable: true,
    filters: [{ key: 'low', label: 'موجودی', options: [{ value: '1', label: 'فقط کم‌موجودی' }] }],
    columns: [{ key: 'name', label: 'کالا' }, { key: 'sku', label: 'کد' }, { key: 'quantity', label: 'موجودی' }, { key: 'unit', label: 'واحد' }, { key: 'min_stock', label: 'حداقل' }, { key: 'unit_cost', label: 'بهای واحد', type: 'money' }, { key: 'low', label: 'کم‌موجودی', type: 'bool' }],
    fields: [
      { key: 'name', label: 'نام کالا', type: 'text', required: true }, { key: 'sku', label: 'کد کالا', type: 'text' }, { key: 'unit', label: 'واحد', type: 'text', required: true, default: 'عدد' },
      { key: 'min_stock', label: 'حداقل موجودی', type: 'number' }, { key: 'unit_cost', label: 'بهای واحد (ریال)', type: 'number' },
      { key: 'location_id', label: 'مکان', type: 'select', optionsFrom: { endpoint: 'inventory/locations', labelKey: 'name' } }, { key: 'is_active', label: 'فعال', type: 'checkbox', default: true },
    ],
    defaults: { unit: 'عدد', is_active: true },
    actions: [{ label: 'ورود/خروج', show: () => this.manage(), run: (r) => { this.moving.set(r); this.mv = { item_id: r['id'], type: 'in', qty: null, unit_cost: null, reason: '' }; this.error.set(''); } }],
  };

  loadMoves(): void { if (this.tab() === 'moves') this.api.get('stock/movements', { per_page: 100 }).subscribe({ next: (r) => this.moves.set(r.data) }); }
  saveMove(): void { this.api.post('stock/movements', this.mv).subscribe({ next: () => { this.moving.set(null); this.toast.success('گردش ثبت شد.'); this.key.set(this.key() + 1); }, error: (e) => this.error.set(msg(e)) }); }
}
