import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { PanelConfig, ResourcePanelComponent } from '../../shared/resource-panel.component';
import { Row, WorkflowApi } from './workflow.api';

/** آرشیو اسناد + جست‌وجوی یکپارچه در درخواست‌ها، نامه‌ها، اسناد و جلسات */
@Component({
  selector: 'app-archive-page',
  standalone: true,
  imports: [FormsModule, RouterLink, ResourcePanelComponent],
  template: `
    <div class="mx-auto max-w-6xl">
      <h1 class="mb-3 text-xl font-bold">آرشیو و جست‌وجو</h1>
      <div class="card mb-4 p-4">
        <label class="label">جست‌وجو در همهٔ بخش‌ها</label>
        <div class="flex gap-2"><input class="input" type="search" placeholder="عبارت، شماره یا موضوع…" [(ngModel)]="q" name="arQ" (keyup.enter)="search()" /><button type="button" class="btn btn-primary" (click)="search()">جست‌وجو</button></div>
        @for (g of groups(); track g['key']) {
          <h3 class="mb-1 mt-3 text-xs font-bold text-slate-500">{{ g['label'] }}</h3>
          @for (i of g['items']; track $index) { <a [routerLink]="i['link']" class="flex justify-between border-b border-slate-100 py-1.5 text-sm hover:text-sky-700 dark:border-slate-800"><span>{{ i['title'] }}</span><span class="text-xs text-slate-500">{{ i['sub'] }}</span></a> }
        }
        @if (searched() && !groups().length) { <p class="mt-3 text-sm text-slate-500">موردی پیدا نشد.</p> }
      </div>
      <h2 class="mb-2 font-bold">اسناد آرشیو</h2>
      <app-resource-panel [cfg]="cfg" [readonly]="!auth.can('workflow.manage')" />
    </div>
  `,
})
export class ArchivePageComponent {
  private api = inject(WorkflowApi);
  auth = inject(AuthService);
  q = '';
  groups = signal<Row[]>([]);
  searched = signal(false);
  cfg: PanelConfig = {
    endpoint: 'workflow/documents', singular: 'سند', searchable: true,
    columns: [{ key: 'number', label: 'شماره' }, { key: 'title', label: 'عنوان' }, { key: 'category', label: 'دسته' }, { key: 'doc_date', label: 'تاریخ', type: 'date' }, { key: 'is_confidential', label: 'محرمانه', type: 'bool' }],
    fields: [
      { key: 'title', label: 'عنوان', type: 'text', required: true, full: true }, { key: 'number', label: 'شماره', type: 'text' }, { key: 'category', label: 'دسته', type: 'text' },
      { key: 'doc_date', label: 'تاریخ سند', type: 'date' }, { key: 'is_confidential', label: 'محرمانه', type: 'checkbox' }, { key: 'content', label: 'متن / توضیحات', type: 'textarea', full: true },
    ],
  };
  search(): void { this.api.get('search', { q: this.q }).subscribe({ next: (r) => { this.groups.set(r.groups); this.searched.set(true); } }); }
}
