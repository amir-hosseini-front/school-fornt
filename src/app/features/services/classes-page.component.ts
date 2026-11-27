import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { PanelConfig, ResourcePanelComponent } from '../../shared/resource-panel.component';
import { PickedStudent, StudentPickerComponent } from '../../shared/student-picker.component';
import { Row, ServicesApi, msg } from './services.api';

const ST: Record<string, string> = { enrolled: 'ثبت‌نام‌شده', waitlist: 'لیست انتظار', cancelled: 'لغو' };

/** کلاس‌های جانبی (ورزشی، هنری، فوق‌برنامه) */
@Component({
  selector: 'app-classes-page',
  standalone: true,
  imports: [FormsModule, ResourcePanelComponent, StudentPickerComponent],
  template: `
    <div class="mx-auto max-w-6xl">
      <h1 class="mb-3 text-xl font-bold">کلاس‌های جانبی</h1>
      <app-resource-panel [cfg]="cfg" [reloadKey]="key()" [readonly]="!manage()" />
    </div>

    @if (cls(); as c) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card flex max-h-[90vh] w-full max-w-2xl flex-col p-5">
        <h2 class="mb-1 font-bold">ثبت‌نام‌شدگان «{{ c['title'] }}»</h2>
        <p class="mb-3 text-xs text-slate-500">ظرفیت: {{ c['capacity'] ?? 'نامحدود' }} — با پر شدن ظرفیت، افراد در لیست انتظار می‌مانند و با لغو یک نفر، نفر اول انتظار جایگزین (و هزینه‌اش ثبت) می‌شود.</p>
        @if (manage()) {
          <div class="mb-3 grid grid-cols-[1fr_auto_auto] items-end gap-2">
            <app-student-picker (selected)="onStudent($event)" />
            <label class="flex items-center gap-1 pb-2 text-xs"><input type="checkbox" [(ngModel)]="charge" name="clCharge" /> ثبت هزینه در شهریه</label>
            <button type="button" class="btn btn-primary" [disabled]="!pick" (click)="add()">افزودن</button>
          </div>
        }
        @if (error()) { <p class="mb-2 text-sm text-red-600">{{ error() }}</p> }
        <div class="flex-1 overflow-auto"><table class="w-full text-sm"><tbody>
          @for (e of rows(); track e['id']) {
            <tr class="border-t border-slate-100 dark:border-slate-800">
              <td class="py-2 font-medium">{{ e['student']?.first_name }} {{ e['student']?.last_name }}</td>
              <td class="py-2"><span class="badge" [class.badge-ok]="e['status'] === 'enrolled'" [class.badge-warn]="e['status'] === 'waitlist'" [class.badge-danger]="e['status'] === 'cancelled'">{{ st[e['status']] }}</span></td>
              <td class="py-2 text-end">@if (manage() && e['status'] !== 'cancelled') { <button type="button" class="text-xs text-red-600" (click)="cancel(e)">لغو</button> }</td>
            </tr>
          } @empty { <tr><td class="py-6 text-center text-slate-500">ثبت‌نامی نیست.</td></tr> }
        </tbody></table></div>
        <div class="mt-4 flex justify-end"><button type="button" class="btn btn-secondary" (click)="cls.set(null); key.set(key() + 1)">بستن</button></div>
      </div></div>
    }
  `,
})
export class ClassesPageComponent {
  private api = inject(ServicesApi);
  private toast = inject(ToastService);
  private auth = inject(AuthService);
  st = ST;
  manage = () => this.auth.can('services.manage');
  key = signal(0);
  cls = signal<Row | null>(null);
  rows = signal<Row[]>([]);
  pick: PickedStudent | null = null;
  charge = true;
  error = signal('');

  cfg: PanelConfig = {
    endpoint: 'services/classes', singular: 'کلاس', searchable: true,
    filters: [{ key: 'kind', label: 'نوع', options: [{ value: 'sports', label: 'ورزشی' }, { value: 'arts', label: 'هنری' }, { value: 'extra', label: 'فوق‌برنامه' }] }],
    columns: [{ key: 'title', label: 'کلاس' }, { key: 'kind', label: 'نوع', type: 'badge', map: { sports: 'ورزشی', arts: 'هنری', extra: 'فوق‌برنامه' } }, { key: 'teacher', label: 'مربی', path: 'teacher.last_name' }, { key: 'schedule', label: 'زمان' }, { key: 'fee', label: 'هزینه', type: 'money' }, { key: 'enrolled', label: 'ثبت‌نام' }, { key: 'capacity', label: 'ظرفیت' }, { key: 'is_active', label: 'فعال', type: 'bool' }],
    fields: [
      { key: 'title', label: 'عنوان', type: 'text', required: true, full: true },
      { key: 'kind', label: 'نوع', type: 'select', required: true, default: 'extra', options: [{ value: 'sports', label: 'ورزشی' }, { value: 'arts', label: 'هنری' }, { value: 'extra', label: 'فوق‌برنامه' }] },
      { key: 'teacher_id', label: 'مربی', type: 'select', optionsFrom: { endpoint: 'staff', labelKey: 'last_name', labelFn: (s: any) => `${s.first_name} ${s.last_name}` } },
      { key: 'classroom_id', label: 'کلاس فوق‌برنامه در ساختار (برای حضور و غیاب)', type: 'select', optionsFrom: { endpoint: 'structure/classrooms', labelKey: 'name' }, full: true },
      { key: 'schedule', label: 'زمان برگزاری', type: 'text', full: true }, { key: 'fee', label: 'هزینه (ریال)', type: 'number' }, { key: 'capacity', label: 'ظرفیت', type: 'number' },
      { key: 'starts_on', label: 'شروع', type: 'date' }, { key: 'ends_on', label: 'پایان', type: 'date' }, { key: 'is_active', label: 'فعال', type: 'checkbox', default: true },
    ],
    defaults: { kind: 'extra', is_active: true },
    actions: [{ label: 'ثبت‌نام‌شدگان', run: (r) => this.open(r) }],
  };

  open(c: Row): void { this.cls.set(c); this.error.set(''); this.load(c['id']); }
  load(id: number): void { this.api.get(`classes/${id}/enrollments`).subscribe({ next: (r) => this.rows.set(r.data) }); }
  onStudent(s: PickedStudent | null): void { this.pick = s; }
  add(): void {
    const c = this.cls()!;
    this.api.post(`classes/${c['id']}/enrollments`, { student_id: this.pick!.id, charge_fee: this.charge }).subscribe({ next: () => { this.error.set(''); this.load(c['id']); }, error: (e) => this.error.set(msg(e)) });
  }
  cancel(e: Row): void {
    if (!confirm('ثبت‌نام لغو شود؟ (شهریهٔ پرداخت‌نشدهٔ آن لغو می‌شود)')) return;
    this.api.put(`class-enrollments/${e['id']}`, { status: 'cancelled' }).subscribe({ next: () => this.load(this.cls()!['id']), error: (er) => this.toast.error(msg(er)) });
  }
}
