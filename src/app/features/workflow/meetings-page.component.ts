import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { JalaliPipe, JalaliTimePipe } from '../../shared/jalali.pipe';
import { AttachmentsComponent } from './attachments.component';
import { Row, WorkflowApi, msg } from './workflow.api';

const ST: Record<string, string> = { planned: 'برنامه‌ریزی‌شده', held: 'برگزارشده', finalized: 'نهایی و مهرشده', cancelled: 'لغو' };

/** جلسات، صورت‌جلسه، حضور، مصوبات و امضا */
@Component({
  selector: 'app-meetings-page',
  standalone: true,
  imports: [FormsModule, JalaliPipe, JalaliTimePipe, AttachmentsComponent],
  template: `
    <div class="mx-auto max-w-5xl">
      <div class="mb-3 flex flex-wrap items-end justify-between gap-3"><h1 class="text-xl font-bold">جلسات و صورت‌جلسه</h1><button type="button" class="btn btn-primary" (click)="openNew()">جلسهٔ جدید</button></div>
      <div class="card overflow-hidden"><table class="rtable w-full text-sm"><tbody class="divide-y divide-slate-100 dark:divide-slate-800">
        @for (m of rows(); track m['id']) {
          <tr class="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900/40" (click)="open(m['id'])">
            <td class="px-4 py-2.5" data-label="جلسه"><div class="font-medium">{{ m['title'] }}</div><div class="text-xs text-slate-500">{{ m['location'] }} · رئیس: {{ m['chair']?.name || '—' }}</div></td>
            <td class="px-4 py-2.5 text-xs" data-label="زمان">{{ m['scheduled_at'] | jalaliTime }}</td>
            <td class="px-4 py-2.5 text-xs" data-label="دعوت‌شدگان">{{ m['attendees_count'] }} نفر</td>
            <td class="px-4 py-2.5" data-label="وضعیت"><span class="badge" [class.badge-ok]="m['status'] === 'finalized'" [class.badge-danger]="m['status'] === 'cancelled'">{{ st[m['status']] }}</span></td>
          </tr>
        } @empty { <tr><td class="px-4 py-10 text-center text-slate-500">جلسه‌ای نیست.</td></tr> }
      </tbody></table></div>
    </div>

    @if (newOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card max-h-[90vh] w-full max-w-xl overflow-auto p-5">
        <h2 class="mb-3 font-bold">جلسهٔ جدید</h2>
        <label class="label">عنوان</label><input class="input" [(ngModel)]="nf['title']" name="mnT" />
        <div class="mt-3 grid grid-cols-2 gap-3"><div><label class="label">زمان</label><input class="input" type="datetime-local" [(ngModel)]="nf['scheduled_at']" name="mnS" /></div><div><label class="label">مکان</label><input class="input" [(ngModel)]="nf['location']" name="mnL" /></div>
          <div><label class="label">رئیس جلسه</label><select class="input" [(ngModel)]="nf['chair_id']" name="mnC"><option [ngValue]="null">—</option>@for (p of people(); track p['id']) { <option [ngValue]="p['id']">{{ p['name'] }}</option> }</select></div>
          <div><label class="label">دبیر جلسه</label><select class="input" [(ngModel)]="nf['secretary_id']" name="mnSe"><option [ngValue]="null">—</option>@for (p of people(); track p['id']) { <option [ngValue]="p['id']">{{ p['name'] }}</option> }</select></div></div>
        <label class="label mt-3">دستور جلسه</label><textarea class="input min-h-20" [(ngModel)]="nf['agenda']" name="mnA"></textarea>
        <div class="label mt-3">دعوت‌شدگان</div>
        <div class="grid max-h-40 grid-cols-2 gap-x-4 overflow-auto text-sm">@for (p of people(); track p['id']) { <label class="flex items-center gap-1.5"><input type="checkbox" [checked]="picked.has(p['id'])" (change)="toggle(p['id'])" /> {{ p['name'] }}</label> }</div>
        @if (error()) { <p class="mt-2 text-sm text-red-600">{{ error() }}</p> }
        <div class="mt-4 flex justify-end gap-2"><button type="button" class="btn btn-secondary" (click)="newOpen.set(false)">انصراف</button><button type="button" class="btn btn-primary" [disabled]="!nf['title'] || !nf['scheduled_at']" (click)="create()">ثبت و ارسال دعوت</button></div>
      </div></div>
    }

    @if (m(); as x) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card max-h-[92vh] w-full max-w-3xl overflow-auto p-5">
        <div class="mb-2 flex flex-wrap items-center gap-2"><h2 class="font-bold">{{ x['title'] }}</h2><span class="badge" [class.badge-ok]="x['status'] === 'finalized'">{{ st[x['status']] }}</span>@if (x['finalized_at']) { <span class="font-mono text-[10px] text-slate-400" dir="ltr" [title]="x['minutes_hash']">مهر: {{ x['minutes_hash'].slice(0, 12) }}</span> }</div>
        <p class="mb-3 text-xs text-slate-500">{{ x['scheduled_at'] | jalaliTime }} · {{ x['location'] }} · رئیس: {{ x['chair']?.name || '—' }} · دبیر: {{ x['secretary']?.name || '—' }}</p>
        @if (x['agenda']) { <h3 class="text-sm font-bold">دستور جلسه</h3><p class="mb-3 whitespace-pre-line text-sm leading-7">{{ x['agenda'] }}</p> }

        <h3 class="mb-1 text-sm font-bold">حاضران و امضا</h3>
        @for (a of x['attendees']; track a['id']) {
          <div class="flex flex-wrap items-center gap-2 py-1 text-sm">
            @if (x['can_edit']) { <input type="checkbox" [checked]="present.has(a['user_id'])" (change)="togglePresent(a['user_id'])" /> } @else { <span>{{ a['present'] ? '✓' : '✗' }}</span> }
            <span>{{ a['user']?.name }}</span>
            @if (a['signed_at']) { <span class="badge badge-ok">امضا شد</span> }
          </div>
        }
        @if (x['can_edit']) { <button type="button" class="btn btn-secondary mt-1 px-2 py-1 text-xs" (click)="saveAttendance()">ذخیرهٔ حضور</button> }

        <h3 class="mb-1 mt-4 text-sm font-bold">صورت‌جلسه</h3>
        @if (x['can_edit']) {
          <textarea class="input min-h-40" [(ngModel)]="minutes" name="mMin"></textarea>
          <div class="mt-2 flex flex-wrap gap-2"><select class="input w-auto" [(ngModel)]="status" name="mSt"><option value="planned">برنامه‌ریزی‌شده</option><option value="held">برگزارشده</option><option value="cancelled">لغو</option></select><button type="button" class="btn btn-secondary" (click)="saveMinutes()">ذخیره</button></div>
        } @else { <p class="whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm leading-7 dark:bg-slate-900/50">{{ x['minutes'] || '—' }}</p> }

        <h3 class="mb-1 mt-4 text-sm font-bold">مصوبات (وظایف)</h3>
        @for (r of x['resolutions']; track r['id']) { <div class="flex justify-between border-b border-slate-100 py-1.5 text-sm dark:border-slate-800"><span [class.line-through]="r['status'] === 'done'">{{ r['title'] }}</span><span class="text-xs text-slate-500">{{ r['assignee']?.name }} · {{ r['due_date'] | jalali }}</span></div> } @empty { <p class="text-xs text-slate-500">مصوبه‌ای ثبت نشده است.</p> }
        @if (x['can_edit']) {
          <div class="mt-2 grid grid-cols-[1fr_9rem_9rem_auto] gap-2"><input class="input" placeholder="مصوبه" [(ngModel)]="rs['title']" name="rsT" /><select class="input" [(ngModel)]="rs['assignee_id']" name="rsA"><option [ngValue]="null">مسئول…</option>@for (p of people(); track p['id']) { <option [ngValue]="p['id']">{{ p['name'] }}</option> }</select><input class="input" type="date" [(ngModel)]="rs['due_date']" name="rsD" /><button type="button" class="btn btn-primary" [disabled]="!rs['title'] || !rs['assignee_id']" (click)="addRes()">افزودن</button></div>
        }

        <app-attachments type="meeting" [id]="x['id']" [canUpload]="x['status'] !== 'finalized'" />

        @if (x['can_edit'] && x['status'] !== 'cancelled') {
          <div class="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm dark:bg-amber-950/30"><p class="mb-2">با «نهایی‌کردن»، متن صورت‌جلسه قفل و مهر می‌شود و حاضران می‌توانند امضا کنند.</p>
            <input class="input mb-2" type="password" placeholder="گذرواژهٔ شما (تأیید)" [(ngModel)]="password" name="mPw" autocomplete="current-password" /><button type="button" class="btn btn-primary" (click)="finalize()">نهایی‌کردن صورت‌جلسه</button></div>
        }
        @if (x['status'] === 'finalized' && x['my_attendance'] && !x['my_attendance']['signed_at'] && x['my_attendance']['present']) {
          <div class="mt-4 rounded-lg border border-sky-300 bg-sky-50 p-3 text-sm dark:bg-sky-950/30"><input class="input mb-2" type="password" placeholder="گذرواژهٔ شما (امضا)" [(ngModel)]="password" name="mPw2" autocomplete="current-password" /><button type="button" class="btn btn-primary" (click)="sign()">امضای صورت‌جلسه</button></div>
        }
        @if (err()) { <p class="mt-2 text-sm text-red-600">{{ err() }}</p> }
        <div class="mt-4 flex justify-end"><button type="button" class="btn btn-secondary" (click)="m.set(null); load()">بستن</button></div>
      </div></div>
    }
  `,
})
export class MeetingsPageComponent {
  private api = inject(WorkflowApi);
  private toast = inject(ToastService);
  st = ST;
  rows = signal<Row[]>([]);
  people = signal<Row[]>([]);
  newOpen = signal(false);
  nf: Row = {};
  picked = new Set<number>();
  error = signal('');
  m = signal<Row | null>(null);
  present = new Set<number>();
  minutes = '';
  status = 'planned';
  password = '';
  rs: Row = {};
  err = signal('');

  constructor() { this.load(); this.api.get('people').subscribe({ next: (r) => this.people.set(r.data) }); }
  load(): void { this.api.get('meetings', { per_page: 100 }).subscribe({ next: (r) => this.rows.set(r.data) }); }

  openNew(): void { this.nf = { title: '', scheduled_at: '', location: '', agenda: '', chair_id: null, secretary_id: null }; this.picked = new Set(); this.error.set(''); this.newOpen.set(true); }
  toggle(id: number): void { this.picked.has(id) ? this.picked.delete(id) : this.picked.add(id); }
  create(): void {
    this.api.post('meetings', { ...this.nf, attendees: [...this.picked] }).subscribe({ next: (x) => { this.newOpen.set(false); this.toast.success('جلسه ثبت شد.'); this.load(); this.open(x.id); }, error: (e) => this.error.set(msg(e)) });
  }

  open(id: number): void {
    this.err.set(''); this.password = ''; this.rs = { title: '', assignee_id: null, due_date: '' };
    this.api.get(`meetings/${id}`).subscribe({ next: (x) => this.setM(x), error: (e) => this.toast.error(msg(e)) });
  }
  private setM(x: Row): void { this.m.set(x); this.minutes = x['minutes'] ?? ''; this.status = ['planned', 'held', 'cancelled'].includes(x['status']) ? x['status'] : 'planned'; this.present = new Set(x['attendees'].filter((a: Row) => a['present']).map((a: Row) => a['user_id'])); }
  togglePresent(id: number): void { this.present.has(id) ? this.present.delete(id) : this.present.add(id); }
  saveAttendance(): void { this.api.put(`meetings/${this.m()!['id']}/attendance`, { present: [...this.present] }).subscribe({ next: () => this.toast.success('حضور ذخیره شد.'), error: (e) => this.err.set(msg(e)) }); }
  saveMinutes(): void { this.api.put(`meetings/${this.m()!['id']}`, { minutes: this.minutes, status: this.status }).subscribe({ next: (x) => { this.setM(x); this.toast.success('ذخیره شد.'); }, error: (e) => this.err.set(msg(e)) }); }
  addRes(): void { const id = this.m()!['id']; this.api.post(`meetings/${id}/resolutions`, { ...this.rs, due_date: this.rs['due_date'] || null }).subscribe({ next: () => { this.rs = { title: '', assignee_id: null, due_date: '' }; this.open(id); }, error: (e) => this.err.set(msg(e)) }); }
  finalize(): void { this.api.post(`meetings/${this.m()!['id']}/finalize`, { password: this.password }).subscribe({ next: (x) => { this.setM(x); this.password = ''; this.err.set(''); this.toast.success('صورت‌جلسه نهایی شد.'); }, error: (e) => this.err.set(msg(e)) }); }
  sign(): void { this.api.post(`meetings/${this.m()!['id']}/sign`, { password: this.password }).subscribe({ next: (x) => { this.setM(x); this.password = ''; this.err.set(''); this.toast.success('امضا شد.'); }, error: (e) => this.err.set(msg(e)) }); }
}
