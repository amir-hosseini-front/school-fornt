import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { PanelConfig, ResourcePanelComponent } from '../../shared/resource-panel.component';

/** مجوزها و گواهی‌های اداری (با یادآوری انقضا) */
@Component({
  selector: 'app-permits-page',
  standalone: true,
  imports: [ResourcePanelComponent],
  template: `<div class="mx-auto max-w-5xl"><h1 class="mb-1 text-xl font-bold">مجوزهای اداری</h1><p class="mb-3 text-sm text-slate-500">ستون «روز مانده» منفی یعنی منقضی شده. ۳۰ روز مانده به انقضا، یادآوری برای مدیر و معاون ارسال می‌شود.</p><app-resource-panel [cfg]="cfg" [readonly]="!auth.can('workflow.manage')" /></div>`,
})
export class PermitsPageComponent {
  auth = inject(AuthService);
  cfg: PanelConfig = {
    endpoint: 'workflow/permits', singular: 'مجوز', searchable: true,
    filters: [{ key: 'expiring', label: 'انقضا', options: [{ value: '1', label: 'تا ۶۰ روز آینده' }] }],
    columns: [{ key: 'title', label: 'مجوز' }, { key: 'number', label: 'شماره' }, { key: 'issuer', label: 'صادرکننده' }, { key: 'issued_on', label: 'تاریخ صدور', type: 'date' }, { key: 'expires_on', label: 'انقضا', type: 'date' }, { key: 'days_left', label: 'روز مانده' }],
    fields: [
      { key: 'title', label: 'عنوان', type: 'text', required: true, full: true }, { key: 'number', label: 'شماره', type: 'text' }, { key: 'issuer', label: 'صادرکننده', type: 'text' },
      { key: 'issued_on', label: 'تاریخ صدور', type: 'date' }, { key: 'expires_on', label: 'تاریخ انقضا', type: 'date' }, { key: 'notes', label: 'توضیحات', type: 'textarea', full: true },
    ],
  };
}
