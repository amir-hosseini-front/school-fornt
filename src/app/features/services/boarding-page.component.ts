import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { Row, ServicesApi, msg } from './services.api';

/** ثبت سوار/پیاده شدن روزانه (فهرست مسیر) */
@Component({
  selector: 'app-boarding-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-4xl">
      <h1 class="mb-3 text-xl font-bold">ثبت سوار و پیاده شدن</h1>
      <div class="card mb-3 flex flex-wrap items-end gap-3 p-3">
        <div><label class="label">مسیر</label><select class="input" [(ngModel)]="routeId" name="bRoute" (change)="load()"><option [ngValue]="null">انتخاب…</option>@for (r of routes(); track r['id']) { <option [ngValue]="r['id']">{{ r['name'] }}</option> }</select></div>
        <div><label class="label">نوبت</label><select class="input" [(ngModel)]="direction" name="bDir" (change)="load()"><option value="morning">صبح (رفت)</option><option value="afternoon">بعدازظهر (برگشت)</option></select></div>
        <div><label class="label">تاریخ (میلادی)</label><input class="input" type="date" [(ngModel)]="date" name="bDate" (change)="load()" /></div>
        <label class="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" [(ngModel)]="notify" name="bNotify" /> پیام به اولیا</label>
      </div>
      @if (data(); as d) {
        <div class="card overflow-hidden">
          <table class="rtable w-full text-sm">
            <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400"><tr><th class="px-4 py-3 text-start font-medium">دانش‌آموز</th><th class="px-4 py-3 text-start font-medium">ایستگاه</th><th class="px-4 py-3 text-start font-medium">سوار</th><th class="px-4 py-3 text-start font-medium">پیاده</th><th class="px-4 py-3"></th></tr></thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (r of d['rows']; track r['student_id']) {
                <tr>
                  <td class="px-4 py-2.5 font-medium" data-label="دانش‌آموز">{{ r['name'] }}</td>
                  <td class="px-4 py-2.5" data-label="ایستگاه">{{ r['stop'] || '—' }}</td>
                  <td class="px-4 py-2.5 text-xs" data-label="سوار">{{ time(r['board']) }}</td>
                  <td class="px-4 py-2.5 text-xs" data-label="پیاده">{{ time(r['alight']) }}</td>
                  <td class="px-4 py-2 text-end" data-label="">
                    @if (!r['board']) { <button type="button" class="btn btn-secondary px-2 py-1" (click)="log([r['student_id']], 'board')">سوار شد</button> }
                    @else if (!r['alight']) { <button type="button" class="btn btn-secondary px-2 py-1" (click)="log([r['student_id']], 'alight')">پیاده شد</button> }
                  </td>
                </tr>
              } @empty { <tr><td colspan="5" class="px-4 py-10 text-center text-slate-500">دانش‌آموزی برای این مسیر ثبت نشده است.</td></tr> }
            </tbody>
          </table>
          @if (d['rows'].length) {
            <div class="flex flex-wrap gap-2 border-t border-slate-100 p-3 dark:border-slate-800">
              <button type="button" class="btn btn-primary" (click)="logAll('board')">همه سوار شدند</button>
              <button type="button" class="btn btn-primary" (click)="logAll('alight')">همه پیاده شدند</button>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class BoardingPageComponent {
  private api = inject(ServicesApi);
  private toast = inject(ToastService);
  routes = signal<Row[]>([]);
  data = signal<Row | null>(null);
  routeId: number | null = null;
  direction: 'morning' | 'afternoon' = 'morning';
  date = new Date().toISOString().slice(0, 10);
  notify = true;

  constructor() { this.api.get('routes', { all: 1 }).subscribe({ next: (r) => this.routes.set(r.data) }); }

  time(v: string | null): string { return v ? new Date(String(v).replace(' ', 'T')).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }) : '—'; }

  load(): void {
    if (!this.routeId) return this.data.set(null);
    this.api.get('transport/roster', { route_id: this.routeId, date: this.date, direction: this.direction }).subscribe({ next: (r) => this.data.set(r), error: (e) => this.toast.error(msg(e)) });
  }

  log(ids: number[], event: 'board' | 'alight'): void {
    this.api.post('transport/logs', { route_id: this.routeId, student_ids: ids, direction: this.direction, event, date: this.date, notify: this.notify }).subscribe({ next: () => this.load(), error: (e) => this.toast.error(msg(e)) });
  }

  logAll(event: 'board' | 'alight'): void {
    const ids = this.data()!['rows'].filter((r: Row) => (event === 'board' ? !r['board'] : r['board'] && !r['alight'])).map((r: Row) => r['student_id']);
    if (!ids.length) return void this.toast.error('موردی برای ثبت نیست.');
    this.log(ids, event);
  }
}
