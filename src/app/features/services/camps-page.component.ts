import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { RouterLink } from '@angular/router';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { PickedStudent, StudentPickerComponent } from '../../shared/student-picker.component';
import { Row, ServicesApi, msg } from './services.api';

const ST: Record<string, string> = { registered: 'ثبت‌نام‌شده', waitlist: 'لیست انتظار', cancelled: 'لغو' };

/** اردو و بازدید: تعریف برنامه، ثبت‌نام، رضایت‌نامه، حضور */
@Component({
  selector: 'app-camps-page',
  standalone: true,
  imports: [FormsModule, RouterLink, JalaliPipe, StudentPickerComponent],
  template: `
    <div class="mx-auto max-w-6xl">
      <div class="mb-3 flex flex-wrap items-end justify-between gap-3"><div><h1 class="text-xl font-bold">اردو و بازدیدها</h1>
        <p class="mt-1 text-sm text-slate-500">تعریف و انتشار اردو و دریافت رضایت‌نامهٔ ولی در بخش «پنل ← اردو» انجام می‌شود؛ این‌جا ثبت‌نام، لیست انتظار و حضور است.</p></div>
        <a routerLink="/portal/camps" class="btn btn-secondary">مدیریت اردوها (پنل)</a></div>
      <div class="card overflow-hidden"><table class="rtable w-full text-sm"><tbody class="divide-y divide-slate-100 dark:divide-slate-800">
        @for (c of camps(); track c['id']) {
          <tr>
            <td class="px-4 py-2.5" data-label="برنامه"><div class="font-medium">{{ c['title'] }}</div><div class="text-xs text-slate-500">{{ c['location'] }}</div></td>
            <td class="px-4 py-2.5 text-xs" data-label="تاریخ">{{ c['starts_at'] | jalali }}</td>
            <td class="px-4 py-2.5 text-xs" data-label="ظرفیت">{{ c['registered'] }} / {{ c['capacity'] ?? '∞' }} <span class="text-slate-500">(انتظار {{ c['waitlist'] }})</span></td>
            <td class="px-4 py-2.5 text-xs" data-label="رضایت‌نامه تأییدشده">{{ c['consents_approved'] }}</td>
            <td class="px-4 py-2.5" data-label="وضعیت"><span class="badge" [class.badge-ok]="c['status'] === 'published'">{{ c['status'] === 'published' ? 'باز' : 'بسته' }}</span></td>
            <td class="px-4 py-2 text-end" data-label=""><button type="button" class="btn btn-ghost px-2 py-1" (click)="open(c)">شرکت‌کنندگان</button></td>
          </tr>
        } @empty { <tr><td class="px-4 py-10 text-center text-slate-500">اردوی منتشرشده‌ای نیست.</td></tr> }
      </tbody></table></div>
    </div>

    @if (camp(); as c) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card flex max-h-[90vh] w-full max-w-3xl flex-col p-5">
        <h2 class="mb-1 font-bold">شرکت‌کنندگان «{{ c['title'] }}»</h2>
        <p class="mb-3 text-xs text-slate-500">ظرفیت: {{ c['capacity'] ?? 'نامحدود' }} · ثبت‌نام‌شده: {{ registered() }} · لیست انتظار: {{ waitCount() }} — ثبت‌نام فقط با رضایت‌نامهٔ تأییدشدهٔ ولی ممکن است.</p>
        @if (manage()) {
          <div class="mb-3 grid grid-cols-[1fr_auto_auto] items-end gap-2">
            <app-student-picker (selected)="onStudent($event)" />
            <button type="button" class="btn btn-primary" [disabled]="!pick" (click)="add()">افزودن</button>
          </div>
        }
        @if (error()) { <p class="mb-2 text-sm text-red-600">{{ error() }}</p> }
        <div class="flex-1 overflow-auto"><table class="w-full text-sm"><tbody>
          @for (p of parts(); track p['id']) {
            <tr class="border-t border-slate-100 dark:border-slate-800">
              <td class="py-2 font-medium">{{ p['student']?.first_name }} {{ p['student']?.last_name }}</td>
              <td class="py-2"><span class="badge" [class.badge-ok]="p['status'] === 'registered'" [class.badge-warn]="p['status'] === 'waitlist'" [class.badge-danger]="p['status'] === 'cancelled'">{{ st[p['status']] }}</span></td>
              <td class="py-2 text-xs">{{ p['consent'] === 'approved' ? 'رضایت ✓' : 'بدون رضایت' }}</td>
              <td class="py-2">@if (p['status'] === 'registered' && manage()) { <label class="flex items-center gap-1 text-xs"><input type="checkbox" [checked]="attended.has(p['student_id'])" (change)="toggle(p['student_id'])" /> حاضر</label> }</td>
              <td class="py-2 text-end">@if (manage() && p['status'] !== 'cancelled') { <button type="button" class="text-xs text-red-600" (click)="remove(p)">لغو</button> }</td>
            </tr>
          } @empty { <tr><td class="py-6 text-center text-slate-500">شرکت‌کننده‌ای نیست.</td></tr> }
        </tbody></table></div>
        <div class="mt-4 flex justify-between">
          @if (manage()) { <button type="button" class="btn btn-secondary" (click)="saveAttendance()">ذخیرهٔ حضور</button> } @else { <span></span> }
          <button type="button" class="btn btn-secondary" (click)="camp.set(null); loadCamps()">بستن</button>
        </div>
      </div></div>
    }
  `,
})
export class CampsPageComponent {
  private api = inject(ServicesApi);
  private toast = inject(ToastService);
  private auth = inject(AuthService);
  st = ST;
  manage = () => this.auth.can('services.manage');
    camp = signal<Row | null>(null);
  parts = signal<Row[]>([]);
  attended = new Set<number>();
  pick: PickedStudent | null = null;
  error = signal('');

  camps = signal<Row[]>([]);

  constructor() { this.loadCamps(); }
  loadCamps(): void { this.api.get('camps', { per_page: 100 }).subscribe({ next: (r) => this.camps.set(r.data) }); }

  registered = () => this.parts().filter((p) => p['status'] === 'registered').length;
  waitCount = () => this.parts().filter((p) => p['status'] === 'waitlist').length;

  open(c: Row): void { this.camp.set(c); this.error.set(''); this.loadParts(c['id']); }
  loadParts(id: number): void {
    this.api.get(`camps/${id}/participants`).subscribe({ next: (r) => { this.parts.set(r.data); this.attended = new Set(r.data.filter((p: Row) => p['attended']).map((p: Row) => p['student_id'])); } });
  }
  onStudent(s: PickedStudent | null): void { this.pick = s; }
  add(): void {
    const c = this.camp()!;
    this.api.post(`camps/${c['id']}/participants`, { student_id: this.pick!.id }).subscribe({
      next: () => { this.error.set(''); this.loadParts(c['id']); }, error: (e) => this.error.set(msg(e)),
    });
  }
  remove(p: Row): void { this.api.del(`camp-participants/${p['id']}`).subscribe({ next: () => this.loadParts(this.camp()!['id']), error: (e) => this.toast.error(msg(e)) }); }
  toggle(sid: number): void { this.attended.has(sid) ? this.attended.delete(sid) : this.attended.add(sid); }
  saveAttendance(): void { this.api.put(`camps/${this.camp()!['id']}/attendance`, { attended: [...this.attended] }).subscribe({ next: () => this.toast.success('حضور ذخیره شد.'), error: (e) => this.toast.error(msg(e)) }); }
}
