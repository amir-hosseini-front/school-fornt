import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { PanelConfig, ResourcePanelComponent } from '../../shared/resource-panel.component';
import { PickedStudent, StudentPickerComponent } from '../../shared/student-picker.component';
import { faDigits, faMoney } from '../../shared/jalali';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { Row, ServicesApi, msg } from './services.api';

/** سرویس مدرسه: ثبت‌نام دانش‌آموز، مسیرها، خودروها، رانندگان */
@Component({
  selector: 'app-transport-page',
  standalone: true,
  imports: [FormsModule, ResourcePanelComponent, StudentPickerComponent, JalaliPipe],
  template: `
    <div class="mx-auto max-w-6xl">
      <h1 class="mb-3 text-xl font-bold">سرویس مدرسه</h1>
      <div class="mb-3 flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-700">
        @for (t of tabs; track t.key) { <button type="button" class="whitespace-nowrap px-4 py-2 text-sm" [class]="tab() === t.key ? 'border-b-2 border-sky-600 font-bold text-sky-700' : 'text-slate-500'" (click)="tab.set(t.key)">{{ t.label }}</button> }
      </div>

      @if (tab() === 'assignments') {
        <div class="card overflow-hidden">
          <div class="flex flex-wrap items-end gap-3 border-b border-slate-100 p-3 dark:border-slate-800">
            <div><label class="label">مسیر</label><select class="input" [(ngModel)]="fRoute" name="fRoute" (change)="loadAssignments()"><option value="">همه</option>@for (r of routes(); track r['id']) { <option [value]="r['id']">{{ r['name'] }}</option> }</select></div>
            <div><label class="label">وضعیت</label><select class="input" [(ngModel)]="fStatus" name="fStatus" (change)="loadAssignments()"><option value="active">فعال</option><option value="ended">پایان‌یافته</option><option value="">همه</option></select></div>
            <span class="flex-1"></span>
            @if (canManage()) { <button type="button" class="btn btn-primary" (click)="openAssign()">ثبت‌نام دانش‌آموز در سرویس</button> }
          </div>
          <table class="rtable w-full text-sm"><tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            @for (a of assignments(); track a['id']) {
              <tr>
                <td class="px-4 py-2.5 font-medium" data-label="دانش‌آموز">{{ a['student']?.first_name }} {{ a['student']?.last_name }}</td>
                <td class="px-4 py-2.5" data-label="مسیر">{{ a['route']?.name }}</td>
                <td class="px-4 py-2.5" data-label="ایستگاه">{{ a['stop']?.name || '—' }}</td>
                <td class="px-4 py-2.5 text-xs" data-label="شروع">{{ a['started_on'] | jalali }}</td>
                <td class="px-4 py-2.5 text-xs" data-label="هزینه">{{ money(a['fee_amount']) }}</td>
                <td class="px-4 py-2.5" data-label="وضعیت"><span [class]="a['status'] === 'active' ? 'badge badge-ok' : 'badge'">{{ a['status'] === 'active' ? 'فعال' : 'پایان‌یافته' }}</span></td>
                <td class="px-4 py-2 text-end" data-label="">@if (canManage() && a['status'] === 'active') { <button type="button" class="btn btn-ghost px-2 py-1 text-red-600" (click)="end(a)">پایان سرویس</button> }</td>
              </tr>
            } @empty { <tr><td class="px-4 py-10 text-center text-slate-500">موردی نیست.</td></tr> }
          </tbody></table>
        </div>
      }
      @if (tab() === 'routes') { <app-resource-panel [cfg]="routesCfg" [reloadKey]="key()" [readonly]="!canManage()" /> }
      @if (tab() === 'vehicles') { <app-resource-panel [cfg]="vehiclesCfg" [readonly]="!canManage()" /> }
      @if (tab() === 'drivers') { <app-resource-panel [cfg]="driversCfg" [readonly]="!canManage()" /> }
    </div>

    @if (assignOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card w-full max-w-lg p-5">
        <h2 class="mb-3 font-bold">ثبت‌نام در سرویس</h2>
        <label class="label">دانش‌آموز</label>
        <app-student-picker (selected)="onStudent($event)" />
        <div class="mt-3 grid gap-3 sm:grid-cols-2">
          <div><label class="label">مسیر</label><select class="input" [(ngModel)]="form['route_id']" name="aRoute" (change)="onRoute()"><option [ngValue]="null">انتخاب…</option>@for (r of routes(); track r['id']) { <option [ngValue]="r['id']">{{ r['name'] }} ({{ r['assigned'] }}/{{ r['capacity'] ?? '∞' }})</option> }</select></div>
          <div><label class="label">ایستگاه</label><select class="input" [(ngModel)]="form['stop_id']" name="aStop"><option [ngValue]="null">—</option>@for (s of stops(); track s['id']) { <option [ngValue]="s['id']">{{ s['name'] }}</option> }</select></div>
          <div><label class="label">هزینه (ریال)</label><input class="input" type="number" [(ngModel)]="form['fee_amount']" name="aFee" /></div>
          <label class="flex items-center gap-2 pt-6 text-sm"><input type="checkbox" [(ngModel)]="form['charge_fee']" name="aCharge" /> ثبت هزینه در شهریه</label>
        </div>
        @if (error()) { <p class="mt-2 text-sm text-red-600">{{ error() }}</p> }
        <div class="mt-4 flex justify-end gap-2"><button type="button" class="btn btn-secondary" (click)="assignOpen.set(false)">انصراف</button><button type="button" class="btn btn-primary" [disabled]="!form['student_id'] || !form['route_id']" (click)="saveAssign()">ثبت</button></div>
      </div></div>
    }

    @if (stopsRoute(); as sr) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card max-h-[90vh] w-full max-w-xl overflow-auto p-5">
        <h2 class="mb-3 font-bold">ایستگاه‌های «{{ sr['name'] }}»</h2>
        @for (s of sr['stops']; track s['id']) {
          <div class="flex items-center gap-2 border-b border-slate-100 py-2 text-sm dark:border-slate-800">
            <span class="w-6 text-slate-400">{{ fa(s['sort_order']) }}</span><span class="flex-1">{{ s['name'] }}</span><span class="text-xs text-slate-500" dir="ltr">{{ s['pickup_time'] }}</span>
            <button type="button" class="text-xs text-red-600" (click)="delStop(s)">حذف</button>
          </div>
        } @empty { <p class="text-sm text-slate-500">ایستگاهی ثبت نشده است.</p> }
        <div class="mt-3 grid grid-cols-[1fr_6rem_auto] gap-2">
          <input class="input" placeholder="نام ایستگاه" [(ngModel)]="newStop['name']" name="nsName" />
          <input class="input" placeholder="ساعت 06:45" dir="ltr" [(ngModel)]="newStop['pickup_time']" name="nsTime" />
          <button type="button" class="btn btn-primary" [disabled]="!newStop['name']" (click)="addStop()">افزودن</button>
        </div>
        <div class="mt-4 flex justify-end"><button type="button" class="btn btn-secondary" (click)="stopsRoute.set(null); key.set(key() + 1)">بستن</button></div>
      </div></div>
    }
  `,
})
export class TransportPageComponent {
  private api = inject(ServicesApi);
  private toast = inject(ToastService);
  private auth = inject(AuthService);
  fa = faDigits;
  money = (v: any) => faMoney(v);

  tabs = [{ key: 'assignments', label: 'دانش‌آموزان سرویس' }, { key: 'routes', label: 'مسیرها و ایستگاه‌ها' }, { key: 'vehicles', label: 'خودروها' }, { key: 'drivers', label: 'رانندگان' }];
  tab = signal('assignments');
  key = signal(0);
  canManage = () => this.auth.can('services.manage');

  assignments = signal<Row[]>([]);
  routes = signal<Row[]>([]);
  stops = signal<Row[]>([]);
  fRoute = '';
  fStatus = 'active';
  assignOpen = signal(false);
  form: Row = {};
  error = signal('');
  stopsRoute = signal<Row | null>(null);
  newStop: Row = {};

  routesCfg: PanelConfig = {
    endpoint: 'services/routes', singular: 'مسیر', searchable: true,
    columns: [{ key: 'name', label: 'مسیر' }, { key: 'vehicle', label: 'خودرو', path: 'vehicle.plate' }, { key: 'driver', label: 'راننده', path: 'vehicle.driver.name' }, { key: 'assigned', label: 'ثبت‌نام‌شده' }, { key: 'capacity', label: 'ظرفیت' }, { key: 'fee_amount', label: 'هزینه', type: 'money' }, { key: 'is_active', label: 'فعال', type: 'bool' }],
    fields: [
      { key: 'name', label: 'نام مسیر', type: 'text', required: true },
      { key: 'vehicle_id', label: 'خودرو', type: 'select', optionsFrom: { endpoint: 'services/vehicles', labelKey: 'plate' } },
      { key: 'fee_amount', label: 'هزینهٔ دوره (ریال)', type: 'number' },
      { key: 'installments', label: 'تعداد اقساط', type: 'number', default: 1 },
      { key: 'morning_time', label: 'ساعت صبح (06:45)', type: 'text' },
      { key: 'afternoon_time', label: 'ساعت بعدازظهر (13:30)', type: 'text' },
      { key: 'is_active', label: 'فعال', type: 'checkbox', default: true },
    ],
    defaults: { is_active: true, installments: 1 },
    actions: [{ label: 'ایستگاه‌ها', run: (r) => this.stopsRoute.set(r) }],
  };
  vehiclesCfg: PanelConfig = {
    endpoint: 'services/vehicles', singular: 'خودرو', searchable: true,
    columns: [{ key: 'plate', label: 'پلاک' }, { key: 'model', label: 'مدل' }, { key: 'capacity', label: 'ظرفیت' }, { key: 'driver', label: 'راننده', path: 'driver.name' }, { key: 'insurance_expires_on', label: 'انقضای بیمه', type: 'date' }, { key: 'inspection_expires_on', label: 'انقضای معاینه', type: 'date' }, { key: 'is_active', label: 'فعال', type: 'bool' }],
    fields: [
      { key: 'plate', label: 'پلاک', type: 'text', required: true }, { key: 'model', label: 'مدل', type: 'text' }, { key: 'color', label: 'رنگ', type: 'text' },
      { key: 'capacity', label: 'ظرفیت (نفر)', type: 'number', required: true, default: 10 },
      { key: 'driver_id', label: 'راننده', type: 'select', optionsFrom: { endpoint: 'services/drivers', labelKey: 'name' } },
      { key: 'insurance_expires_on', label: 'انقضای بیمه', type: 'date' }, { key: 'inspection_expires_on', label: 'انقضای معاینهٔ فنی', type: 'date' },
      { key: 'is_active', label: 'فعال', type: 'checkbox', default: true }, { key: 'notes', label: 'توضیحات', type: 'textarea', full: true },
    ],
    defaults: { is_active: true, capacity: 10 },
  };
  driversCfg: PanelConfig = {
    endpoint: 'services/drivers', singular: 'راننده', searchable: true,
    columns: [{ key: 'name', label: 'نام' }, { key: 'mobile', label: 'موبایل' }, { key: 'license_no', label: 'شمارهٔ گواهینامه' }, { key: 'license_expires_on', label: 'انقضای گواهینامه', type: 'date' }, { key: 'is_active', label: 'فعال', type: 'bool' }],
    fields: [
      { key: 'name', label: 'نام و نام خانوادگی', type: 'text', required: true }, { key: 'mobile', label: 'موبایل', type: 'text' }, { key: 'national_id', label: 'کد ملی', type: 'text' },
      { key: 'license_no', label: 'شمارهٔ گواهینامه', type: 'text' }, { key: 'license_expires_on', label: 'انقضای گواهینامه', type: 'date' }, { key: 'is_active', label: 'فعال', type: 'checkbox', default: true },
    ],
    defaults: { is_active: true },
  };

  constructor() {
    this.api.get('routes', { all: 1 }).subscribe({ next: (r) => this.routes.set(r.data) });
    this.loadAssignments();
  }

  loadAssignments(): void { this.api.get('assignments', { route_id: this.fRoute, status: this.fStatus, per_page: 100 }).subscribe({ next: (r) => this.assignments.set(r.data) }); }

  openAssign(): void { this.form = { student_id: null, route_id: null, stop_id: null, fee_amount: null, charge_fee: true }; this.stops.set([]); this.error.set(''); this.assignOpen.set(true); }
  onStudent(s: PickedStudent | null): void { this.form['student_id'] = s?.id ?? null; }
  onRoute(): void {
    const r = this.routes().find((x) => x['id'] === this.form['route_id']);
    this.stops.set(r?.['stops'] ?? []);
    this.form['stop_id'] = null;
    this.form['fee_amount'] = r?.['fee_amount'] ?? null;
  }
  saveAssign(): void {
    this.api.post('assignments', this.form).subscribe({
      next: () => { this.assignOpen.set(false); this.toast.success('ثبت‌نام انجام شد.'); this.loadAssignments(); this.api.get('routes', { all: 1 }).subscribe({ next: (r) => this.routes.set(r.data) }); },
      error: (e) => this.error.set(msg(e)),
    });
  }
  end(a: Row): void {
    if (!confirm('سرویس این دانش‌آموز پایان یابد؟ (شهریهٔ پرداخت‌نشدهٔ سرویس لغو می‌شود)')) return;
    this.api.post(`assignments/${a['id']}/end`, {}).subscribe({ next: () => { this.toast.success('پایان یافت.'); this.loadAssignments(); }, error: (e) => this.toast.error(msg(e)) });
  }

  addStop(): void {
    const r = this.stopsRoute()!;
    this.api.post(`routes/${r['id']}/stops`, this.newStop).subscribe({
      next: (s) => { this.stopsRoute.set({ ...r, stops: [...r['stops'], s] }); this.newStop = {}; },
      error: (e) => this.toast.error(msg(e)),
    });
  }
  delStop(s: Row): void {
    const r = this.stopsRoute()!;
    this.api.del(`stops/${s['id']}`).subscribe({ next: () => this.stopsRoute.set({ ...r, stops: r['stops'].filter((x: Row) => x['id'] !== s['id']) }), error: (e) => this.toast.error(msg(e)) });
  }
}
