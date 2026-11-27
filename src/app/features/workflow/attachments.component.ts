import { HttpClient } from '@angular/common/http';
import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { ToastService } from '../../core/toast.service';
import { environment } from '../../../environments/environment';
import { Row, WorkflowApi, msg } from './workflow.api';

/** پیوست‌های یک مورد (درخواست، جلسه، سند، ...) */
@Component({
  selector: 'app-attachments',
  standalone: true,
  template: `
    <div class="mt-3">
      <div class="mb-1 flex items-center justify-between"><h3 class="text-sm font-bold">پیوست‌ها</h3>
        @if (canUpload()) { <label class="btn btn-secondary cursor-pointer px-2 py-1 text-xs">افزودن فایل<input type="file" class="hidden" (change)="upload($any($event.target))" /></label> }</div>
      @for (a of rows(); track a['id']) {
        <div class="flex items-center gap-2 border-b border-slate-100 py-1.5 text-sm dark:border-slate-800">
          <button type="button" class="flex-1 text-start text-sky-700 hover:underline" (click)="download(a)">{{ a['name'] }}</button>
          <span class="text-xs text-slate-500">{{ size(a['size']) }} · {{ a['uploader']?.name }}</span>
          @if (canUpload()) { <button type="button" class="text-xs text-red-600" (click)="remove(a)">حذف</button> }
        </div>
      } @empty { <p class="text-xs text-slate-500">پیوستی نیست.</p> }
    </div>
  `,
})
export class AttachmentsComponent {
  private api = inject(WorkflowApi);
  private http = inject(HttpClient);
  private toast = inject(ToastService);

  type = input.required<string>();
  id = input.required<number>();
  canUpload = input(true);
  rows = signal<Row[]>([]);

  constructor() { effect(() => { this.type(); this.id(); untracked(() => this.load()); }); }

  size(b: number): string { return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
  load(): void { this.api.get('attachments', { type: this.type(), id: this.id() }).subscribe({ next: (r) => this.rows.set(r.data), error: () => this.rows.set([]) }); }

  upload(input: HTMLInputElement): void {
    const f = input.files?.[0];
    if (!f) return;
    const fd = new FormData();
    fd.append('type', this.type());
    fd.append('id', String(this.id()));
    fd.append('file', f);
    this.http.post(`${environment.apiUrl}/workflow/attachments`, fd).subscribe({ next: () => { input.value = ''; this.toast.success('پیوست شد.'); this.load(); }, error: (e) => { input.value = ''; this.toast.error(msg(e)); } });
  }

  download(a: Row): void {
    this.http.get(`${environment.apiUrl}/workflow/attachments/${a['id']}/download`, { responseType: 'blob' }).subscribe({
      next: (b) => { const u = URL.createObjectURL(b); const el = document.createElement('a'); el.href = u; el.download = a['name']; el.click(); URL.revokeObjectURL(u); },
      error: (e) => this.toast.error(msg(e)),
    });
  }

  remove(a: Row): void { if (confirm('این پیوست حذف شود؟')) this.api.del(`attachments/${a['id']}`).subscribe({ next: () => this.load(), error: (e) => this.toast.error(msg(e)) }); }
}
