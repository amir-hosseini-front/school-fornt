import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { faMoney } from '../../shared/jalali';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { PanelConfig, ResourcePanelComponent } from '../../shared/resource-panel.component';
import { InventoryApi, Row, msg } from './inventory.api';

const ST: Record<string, string> = { available: 'آزاد', assigned: 'تحویل‌شده', repair: 'در تعمیر', retired: 'کنارگذاشته', lost: 'مفقود' };

/** اموال و تجهیزات */
@Component({
  selector: 'app-assets-page',
  standalone: true,
  imports: [FormsModule, ResourcePanelComponent, JalaliPipe],
  template: `
    <div class="mx-auto max-w-6xl">
      <h1 class="mb-3 text-xl font-bold">اموال و تجهیزات</h1>
      <app-resource-panel [cfg]="cfg" [reloadKey]="key()" [readonly]="!manage()" />
    </div>

    @if (handover(); as h) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card w-full max-w-md p-5">
        <h2 class="mb-3 font-bold">تحویل «{{ h['name'] }}»</h2>
        <label class="label">تحویل‌گیرنده</label>
        <select class="input" [(ngModel)]="staffId" name="hoStaff"><option [ngValue]="null">انتخاب…</option>@for (s of staff(); track s['id']) { <option [ngValue]="s['id']">{{ s['name'] }}</option> }</select>
        <label class="label mt-3">وضعیت هنگام تحویل</label><input class="input" [(ngModel)]="note" name="hoNote" />
        @if (error()) { <p class="mt-2 text-sm text-red-600">{{ error() }}</p> }
        <div class="mt-4 flex justify-end gap-2"><button type="button" class="btn btn-secondary" (click)="handover.set(null)">انصراف</button><button type="button" class="btn btn-primary" [disabled]="!staffId" (click)="doHandover()">تحویل</button></div>
      </div></div>
    }

    @if (hist(); as x) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card max-h-[90vh] w-full max-w-2xl overflow-auto p-5">
        <h2 class="mb-1 font-bold">{{ x['asset']['name'] }} <span class="text-xs font-normal text-slate-500">{{ x['asset']['code'] }}</span></h2>
        <p class="mb-3 text-xs text-slate-500">ارزش دفتری: {{ money(x['asset']['depreciation']['book_value']) }} · استهلاک سالانه: {{ money(x['asset']['depreciation']['annual']) }} · سن: {{ x['asset']['depreciation']['age_years'] }} سال</p>
        <h3 class="mb-1 text-sm font-bold">سابقهٔ تحویل</h3>
        @for (h of x['handovers']; track h['id']) { <div class="py-1 text-sm">{{ h['staff']?.first_name }} {{ h['staff']?.last_name }} — {{ h['handed_at'] | jalali }} @if (h['returned_at']) { تا {{ h['returned_at'] | jalali }} } @else { <span class="badge badge-ok">در اختیار</span> }</div> } @empty { <p class="text-sm text-slate-500">—</p> }
        <h3 class="mb-1 mt-3 text-sm font-bold">سابقهٔ تعمیر</h3>
        @for (m of x['maintenance']; track m['id']) { <div class="py-1 text-sm">{{ m['title'] }} — <span class="badge">{{ m['status'] }}</span> {{ money(m['cost']) }}</div> } @empty { <p class="text-sm text-slate-500">—</p> }
        <div class="mt-4 flex justify-end"><button type="button" class="btn btn-secondary" (click)="hist.set(null)">بستن</button></div>
      </div></div>
    }
  `,
})
export class AssetsPageComponent {
  private api = inject(InventoryApi);
  private toast = inject(ToastService);
  private auth = inject(AuthService);
  money = (v: any) => faMoney(v);
  manage = () => this.auth.can('inventory.manage');
  key = signal(0);
  staff = signal<Row[]>([]);
  handover = signal<Row | null>(null);
  hist = signal<Row | null>(null);
  staffId: number | null = null;
  note = '';
  error = signal('');

  cfg: PanelConfig = {
    endpoint: 'inventory/assets', singular: 'مال', searchable: true,
    filters: [{ key: 'status', label: 'وضعیت', options: Object.entries(ST).map(([value, label]) => ({ value, label })) }],
    columns: [{ key: 'code', label: 'کد' }, { key: 'name', label: 'نام' }, { key: 'category', label: 'دسته' }, { key: 'location', label: 'مکان', path: 'location.name' }, { key: 'status', label: 'وضعیت', type: 'badge', map: ST }, { key: 'holder', label: 'تحویل‌گیرنده', path: 'staff.last_name' }, { key: 'purchase_cost', label: 'بها', type: 'money' }, { key: 'book', label: 'ارزش دفتری', path: 'depreciation.book_value', type: 'money' }],
    fields: [
      { key: 'code', label: 'کد اموال', type: 'text', required: true }, { key: 'name', label: 'نام', type: 'text', required: true }, { key: 'category', label: 'دسته', type: 'text' },
      { key: 'location_id', label: 'مکان', type: 'select', optionsFrom: { endpoint: 'inventory/locations', labelKey: 'name' } },
      { key: 'purchase_date', label: 'تاریخ خرید', type: 'date' }, { key: 'purchase_cost', label: 'بها (ریال)', type: 'number' }, { key: 'supplier', label: 'تأمین‌کننده', type: 'text' }, { key: 'serial_no', label: 'شمارهٔ سریال', type: 'text' },
      { key: 'warranty_expires_on', label: 'پایان گارانتی', type: 'date' }, { key: 'useful_life_years', label: 'عمر مفید (سال)', type: 'number' }, { key: 'salvage_value', label: 'ارزش اسقاط (ریال)', type: 'number' },
      { key: 'notes', label: 'توضیحات', type: 'textarea', full: true },
    ],
    actions: [
      { label: 'تحویل', show: (r) => this.manage() && ['available', 'assigned'].includes(r['status']), run: (r) => this.openHandover(r) },
      { label: 'بازگشت', show: (r) => this.manage() && !!r['assigned_staff_id'], run: (r) => this.doReturn(r) },
      { label: 'کنارگذاشتن', danger: true, show: (r) => this.manage() && r['status'] === 'available', run: (r) => this.retire(r) },
      { label: 'تاریخچه', run: (r) => this.api.get(`assets/${r['id']}/history`).subscribe({ next: (x) => this.hist.set(x) }) },
    ],
  };

  openHandover(r: Row): void {
    this.handover.set(r); this.staffId = null; this.note = ''; this.error.set('');
    if (!this.staff().length) this.api.get('staff-options').subscribe({ next: (x) => this.staff.set(x.data) });
  }
  doHandover(): void {
    this.api.post(`assets/${this.handover()!['id']}/handover`, { staff_id: this.staffId, condition_note: this.note }).subscribe({ next: () => { this.handover.set(null); this.toast.success('تحویل ثبت شد.'); this.key.set(this.key() + 1); }, error: (e) => this.error.set(msg(e)) });
  }
  doReturn(r: Row): void {
    const note = prompt('وضعیت مال هنگام بازگشت (اختیاری):') ?? '';
    this.api.post(`assets/${r['id']}/return`, { condition_note: note }).subscribe({ next: () => { this.toast.success('بازگشت ثبت شد.'); this.key.set(this.key() + 1); }, error: (e) => this.toast.error(msg(e)) });
  }
  retire(r: Row): void {
    if (!confirm('این مال کنار گذاشته شود؟')) return;
    this.api.put(`assets/${r['id']}/status`, { status: 'retired' }).subscribe({ next: () => { this.toast.success('انجام شد.'); this.key.set(this.key() + 1); }, error: (e) => this.toast.error(msg(e)) });
  }
}
