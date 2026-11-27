import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { EVENT_VERSION, FIELD_LABELS, Row, errMsg, fmtDateTime } from './security.models';
import { SecurityService } from './security.service';

/** نسخه‌های قبلی رکوردها: تاریخچهٔ تغییرات دانش‌آموز، کارمند و ولی + بازگردانی */
@Component({
  selector: 'app-versions-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-4xl">
      <h1 class="mb-1 text-xl font-bold">نسخه‌های قبلی رکوردها</h1>
      <p class="mb-4 text-sm text-slate-500">هر ویرایش و حذف ثبت شده است. می‌توانید یک ویرایش را برگردانید یا رکورد حذف‌شده را دوباره بسازید. بازگردانی خودش هم در تاریخچه ثبت می‌شود.</p>

      <div class="card mb-4 flex flex-wrap items-end gap-3 p-3">
        <div><label class="label">نوع رکورد</label>
          <select class="input" [(ngModel)]="type" name="vType">@for (t of types(); track t['key']) { <option [value]="t['key']">{{ t['label'] }}</option> }</select></div>
        <div class="min-w-48 flex-1"><label class="label">نام، موبایل یا کد ملی</label><input class="input" [(ngModel)]="q" name="vQ" (keyup.enter)="search()" /></div>
        <button type="button" class="btn btn-primary" (click)="search()">جست‌وجو</button>
      </div>

      @if (results().length) {
        <div class="card mb-4 divide-y divide-slate-100 dark:divide-slate-800">
          @for (r of results(); track r['id']) {
            <button type="button" class="flex w-full items-center justify-between px-4 py-2.5 text-start text-sm hover:bg-slate-50 dark:hover:bg-slate-900/50" (click)="open(r['id'], r['name'])">
              <span class="font-medium">{{ r['name'] }}</span><span class="text-xs text-slate-500" dir="ltr">{{ r['mobile'] }}</span>
            </button>
          }
        </div>
      }

      @if (title()) {
        <h2 class="mb-2 font-bold">تاریخچهٔ «{{ title() }}» (شناسه {{ id() }}) @if (!exists()) { <span class="badge badge-danger">حذف‌شده</span> }</h2>
        <div class="space-y-3">
          @for (h of history(); track h['id']) {
            <div class="card p-4">
              <div class="mb-2 flex flex-wrap items-center gap-2 text-sm">
                <span class="badge" [class.badge-danger]="h['event'] === 'deleted'" [class.badge-ok]="h['event'] === 'created'">{{ ev[h['event']] || h['event'] }}</span>
                <span class="text-slate-500">{{ h['user_name'] || 'سیستم' }} · {{ dt(h['created_at']) }}</span>
                @if (h['revertable']) { <button type="button" class="btn btn-secondary ms-auto px-2 py-1" (click)="revert(h)">{{ h['event'] === 'deleted' ? 'بازیابی رکورد' : 'برگرداندن این ویرایش' }}</button> }
              </div>
              @if (h['changes'].length) {
                <table class="w-full text-sm">
                  <thead class="text-xs text-slate-500"><tr><th class="py-1 text-start font-medium">فیلد</th><th class="py-1 text-start font-medium">قبل</th><th class="py-1 text-start font-medium">بعد</th><th class="py-1 text-start font-medium">فعلی</th></tr></thead>
                  <tbody>
                    @for (c of h['changes']; track c['field']) {
                      <tr class="border-t border-slate-100 dark:border-slate-800"><td class="py-1.5">{{ labels[c['field']] || c['field'] }}</td><td class="py-1.5">{{ show(c['old']) }}</td><td class="py-1.5">{{ show(c['new']) }}</td><td class="py-1.5 text-slate-500">{{ show(c['current']) }}</td></tr>
                    }
                  </tbody>
                </table>
              }
            </div>
          } @empty { <div class="card p-8 text-center text-slate-500">تاریخچه‌ای ثبت نشده است.</div> }
        </div>
      }
    </div>
  `,
})
export class VersionsPageComponent {
  private api = inject(SecurityService);
  private toast = inject(ToastService);
  dt = fmtDateTime;
  ev = EVENT_VERSION;
  labels = FIELD_LABELS;

  types = signal<Row[]>([]);
  type = 'student';
  q = '';
  results = signal<Row[]>([]);
  title = signal('');
  id = signal(0);
  exists = signal(true);
  history = signal<Row[]>([]);

  constructor() {
    this.api.versionTypes().subscribe({ next: (r) => { this.types.set(r['data']); if (r['data'][0]) this.type = r['data'][0]['key']; } });
  }

  show(v: unknown): string { return v === null || v === undefined || v === '' ? '—' : String(v); }

  search(): void {
    if (this.q.trim().length < 2) return this.toast.error('حداقل دو حرف بنویسید.');
    this.api.versionSearch(this.type, this.q).subscribe({ next: (r) => this.results.set(r['data']), error: (e) => this.toast.error(errMsg(e)) });
  }

  open(id: number, name: string): void {
    this.id.set(id);
    this.title.set(name);
    this.results.set([]);
    this.load();
  }

  load(): void {
    this.api.versionHistory(this.type, this.id()).subscribe({ next: (r) => { this.history.set(r['data']); this.exists.set(r['exists']); }, error: (e) => this.toast.error(errMsg(e)) });
  }

  revert(h: Row): void {
    if (!confirm(h['event'] === 'deleted' ? 'این رکورد با اطلاعات پیش از حذف دوباره ساخته شود؟' : 'مقدارهای این ویرایش به حالت قبل برگردد؟ تغییرات بعدی همین فیلدها از بین می‌رود.')) return;
    this.api.versionRevert(h['id']).subscribe({ next: (r) => { this.toast.success(r['message']); this.load(); }, error: (e) => this.toast.error(errMsg(e)) });
  }
}
