import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { PanelConfig, ResourcePanelComponent } from '../../shared/resource-panel.component';

/** نامه‌های ورودی و خروجی */
@Component({
  selector: 'app-letters-page',
  standalone: true,
  imports: [ResourcePanelComponent],
  template: `<div class="mx-auto max-w-6xl"><h1 class="mb-1 text-xl font-bold">نامه‌های ورودی و خروجی</h1><p class="mb-3 text-sm text-slate-500">شماره به‌صورت خودکار و پشت‌سرهم (سال + ترتیب) داده می‌شود. نامهٔ محرمانه فقط برای مدیر دیده می‌شود.</p><app-resource-panel [cfg]="cfg" [readonly]="!auth.can('workflow.manage')" /></div>`,
})
export class LettersPageComponent {
  auth = inject(AuthService);
  cfg: PanelConfig = {
    endpoint: 'workflow/letters', singular: 'نامه', searchable: true,
    filters: [{ key: 'direction', label: 'نوع', options: [{ value: 'in', label: 'ورودی' }, { value: 'out', label: 'خروجی' }] }],
    columns: [{ key: 'number', label: 'شماره' }, { key: 'direction', label: 'نوع', type: 'badge', map: { in: 'ورودی', out: 'خروجی' } }, { key: 'letter_date', label: 'تاریخ', type: 'date' }, { key: 'subject', label: 'موضوع' }, { key: 'party', label: 'فرستنده/گیرنده' }, { key: 'is_confidential', label: 'محرمانه', type: 'bool' }],
    fields: [
      { key: 'direction', label: 'نوع', type: 'select', required: true, default: 'in', options: [{ value: 'in', label: 'ورودی' }, { value: 'out', label: 'خروجی' }] },
      { key: 'letter_date', label: 'تاریخ نامه', type: 'date', required: true }, { key: 'subject', label: 'موضوع', type: 'text', required: true, full: true },
      { key: 'party', label: 'فرستنده / گیرنده', type: 'text' }, { key: 'is_confidential', label: 'محرمانه', type: 'checkbox' }, { key: 'body', label: 'متن / خلاصه', type: 'textarea', full: true },
    ],
    defaults: { direction: 'in' },
  };
}
