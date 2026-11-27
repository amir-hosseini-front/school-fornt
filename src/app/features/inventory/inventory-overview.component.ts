import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { faDigits, faMoney } from '../../shared/jalali';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { InventoryApi, Row } from './inventory.api';

const ST: Record<string, string> = { available: 'آزاد', assigned: 'تحویل‌شده', repair: 'در تعمیر', retired: 'کنارگذاشته', lost: 'مفقود' };

/** نمای کلی انبار و دارایی‌ها + گزارش هزینه و استهلاک */
@Component({
  selector: 'app-inventory-overview',
  standalone: true,
  imports: [RouterLink, JalaliPipe],
  template: `
    <div class="mx-auto max-w-6xl">
      <h1 class="mb-4 text-xl font-bold">{{ report() ? 'گزارش هزینه و استهلاک' : 'انبار و دارایی‌ها' }}</h1>
      @if (d(); as d) {
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <a routerLink="/inventory/assets" class="card p-4"><div class="text-xs text-slate-500">تعداد اموال</div><div class="mt-1 text-2xl font-bold">{{ fa(d['assets']['count']) }}</div><div class="text-xs text-slate-500">بها: {{ money(d['assets']['total_cost']) }}</div></a>
          <div class="card p-4"><div class="text-xs text-slate-500">ارزش دفتری فعلی</div><div class="mt-1 text-xl font-bold">{{ money(d['assets']['book_value']) }}</div><div class="text-xs text-slate-500">استهلاک انباشته: {{ money(d['assets']['accumulated_depreciation']) }}</div></div>
          <a routerLink="/inventory/maintenance" class="card p-4"><div class="text-xs text-slate-500">تعمیرات باز</div><div class="mt-1 text-2xl font-bold" [class.text-red-600]="d['maintenance']['open'] > 0">{{ fa(d['maintenance']['open']) }}</div><div class="text-xs text-slate-500">هزینهٔ کل: {{ money(d['maintenance']['total_cost']) }}</div></a>
          <a routerLink="/inventory/purchases" class="card p-4"><div class="text-xs text-slate-500">خرید در انتظار تأیید</div><div class="mt-1 text-2xl font-bold">{{ fa(d['purchases']['pending']) }}</div><div class="text-xs text-slate-500">مبلغ تأییدشده: {{ money(d['purchases']['approved_value']) }}</div></a>
        </div>
        <div class="mt-4 grid gap-4 lg:grid-cols-2">
          <div class="card p-4">
            <h2 class="mb-2 font-bold">اموال بر اساس وضعیت</h2>
            @for (k of keys(d['assets']['by_status']); track k) { <div class="flex justify-between border-b border-slate-100 py-1.5 text-sm last:border-0 dark:border-slate-800"><span>{{ st[k] || k }}</span><b>{{ fa(d['assets']['by_status'][k]) }}</b></div> } @empty { <p class="text-sm text-slate-500">—</p> }
          </div>
          <div class="card p-4">
            <h2 class="mb-2 font-bold">کالاهای کم‌موجودی</h2>
            @for (i of d['stock']['low']; track i['id']) { <div class="flex justify-between border-b border-slate-100 py-1.5 text-sm last:border-0 dark:border-slate-800"><span>{{ i['name'] }}</span><span class="text-red-600">{{ fa(i['quantity']) }} / حداقل {{ fa(i['min_stock']) }} {{ i['unit'] }}</span></div> } @empty { <p class="text-sm text-slate-500">همه‌چیز در حد کافی است.</p> }
          </div>
          @if (report()) {
            <div class="card p-4"><h2 class="mb-2 font-bold">بهای اموال بر اساس دسته</h2>
              @for (k of keys(d['assets']['by_category']); track k) { <div class="flex justify-between border-b border-slate-100 py-1.5 text-sm last:border-0 dark:border-slate-800"><span>{{ k }} ({{ fa(d['assets']['by_category'][k]['count']) }})</span><b>{{ money(d['assets']['by_category'][k]['cost']) }}</b></div> }</div>
            <div class="card p-4"><h2 class="mb-2 font-bold">پرهزینه‌ترین تعمیرات</h2>
              @for (m of d['maintenance']['top_assets']; track $index) { <div class="flex justify-between border-b border-slate-100 py-1.5 text-sm last:border-0 dark:border-slate-800"><span>{{ m['asset']?.name }} ({{ fa(m['count']) }} بار)</span><b>{{ money(m['cost']) }}</b></div> } @empty { <p class="text-sm text-slate-500">—</p> }</div>
          }
          <div class="card p-4"><h2 class="mb-2 font-bold">گارانتی در حال اتمام (۶۰ روز)</h2>
            @for (w of d['assets']['warranty_soon']; track w['id']) { <div class="flex justify-between py-1 text-sm"><span>{{ w['name'] }} ({{ w['code'] }})</span><span class="text-slate-500">{{ w['warranty_expires_on'] | jalali }}</span></div> } @empty { <p class="text-sm text-slate-500">موردی نیست.</p> }</div>
          <div class="card p-4 text-sm"><h2 class="mb-2 font-bold">ارزش موجودی انبار</h2>{{ money(d['stock']['value']) }} <span class="text-xs text-slate-500">({{ fa(d['stock']['items']) }} قلم)</span></div>
        </div>
      } @else { <div class="card p-10 text-center text-slate-500">در حال بارگذاری…</div> }
    </div>
  `,
})
export class InventoryOverviewComponent {
  private api = inject(InventoryApi);
  st = ST;
  fa = faDigits;
  money = (v: any) => faMoney(v);
  d = signal<Row | null>(null);
  report = signal(!!inject(ActivatedRoute).snapshot.data['report']);
  keys = (o: Row | any[]) => (Array.isArray(o) ? [] : Object.keys(o ?? {}));
  constructor() { this.api.get('reports/summary').subscribe({ next: (r) => this.d.set(r) }); }
}
