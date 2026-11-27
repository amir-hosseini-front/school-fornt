import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { Row, WorkflowApi, msg } from './workflow.api';

const TYPES: Record<string, string> = { text: 'متن کوتاه', textarea: 'متن بلند', number: 'عدد', date: 'تاریخ', select: 'انتخابی', checkbox: 'بله/خیر' };
const LEAVE_FIELDS = [
  { key: 'leave_type', label: 'نوع مرخصی', type: 'select', required: true, options: 'annual,sick,unpaid,mission,late,other' },
  { key: 'starts_on', label: 'از تاریخ', type: 'date', required: true, options: '' }, { key: 'ends_on', label: 'تا تاریخ', type: 'date', required: true, options: '' },
  { key: 'reason', label: 'دلیل', type: 'textarea', required: false, options: '' },
];

/** طراحی فرم‌ها و فرآیندهای تأیید */
@Component({
  selector: 'app-forms-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-5xl">
      <h1 class="mb-3 text-xl font-bold">فرم‌ها و فرآیندها</h1>
      <div class="mb-3 flex gap-1 border-b border-slate-200 dark:border-slate-700">
        <button type="button" class="px-4 py-2 text-sm" [class]="tab() === 'forms' ? 'border-b-2 border-sky-600 font-bold text-sky-700' : 'text-slate-500'" (click)="tab.set('forms')">فرم‌ها</button>
        <button type="button" class="px-4 py-2 text-sm" [class]="tab() === 'flows' ? 'border-b-2 border-sky-600 font-bold text-sky-700' : 'text-slate-500'" (click)="tab.set('flows')">فرآیندهای تأیید</button>
      </div>

      @if (tab() === 'forms') {
        <div class="mb-2 flex justify-end"><button type="button" class="btn btn-primary" (click)="newForm()">فرم جدید</button></div>
        <div class="card overflow-hidden"><table class="rtable w-full text-sm"><tbody class="divide-y divide-slate-100 dark:divide-slate-800">
          @for (f of forms(); track f['id']) {
            <tr><td class="px-4 py-2.5 font-medium" data-label="فرم">{{ f['title'] }} @if (f['kind'] === 'leave') { <span class="badge badge-warn">مرخصی</span> }</td><td class="px-4 py-2.5 text-xs" data-label="فرآیند">{{ f['flow']?.title || 'بدون فرآیند' }}</td><td class="px-4 py-2.5 text-xs" data-label="فیلد">{{ f['fields'].length }} فیلد</td><td class="px-4 py-2.5" data-label="وضعیت"><span class="badge" [class.badge-ok]="f['is_active']">{{ f['is_active'] ? 'فعال' : 'غیرفعال' }}</span></td>
              <td class="px-4 py-2 text-end" data-label=""><button type="button" class="btn btn-ghost px-2 py-1" (click)="editForm(f)">ویرایش</button><button type="button" class="btn btn-ghost px-2 py-1 text-red-600" (click)="delForm(f)">حذف</button></td></tr>
          } @empty { <tr><td class="px-4 py-10 text-center text-slate-500">فرمی تعریف نشده است.</td></tr> }
        </tbody></table></div>
      } @else {
        <div class="mb-2 flex justify-end"><button type="button" class="btn btn-primary" (click)="newFlow()">فرآیند جدید</button></div>
        <div class="card overflow-hidden"><table class="rtable w-full text-sm"><tbody class="divide-y divide-slate-100 dark:divide-slate-800">
          @for (f of flows(); track f['id']) {
            <tr><td class="px-4 py-2.5 font-medium" data-label="فرآیند">{{ f['title'] }}</td><td class="px-4 py-2.5 text-xs" data-label="مراحل">{{ stepTitles(f) }}</td><td class="px-4 py-2.5" data-label="وضعیت"><span class="badge" [class.badge-ok]="f['is_active']">{{ f['is_active'] ? 'فعال' : 'غیرفعال' }}</span></td>
              <td class="px-4 py-2 text-end" data-label=""><button type="button" class="btn btn-ghost px-2 py-1" (click)="editFlow(f)">ویرایش</button><button type="button" class="btn btn-ghost px-2 py-1 text-red-600" (click)="delFlow(f)">حذف</button></td></tr>
          } @empty { <tr><td class="px-4 py-10 text-center text-slate-500">فرآیندی تعریف نشده است.</td></tr> }
        </tbody></table></div>
      }
    </div>

    @if (fm(); as f) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card max-h-[92vh] w-full max-w-3xl overflow-auto p-5">
        <h2 class="mb-3 font-bold">{{ f['id'] ? 'ویرایش فرم' : 'فرم جدید' }}</h2>
        <div class="grid gap-3 sm:grid-cols-2">
          <div><label class="label">عنوان</label><input class="input" [(ngModel)]="f['title']" name="fmT" /></div>
          <div><label class="label">فرآیند تأیید</label><select class="input" [(ngModel)]="f['flow_id']" name="fmF"><option [ngValue]="null">انتخاب…</option>@for (x of flows(); track x['id']) { <option [ngValue]="x['id']">{{ x['title'] }}</option> }</select></div>
          <div><label class="label">نوع</label><select class="input" [(ngModel)]="f['kind']" name="fmK"><option value="general">عمومی</option><option value="leave">مرخصی کارمند (ثبت خودکار پس از تأیید)</option></select></div>
          <label class="flex items-center gap-2 pt-6 text-sm"><input type="checkbox" [(ngModel)]="f['is_active']" name="fmA" /> فعال</label>
          <div class="sm:col-span-2"><label class="label">توضیح برای درخواست‌دهنده</label><input class="input" [(ngModel)]="f['description']" name="fmD" /></div>
        </div>
        <div class="mb-1 mt-4 flex items-center justify-between"><h3 class="text-sm font-bold">فیلدها</h3><span><button type="button" class="btn btn-ghost px-2 py-1 text-xs" (click)="leaveTemplate()">قالب مرخصی</button><button type="button" class="btn btn-secondary px-2 py-1 text-xs" (click)="addField()">+ فیلد</button></span></div>
        @for (fl of fields(); track $index; let i = $index) {
          <div class="mb-2 grid grid-cols-[7rem_1fr_7rem_auto_auto] items-center gap-2">
            <input class="input" dir="ltr" placeholder="key" [(ngModel)]="fl['key']" [name]="'fk' + i" />
            <input class="input" placeholder="عنوان" [(ngModel)]="fl['label']" [name]="'fl' + i" />
            <select class="input" [(ngModel)]="fl['type']" [name]="'ft' + i">@for (k of typeKeys; track k) { <option [value]="k">{{ types[k] }}</option> }</select>
            <label class="flex items-center gap-1 text-xs"><input type="checkbox" [(ngModel)]="fl['required']" [name]="'fr' + i" /> الزامی</label>
            <button type="button" class="text-xs text-red-600" (click)="removeField(i)">حذف</button>
            @if (fl['type'] === 'select') { <input class="input col-span-5" placeholder="گزینه‌ها با ویرگول جدا شود: الف,ب,ج" [(ngModel)]="fl['options']" [name]="'fo' + i" /> }
          </div>
        }
        @if (error()) { <p class="mt-2 text-sm text-red-600">{{ error() }}</p> }
        <div class="mt-4 flex justify-end gap-2"><button type="button" class="btn btn-secondary" (click)="fm.set(null)">انصراف</button><button type="button" class="btn btn-primary" (click)="saveForm()">ذخیره</button></div>
      </div></div>
    }

    @if (fw(); as f) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card max-h-[92vh] w-full max-w-2xl overflow-auto p-5">
        <h2 class="mb-3 font-bold">{{ f['id'] ? 'ویرایش فرآیند' : 'فرآیند جدید' }}</h2>
        <div class="grid gap-3 sm:grid-cols-[1fr_auto]"><div><label class="label">عنوان</label><input class="input" [(ngModel)]="f['title']" name="fwT" /></div><label class="flex items-center gap-2 pt-6 text-sm"><input type="checkbox" [(ngModel)]="f['is_active']" name="fwA" /> فعال</label></div>
        <div class="mb-1 mt-4 flex items-center justify-between"><h3 class="text-sm font-bold">مراحل (به‌ترتیب)</h3><button type="button" class="btn btn-secondary px-2 py-1 text-xs" (click)="addStep()">+ مرحله</button></div>
        @for (s of steps(); track $index; let i = $index) {
          <div class="mb-2 grid grid-cols-[1.5rem_1fr_6rem_1fr_auto] items-center gap-2">
            <span class="text-slate-400">{{ i + 1 }}</span>
            <input class="input" placeholder="عنوان مرحله" [(ngModel)]="s['title']" [name]="'st' + i" />
            <select class="input" [(ngModel)]="s['approver_type']" [name]="'sy' + i" (ngModelChange)="s['approver'] = ''"><option value="role">نقش</option><option value="user">کاربر</option></select>
            @if (s['approver_type'] === 'role') { <select class="input" [(ngModel)]="s['approver']" [name]="'sa' + i"><option value="">نقش…</option>@for (r of roles(); track r) { <option [value]="r">{{ r }}</option> }</select> }
            @else { <select class="input" [(ngModel)]="s['approver']" [name]="'sa' + i"><option value="">کاربر…</option>@for (p of people(); track p['id']) { <option [ngValue]="p['id']">{{ p['name'] }}</option> }</select> }
            <button type="button" class="text-xs text-red-600" (click)="removeStep(i)">حذف</button>
          </div>
        }
        <p class="text-xs text-slate-500">اگر درخواست‌دهنده خودش تأییدکنندهٔ یک مرحله باشد، آن مرحله خودکار رد می‌شود (کسی خودش را تأیید نمی‌کند).</p>
        @if (error()) { <p class="mt-2 text-sm text-red-600">{{ error() }}</p> }
        <div class="mt-4 flex justify-end gap-2"><button type="button" class="btn btn-secondary" (click)="fw.set(null)">انصراف</button><button type="button" class="btn btn-primary" (click)="saveFlow()">ذخیره</button></div>
      </div></div>
    }
  `,
})
export class FormsPageComponent {
  private api = inject(WorkflowApi);
  private toast = inject(ToastService);
  types = TYPES; typeKeys = Object.keys(TYPES);
  tab = signal<'forms' | 'flows'>('forms');
  forms = signal<Row[]>([]);
  flows = signal<Row[]>([]);
  roles = signal<string[]>([]);
  people = signal<Row[]>([]);
  fm = signal<Row | null>(null);
  fields = signal<Row[]>([]);
  fw = signal<Row | null>(null);
  steps = signal<Row[]>([]);
  error = signal('');

  constructor() {
    this.load();
    this.api.get('people').subscribe({ next: (r) => { this.people.set(r.data); this.roles.set(r.roles); } });
  }
  load(): void {
    this.api.get('forms', { all: 1 }).subscribe({ next: (r) => this.forms.set(r.data) });
    this.api.get('flows', { all: 1 }).subscribe({ next: (r) => this.flows.set(r.data) });
  }

  stepTitles(f: Row): string { return (f['steps'] as Row[]).map((s) => s['title']).join(' ← '); }

  // ---- فرم ----
  newForm(): void { this.error.set(''); this.fm.set({ title: '', kind: 'general', description: '', flow_id: null, is_active: true }); this.fields.set([{ key: '', label: '', type: 'text', required: false, options: '' }]); }
  editForm(f: Row): void { this.error.set(''); this.fm.set({ ...f }); this.fields.set((f['fields'] as Row[]).map((x) => ({ ...x, options: (x['options'] ?? []).join(',') }))); }
  addField(): void { this.fields.update((l) => [...l, { key: '', label: '', type: 'text', required: false, options: '' }]); }
  removeField(i: number): void { this.fields.update((l) => l.filter((_, k) => k !== i)); }
  leaveTemplate(): void { this.fields.set(LEAVE_FIELDS.map((x) => ({ ...x }))); this.fm.update((f) => ({ ...f!, kind: 'leave', title: f!['title'] || 'درخواست مرخصی' })); }
  saveForm(): void {
    const f = this.fm()!;
    const fields = this.fields().map((x) => ({ key: x['key'], label: x['label'], type: x['type'], required: !!x['required'], options: x['type'] === 'select' ? String(x['options'] ?? '').split(',').map((o) => o.trim()).filter(Boolean) : [] }));
    const body = { title: f['title'], kind: f['kind'], description: f['description'], flow_id: f['flow_id'], is_active: !!f['is_active'], fields };
    const req = f['id'] ? this.api.put(`forms/${f['id']}`, body) : this.api.post('forms', body);
    req.subscribe({ next: () => { this.fm.set(null); this.toast.success('ذخیره شد.'); this.load(); }, error: (e) => this.error.set(msg(e)) });
  }
  delForm(f: Row): void { if (confirm('این فرم حذف شود؟')) this.api.del(`forms/${f['id']}`).subscribe({ next: () => this.load(), error: (e) => this.toast.error(msg(e)) }); }

  // ---- فرآیند ----
  newFlow(): void { this.error.set(''); this.fw.set({ title: '', is_active: true }); this.steps.set([{ title: '', approver_type: 'role', approver: '' }]); }
  editFlow(f: Row): void { this.error.set(''); this.fw.set({ ...f }); this.steps.set((f['steps'] as Row[]).map((s) => ({ ...s }))); }
  addStep(): void { this.steps.update((l) => [...l, { title: '', approver_type: 'role', approver: '' }]); }
  removeStep(i: number): void { this.steps.update((l) => l.filter((_, k) => k !== i)); }
  saveFlow(): void {
    const f = this.fw()!;
    const body = { title: f['title'], is_active: !!f['is_active'], steps: this.steps() };
    const req = f['id'] ? this.api.put(`flows/${f['id']}`, body) : this.api.post('flows', body);
    req.subscribe({ next: () => { this.fw.set(null); this.toast.success('ذخیره شد.'); this.load(); }, error: (e) => this.error.set(msg(e)) });
  }
  delFlow(f: Row): void { if (confirm('این فرآیند حذف شود؟')) this.api.del(`flows/${f['id']}`).subscribe({ next: () => this.load(), error: (e) => this.toast.error(msg(e)) }); }
}
