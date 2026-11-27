import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { Row, WorkflowApi, msg } from './workflow.api';

const ST: Record<string, string> = { open: 'باز', doing: 'در حال انجام', done: 'انجام‌شده' };
const PR: Record<string, string> = { low: 'کم', normal: 'عادی', high: 'مهم' };

/** وظایف */
@Component({
  selector: 'app-tasks-page',
  standalone: true,
  imports: [FormsModule, JalaliPipe],
  template: `
    <div class="mx-auto max-w-5xl">
      <div class="mb-3 flex flex-wrap items-end justify-between gap-3"><h1 class="text-xl font-bold">وظایف</h1><button type="button" class="btn btn-primary" (click)="open()">وظیفهٔ جدید</button></div>
      <div class="card mb-3 flex flex-wrap items-end gap-3 p-3">
        <div><label class="label">نمایش</label><select class="input" [(ngModel)]="scope" name="tScope" (change)="load()"><option value="mine">وظایف من</option><option value="created">سپرده‌شده توسط من</option>@if (canAll()) { <option value="all">همه</option> }</select></div>
        <div><label class="label">وضعیت</label><select class="input" [(ngModel)]="status" name="tSt" (change)="load()"><option value="">همه</option>@for (k of keys; track k) { <option [value]="k">{{ st[k] }}</option> }</select></div>
        <label class="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" [(ngModel)]="overdue" name="tOv" (change)="load()" /> فقط عقب‌افتاده</label>
      </div>
      <div class="card overflow-hidden"><table class="rtable w-full text-sm"><tbody class="divide-y divide-slate-100 dark:divide-slate-800">
        @for (t of rows(); track t['id']) {
          <tr>
            <td class="px-4 py-2.5" data-label="وظیفه"><div class="font-medium" [class.line-through]="t['status'] === 'done'">{{ t['title'] }}</div><div class="text-xs text-slate-500">{{ t['assignee']?.name }}@if (t['creator']) { · از طرف {{ t['creator']?.name }} }</div></td>
            <td class="px-4 py-2.5 text-xs" data-label="موعد" [class.text-red-600]="isLate(t)">{{ t['due_date'] | jalali }}</td>
            <td class="px-4 py-2.5" data-label="اولویت"><span class="badge" [class.badge-danger]="t['priority'] === 'high'">{{ pr[t['priority']] }}</span></td>
            <td class="px-4 py-2.5" data-label="وضعیت"><select class="input w-auto py-1" [ngModel]="t['status']" (ngModelChange)="setStatus(t, $event)" [name]="'ts' + t['id']">@for (k of keys; track k) { <option [value]="k">{{ st[k] }}</option> }</select></td>
            <td class="px-4 py-2 text-end" data-label=""><button type="button" class="btn btn-ghost px-2 py-1 text-red-600" (click)="remove(t)">حذف</button></td>
          </tr>
        } @empty { <tr><td class="px-4 py-10 text-center text-slate-500">وظیفه‌ای نیست.</td></tr> }
      </tbody></table></div>
    </div>

    @if (formOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card w-full max-w-md p-5">
        <h2 class="mb-3 font-bold">وظیفهٔ جدید</h2>
        <label class="label">عنوان</label><input class="input" [(ngModel)]="form['title']" name="nfT" />
        @if (canAssign()) { <label class="label mt-3">مسئول</label><select class="input" [(ngModel)]="form['assignee_id']" name="nfA"><option [ngValue]="null">خودم</option>@for (p of people(); track p['id']) { <option [ngValue]="p['id']">{{ p['name'] }}</option> }</select> }
        <div class="mt-3 grid grid-cols-2 gap-3"><div><label class="label">موعد</label><input class="input" type="date" [(ngModel)]="form['due_date']" name="nfD" /></div><div><label class="label">اولویت</label><select class="input" [(ngModel)]="form['priority']" name="nfP"><option value="low">کم</option><option value="normal">عادی</option><option value="high">مهم</option></select></div></div>
        <label class="label mt-3">توضیح</label><textarea class="input min-h-20" [(ngModel)]="form['description']" name="nfDe"></textarea>
        @if (error()) { <p class="mt-2 text-sm text-red-600">{{ error() }}</p> }
        <div class="mt-4 flex justify-end gap-2"><button type="button" class="btn btn-secondary" (click)="formOpen.set(false)">انصراف</button><button type="button" class="btn btn-primary" [disabled]="!form['title']" (click)="save()">ثبت</button></div>
      </div></div>
    }
  `,
})
export class TasksPageComponent {
  private api = inject(WorkflowApi);
  private toast = inject(ToastService);
  private auth = inject(AuthService);
  st = ST; pr = PR; keys = Object.keys(ST);
  canAll = () => this.auth.can('workflow.view|workflow.manage');
  canAssign = () => this.auth.can('workflow.manage');
  scope = 'mine'; status = ''; overdue = false;
  rows = signal<Row[]>([]);
  people = signal<Row[]>([]);
  formOpen = signal(false);
  form: Row = {};
  error = signal('');

  constructor() { this.load(); }
  load(): void { this.api.get('tasks', { scope: this.scope, status: this.status, overdue: this.overdue ? 1 : '', per_page: 100 }).subscribe({ next: (r) => this.rows.set(r.data) }); }
  isLate(t: Row): boolean { return t['status'] !== 'done' && !!t['due_date'] && new Date(t['due_date']) < new Date(new Date().toDateString()); }
  open(): void {
    this.form = { title: '', assignee_id: null, due_date: '', priority: 'normal', description: '' }; this.error.set(''); this.formOpen.set(true);
    if (this.canAssign() && !this.people().length) this.api.get('people').subscribe({ next: (r) => this.people.set(r.data) });
  }
  save(): void { this.api.post('tasks', { ...this.form, due_date: this.form['due_date'] || null }).subscribe({ next: () => { this.formOpen.set(false); this.toast.success('ثبت شد.'); this.load(); }, error: (e) => this.error.set(msg(e)) }); }
  setStatus(t: Row, status: string): void { this.api.put(`tasks/${t['id']}`, { status }).subscribe({ next: () => this.load(), error: (e) => this.toast.error(msg(e)) }); }
  remove(t: Row): void { if (confirm('این وظیفه حذف شود؟')) this.api.del(`tasks/${t['id']}`).subscribe({ next: () => this.load(), error: (e) => this.toast.error(msg(e)) }); }
}
