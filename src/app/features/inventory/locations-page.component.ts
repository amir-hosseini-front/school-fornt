import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { PanelConfig, ResourcePanelComponent } from '../../shared/resource-panel.component';

/** محل‌های نگهداری (ساختمان، اتاق، انبار) */
@Component({
  selector: 'app-locations-page',
  standalone: true,
  imports: [ResourcePanelComponent],
  template: `<div class="mx-auto max-w-4xl"><h1 class="mb-3 text-xl font-bold">محل‌های نگهداری</h1><app-resource-panel [cfg]="cfg" [readonly]="!auth.can('inventory.manage')" /></div>`,
})
export class LocationsPageComponent {
  auth = inject(AuthService);
  cfg: PanelConfig = {
    endpoint: 'inventory/locations', singular: 'مکان', searchable: true,
    columns: [{ key: 'name', label: 'نام' }, { key: 'kind', label: 'نوع', type: 'badge', map: { building: 'ساختمان', room: 'اتاق', storage: 'انبار' } }, { key: 'parent', label: 'زیرمجموعهٔ', path: 'parent.name' }, { key: 'notes', label: 'توضیحات' }],
    fields: [
      { key: 'name', label: 'نام', type: 'text', required: true }, { key: 'kind', label: 'نوع', type: 'select', required: true, default: 'room', options: [{ value: 'building', label: 'ساختمان' }, { value: 'room', label: 'اتاق' }, { value: 'storage', label: 'انبار' }] },
      { key: 'parent_id', label: 'زیرمجموعهٔ', type: 'select', optionsFrom: { endpoint: 'inventory/locations', labelKey: 'name' } }, { key: 'notes', label: 'توضیحات', type: 'text', full: true },
    ],
    defaults: { kind: 'room' },
  };
}
