import { Component, inject, signal } from '@angular/core';
import { ToastService } from '../../core/toast.service';
import { PlatformService, Row } from './platform.service';

/** ورود گروهی از فایل CSV با پیش‌نمایش و گزارش خطای هر ردیف */
@Component({
  selector: 'app-import-page',
  standalone: true,
  template: `
    <div class="mx-auto max-w-4xl space-y-4">
      <div>
        <h1 class="text-xl font-bold">ورود گروهی از فایل</h1>
        <p class="mt-1 text-sm text-slate-500">اول «بررسی بدون ثبت» را بزنید تا خطاهای فایل را ببینید؛ بعد از اصلاح، ورود نهایی را انجام دهید. ورود دانش‌آموزان از صفحهٔ «دانش‌آموزان ← ورود از فایل» است.</p>
      </div>

      <div class="card p-5">
        <div class="flex flex-wrap items-end gap-3">
          <div>
            <label class="label" for="impType">چه چیزی وارد می‌شود؟</label>
            <select id="impType" class="input" [value]="type()" (change)="setType($any($event.target).value)">
              @for (t of types(); track t['key']) { <option [value]="t['key']">{{ t['label'] }}</option> }
            </select>
          </div>
          <button type="button" class="btn btn-secondary" [disabled]="!type()" (click)="template()">دریافت فایل نمونه</button>
        </div>

        @if (current(); as c) {
          <ul class="mt-3 list-disc space-y-1 ps-5 text-xs leading-6 text-slate-600 dark:text-slate-400">
            @for (n of c['notes']; track $index) { <li>{{ n }}</li> }
          </ul>
        }

        <div class="mt-4 flex flex-wrap items-center gap-3">
          <input type="file" accept=".csv,text/csv,text/plain" class="input max-w-sm" (change)="onFile($any($event.target).files?.[0] ?? null)" aria-label="فایل CSV" />
          <button type="button" class="btn btn-secondary" [disabled]="!file() || busy()" (click)="run(true)">بررسی بدون ثبت</button>
          <button type="button" class="btn btn-primary" [disabled]="!file() || busy() || !canCommit()" (click)="run(false)">{{ busy() ? 'در حال انجام…' : 'ورود نهایی' }}</button>
        </div>
      </div>

      @if (result(); as r) {
        <div class="card p-5">
          @if (r['dry_run']) {
            <h2 class="font-bold">نتیجهٔ بررسی</h2>
            <p class="mt-1 text-sm">از {{ r['total'] }} ردیف، <b class="text-emerald-700">{{ r['valid'] }}</b> ردیف آمادهٔ ثبت و <b class="text-red-700">{{ r['failed'].length }}</b> ردیف دارای خطاست.</p>
            @if (r['sample'].length) {
              <div class="mt-3 overflow-x-auto"><table class="w-full text-xs">
                <thead><tr>@for (k of keys(r['sample'][0]); track k) { <th class="px-2 py-1 text-start font-medium text-slate-500">{{ k }}</th> }</tr></thead>
                <tbody>@for (row of r['sample']; track $index) { <tr class="border-t border-slate-100 dark:border-slate-800">@for (k of keys(row); track k) { <td class="px-2 py-1">{{ row[k] ?? '—' }}</td> }</tr> }</tbody>
              </table></div>
            }
          } @else {
            <h2 class="font-bold">نتیجهٔ ورود</h2>
            <p class="mt-1 text-sm"><b class="text-emerald-700">{{ r['created'] }}</b> مورد ثبت شد. @if (r['failed'].length) { <b class="text-red-700">{{ r['failed'].length }}</b> ردیف ثبت نشد. }</p>
          }
          @if (r['failed'].length) {
            <h3 class="mt-4 text-sm font-bold">ردیف‌های دارای خطا</h3>
            <ul class="mt-1 max-h-72 space-y-1 overflow-auto text-xs">
              @for (f of r['failed']; track f['line']) { <li class="rounded bg-red-50 px-2 py-1 text-red-800 dark:bg-red-950/30 dark:text-red-200">ردیف {{ f['line'] }}: {{ f['errors'].join(' ') }}</li> }
            </ul>
          }
        </div>
      }
    </div>
  `,
})
export class ImportPageComponent {
  private api = inject(PlatformService);
  private toast = inject(ToastService);

  types = signal<Row[]>([]);
  type = signal('');
  file = signal<File | null>(null);
  busy = signal(false);
  result = signal<Row | null>(null);
  private checked = signal(false);

  constructor() {
    this.api.importTypes().subscribe({ next: (r) => { this.types.set(r['data']); this.type.set(r['data'][0]?.['key'] ?? ''); } });
  }

  current(): Row | undefined { return this.types().find((t) => t['key'] === this.type()); }
  keys(o: Row): string[] { return Object.keys(o); }
  canCommit(): boolean { return this.checked() && !!this.result()?.['dry_run'] && this.result()!['valid'] > 0; }

  setType(t: string): void { this.type.set(t); this.reset(); }
  onFile(f: File | null): void { this.file.set(f); this.reset(); }
  private reset(): void { this.result.set(null); this.checked.set(false); }

  template(): void {
    this.api.importTemplate(this.type()).subscribe({
      next: (b) => { const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = this.type() + '-template.csv'; a.click(); URL.revokeObjectURL(u); },
      error: () => this.toast.error('دریافت فایل نمونه انجام نشد.'),
    });
  }

  run(dry: boolean): void {
    if (!this.file()) return;
    if (!dry && !confirm('ردیف‌های معتبر همین حالا ثبت می‌شوند. ادامه می‌دهید؟')) return;
    this.busy.set(true);
    this.api.importRun(this.type(), this.file()!, dry).subscribe({
      next: (r) => { this.busy.set(false); this.result.set(r); this.checked.set(dry); if (!dry) { this.toast.success(r['created'] + ' مورد ثبت شد.'); this.checked.set(false); } },
      error: (e) => { this.busy.set(false); this.toast.error(e?.error?.message ?? 'خطا در ورود فایل.'); },
    });
  }
}
