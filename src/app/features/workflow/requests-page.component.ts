import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { JalaliPipe, JalaliTimePipe } from '../../shared/jalali.pipe';
import { AttachmentsComponent } from './attachments.component';
import { Row, STEP_STATUS, SUBMISSION_STATUS, WorkflowApi, msg } from './workflow.api';

/** درخواست‌ها و تأیید (کارتابل) */
@Component({
  selector: 'app-requests-page',
  standalone: true,
  imports: [FormsModule, JalaliPipe, JalaliTimePipe, AttachmentsComponent],
  template: `
    <div class="mx-auto max-w-5xl">
      <div class="mb-3 flex flex-wrap items-end justify-between gap-3"><h1 class="text-xl font-bold">درخواست‌ها و تأیید</h1><button type="button" class="btn btn-primary" (click)="openNew()">ثبت درخواست جدید</button></div>
      <div class="mb-3 flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-700">
        @for (t of tabs(); track t.key) { <button type="button" class="whitespace-nowrap px-4 py-2 text-sm" [class]="scope() === t.key ? 'border-b-2 border-sky-600 font-bold text-sky-700' : 'text-slate-500'" (click)="setScope(t.key)">{{ t.label }}@if (t.key === 'inbox' && inbox() > 0) { <span class="badge badge-warn ms-1">{{ inbox() }}</span> }</button> }
      </div>
      <div class="card overflow-hidden"><table class="rtable w-full text-sm"><tbody class="divide-y divide-slate-100 dark:divide-slate-800">
        @for (s of rows(); track s['id']) {
          <tr class="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900/40" (click)="open(s['id'])">
            <td class="px-4 py-2.5" data-label="درخواست"><div class="font-medium">{{ s['title'] }}</div><div class="text-xs text-slate-500">{{ s['number'] }} · {{ s['requester']?.name }}</div></td>
            <td class="px-4 py-2.5 text-xs" data-label="فرم">{{ s['form']?.title }}</td>
            <td class="px-4 py-2.5 text-xs" data-label="تاریخ">{{ s['created_at'] | jalali }}</td>
            <td class="px-4 py-2.5" data-label="وضعیت"><span class="badge" [class.badge-ok]="s['status'] === 'approved'" [class.badge-danger]="s['status'] === 'rejected'" [class.badge-warn]="s['status'] === 'pending'">{{ st[s['status']] }}</span></td>
          </tr>
        } @empty { <tr><td class="px-4 py-10 text-center text-slate-500">موردی نیست.</td></tr> }
      </tbody></table></div>
    </div>

    @if (newOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card max-h-[90vh] w-full max-w-xl overflow-auto p-5">
        <h2 class="mb-3 font-bold">ثبت درخواست</h2>
        <label class="label">نوع درخواست</label>
        <select class="input" [ngModel]="formId()" (ngModelChange)="pickForm($event)" name="nForm"><option [ngValue]="null">انتخاب…</option>@for (f of forms(); track f['id']) { <option [ngValue]="f['id']">{{ f['title'] }}</option> }</select>
        @if (form(); as f) {
          @if (f['description']) { <p class="mt-1 text-xs text-slate-500">{{ f['description'] }}</p> }
          <p class="mt-1 text-xs text-slate-500">مراحل تأیید: {{ f['steps'].join(' ← ') }}</p>
          <div class="mt-3 space-y-3">
            @for (fl of f['fields']; track fl['key']) {
              <div>
                <label class="label">{{ fl['label'] }}@if (fl['required']) { <span class="text-red-600"> *</span> }</label>
                @switch (fl['type']) {
                  @case ('textarea') { <textarea class="input min-h-20" [(ngModel)]="data[fl['key']]" [name]="'f' + fl['key']"></textarea> }
                  @case ('number') { <input class="input" type="number" [(ngModel)]="data[fl['key']]" [name]="'f' + fl['key']" /> }
                  @case ('date') { <input class="input" type="date" [(ngModel)]="data[fl['key']]" [name]="'f' + fl['key']" /> }
                  @case ('checkbox') { <label class="flex items-center gap-2 text-sm"><input type="checkbox" [(ngModel)]="data[fl['key']]" [name]="'f' + fl['key']" /> بله</label> }
                  @case ('select') { <select class="input" [(ngModel)]="data[fl['key']]" [name]="'f' + fl['key']"><option [ngValue]="undefined">انتخاب…</option>@for (o of fl['options'] ?? []; track o) { <option [value]="o">{{ o }}</option> }</select> }
                  @default { <input class="input" [(ngModel)]="data[fl['key']]" [name]="'f' + fl['key']" /> }
                }
              </div>
            }
          </div>
        }
        @if (error()) { <p class="mt-2 text-sm text-red-600">{{ error() }}</p> }
        <div class="mt-4 flex justify-end gap-2"><button type="button" class="btn btn-secondary" (click)="newOpen.set(false)">انصراف</button><button type="button" class="btn btn-primary" [disabled]="!form()" (click)="submit()">ثبت و ارسال برای تأیید</button></div>
      </div></div>
    }

    @if (detail(); as s) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card max-h-[90vh] w-full max-w-2xl overflow-auto p-5">
        <div class="mb-2 flex flex-wrap items-center gap-2"><h2 class="font-bold">{{ s['title'] }}</h2><span class="badge" [class.badge-ok]="s['status'] === 'approved'" [class.badge-danger]="s['status'] === 'rejected'">{{ st[s['status']] }}</span><span class="text-xs text-slate-500">{{ s['number'] }}</span></div>
        <p class="mb-3 text-xs text-slate-500">درخواست‌دهنده: {{ s['requester']?.name }} · {{ s['created_at'] | jalaliTime }}</p>
        <div class="rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-900/50">
          @for (fl of s['form_snapshot']['fields']; track fl['key']) { <div class="flex gap-2 py-0.5"><span class="w-32 shrink-0 text-slate-500">{{ fl['label'] }}</span><span>{{ show(s['data'][fl['key']]) }}</span></div> }
        </div>
        <h3 class="mb-1 mt-4 text-sm font-bold">مراحل تأیید</h3>
        @for (p of s['steps']; track p['id']) {
          <div class="flex flex-wrap items-center gap-2 border-b border-slate-100 py-2 text-sm dark:border-slate-800">
            <span class="badge" [class.badge-ok]="p['status'] === 'approved'" [class.badge-danger]="p['status'] === 'rejected'" [class.badge-warn]="p['status'] === 'pending'">{{ sst[p['status']] }}</span>
            <span class="font-medium">{{ p['title'] }}</span>
            @if (p['decider']) { <span class="text-xs text-slate-500">{{ p['decider']?.name }} · {{ p['decided_at'] | jalaliTime }}</span> }
            @if (p['note']) { <span class="text-xs text-slate-500">— {{ p['note'] }}</span> }
            @if (p['signature']) { <span class="font-mono text-[10px] text-slate-400" dir="ltr" [title]="p['signature']">✓ {{ p['signature'].slice(0, 10) }}</span> }
          </div>
        }
        @if (s['actionable_step']) {
          <div class="mt-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
            <label class="label">توضیح (برای رد الزامی است)</label><input class="input" [(ngModel)]="note" name="dNote" />
            <label class="label mt-2">گذرواژهٔ شما (امضای تأیید)</label><input class="input" type="password" autocomplete="current-password" [(ngModel)]="password" name="dPw" />
            <div class="mt-3 flex gap-2"><button type="button" class="btn btn-primary" (click)="decide('approved')">تأیید و امضا</button><button type="button" class="btn btn-danger" (click)="decide('rejected')">رد</button></div>
          </div>
        }
        @if (dError()) { <p class="mt-2 text-sm text-red-600">{{ dError() }}</p> }
        <app-attachments type="submission" [id]="s['id']" [canUpload]="s['status'] === 'pending'" />
        <div class="mt-4 flex justify-between">
          @if (s['status'] === 'pending') { <button type="button" class="btn btn-ghost text-red-600" (click)="cancel()">لغو درخواست</button> } @else { <span></span> }
          <button type="button" class="btn btn-secondary" (click)="detail.set(null); load()">بستن</button>
        </div>
      </div></div>
    }
  `,
})
export class RequestsPageComponent {
  private api = inject(WorkflowApi);
  private toast = inject(ToastService);
  st = SUBMISSION_STATUS;
  sst = STEP_STATUS;
  tabs = signal<{ key: string; label: string }[]>([{ key: 'mine', label: 'درخواست‌های من' }, { key: 'inbox', label: 'در انتظار تأیید من' }, { key: 'done', label: 'تأییدهای من' }, { key: 'all', label: 'همه (مدیریتی)' }]);
  scope = signal('mine');
  inbox = signal(0);
  rows = signal<Row[]>([]);
  forms = signal<Row[]>([]);
  newOpen = signal(false);
  formId = signal<number | null>(null);
  form = signal<Row | null>(null);
  data: Row = {};
  error = signal('');
  detail = signal<Row | null>(null);
  note = '';
  password = '';
  dError = signal('');

  constructor() {
    const q = inject(ActivatedRoute).snapshot.queryParamMap;
    if (q.get('scope')) this.scope.set(q.get('scope')!);
    this.load();
    if (q.get('open')) this.open(+q.get('open')!);
  }

  setScope(k: string): void { this.scope.set(k); this.load(); }
  load(): void {
    this.api.get('submissions', { scope: this.scope(), per_page: 100 }).subscribe({ next: (r) => this.rows.set(r.data), error: (e) => { this.rows.set([]); this.toast.error(msg(e)); } });
    this.api.get('submissions/counts').subscribe({ next: (r) => this.inbox.set(r.inbox) });
  }

  openNew(): void {
    this.formId.set(null); this.form.set(null); this.data = {}; this.error.set(''); this.newOpen.set(true);
    if (!this.forms().length) this.api.get('forms/available').subscribe({ next: (r) => this.forms.set(r.data) });
  }
  pickForm(id: number | null): void { this.formId.set(id); this.form.set(this.forms().find((f) => f['id'] === id) ?? null); this.data = {}; }
  submit(): void {
    this.api.post('submissions', { form_id: this.formId(), data: this.data }).subscribe({
      next: (s) => { this.newOpen.set(false); this.toast.success('درخواست ثبت و برای تأیید ارسال شد.'); this.scope.set('mine'); this.load(); this.open(s.id); },
      error: (e) => this.error.set(msg(e)),
    });
  }

  show(v: unknown): string { return v === true ? 'بله' : v === false || v === null || v === undefined || v === '' ? '—' : String(v); }
  open(id: number): void { this.note = ''; this.password = ''; this.dError.set(''); this.api.get(`submissions/${id}`).subscribe({ next: (s) => this.detail.set(s), error: (e) => this.toast.error(msg(e)) }); }
  decide(decision: 'approved' | 'rejected'): void {
    const s = this.detail()!;
    this.api.post(`submissions/${s['id']}/steps/${s['actionable_step']}/decision`, { decision, note: this.note, password: this.password }).subscribe({
      next: () => { this.toast.success(decision === 'approved' ? 'تأیید و امضا شد.' : 'رد شد.'); this.open(s['id']); this.load(); },
      error: (e) => this.dError.set(msg(e)),
    });
  }
  cancel(): void {
    if (!confirm('این درخواست لغو شود؟')) return;
    this.api.post(`submissions/${this.detail()!['id']}/cancel`).subscribe({ next: () => { this.detail.set(null); this.load(); }, error: (e) => this.toast.error(msg(e)) });
  }
}
