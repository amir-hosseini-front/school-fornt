import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { InventoryApi, Row } from './inventory.api';

/** اموالی که به من تحویل داده شده */
@Component({
  selector: 'app-my-assets-page',
  standalone: true,
  imports: [RouterLink, JalaliPipe],
  template: `
    <div class="mx-auto max-w-4xl">
      <div class="mb-3 flex items-end justify-between"><h1 class="text-xl font-bold">اموال من</h1><a routerLink="/inventory/maintenance" class="btn btn-secondary">درخواست تعمیر</a></div>
      <div class="grid gap-3 sm:grid-cols-2">
        @for (a of rows(); track a['id']) {
          <div class="card p-4 text-sm"><div class="font-bold">{{ a['name'] }}</div><div class="text-xs text-slate-500">کد {{ a['code'] }} · {{ a['location']?.name || 'بدون مکان' }}</div>
            @if (a['serial_no']) { <div class="text-xs text-slate-500" dir="ltr">S/N {{ a['serial_no'] }}</div> }
            @if (a['warranty_expires_on']) { <div class="mt-1 text-xs">گارانتی تا {{ a['warranty_expires_on'] | jalali }}</div> }</div>
        } @empty { <div class="card p-10 text-center text-slate-500 sm:col-span-2">مالی به شما تحویل داده نشده است.</div> }
      </div>
    </div>
  `,
})
export class MyAssetsPageComponent {
  rows = signal<Row[]>([]);
  constructor() { inject(InventoryApi).get('my-assets').subscribe({ next: (r) => this.rows.set(r.data) }); }
}
