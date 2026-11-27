import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { faDigits } from '../../shared/jalali';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { Row, ServicesApi } from './services.api';

/** نمای کلی سرویس و خدمات جانبی */
@Component({
  selector: 'app-services-overview',
  standalone: true,
  imports: [RouterLink, JalaliPipe],
  template: `
    <div class="mx-auto max-w-6xl">
      <h1 class="mb-4 text-xl font-bold">سرویس و خدمات جانبی</h1>
      @if (d(); as d) {
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <a routerLink="/services/transport" class="card p-4"><div class="text-xs text-slate-500">دانش‌آموزان سرویس</div><div class="mt-1 text-2xl font-bold">{{ fa(d['transport']['assigned']) }}</div><div class="text-xs text-slate-500">{{ fa(d['transport']['routes']) }} مسیر · {{ fa(d['transport']['vehicles']) }} خودرو</div></a>
          <a routerLink="/services/food" class="card p-4"><div class="text-xs text-slate-500">غذای امروز</div><div class="mt-1 font-bold">{{ d['food']['today_menu'] || '—' }}</div><div class="text-xs text-slate-500">{{ fa(d['food']['today_orders']) }} سفارش</div></a>
          <a routerLink="/services/classes" class="card p-4"><div class="text-xs text-slate-500">کلاس‌های جانبی</div><div class="mt-1 text-2xl font-bold">{{ fa(d['classes']['active']) }}</div><div class="text-xs text-slate-500">{{ fa(d['classes']['enrolled']) }} ثبت‌نام فعال</div></a>
          <a routerLink="/services/buffet" class="card p-4"><div class="text-xs text-slate-500">کمبود موجودی بوفه</div><div class="mt-1 text-2xl font-bold" [class.text-red-600]="d['buffet']['low_stock'].length">{{ fa(d['buffet']['low_stock'].length) }}</div></a>
        </div>

        <div class="mt-4 grid gap-4 lg:grid-cols-2">
          <div class="card p-4">
            <h2 class="mb-2 font-bold">اردو و بازدیدهای پیش‌رو</h2>
            @for (c of d['camps']; track c['id']) { <div class="flex justify-between border-b border-slate-100 py-1.5 text-sm last:border-0 dark:border-slate-800"><span>{{ c['title'] }}</span><span class="text-slate-500">{{ c['starts_at'] | jalali }}</span></div> } @empty { <p class="text-sm text-slate-500">موردی نیست.</p> }
          </div>
          <div class="card p-4">
            <h2 class="mb-2 font-bold">هشدار انقضا (۳۰ روز آینده)</h2>
            @for (v of d['expiring']['insurance']; track v['id']) { <div class="py-1 text-sm">بیمهٔ خودرو {{ v['plate'] }}: {{ v['insurance_expires_on'] | jalali }}</div> }
            @for (v of d['expiring']['inspection']; track v['id']) { <div class="py-1 text-sm">معاینهٔ فنی {{ v['plate'] }}: {{ v['inspection_expires_on'] | jalali }}</div> }
            @for (v of d['expiring']['license']; track v['id']) { <div class="py-1 text-sm">گواهینامهٔ {{ v['name'] }}: {{ v['license_expires_on'] | jalali }}</div> }
            @if (!d['expiring']['insurance'].length && !d['expiring']['inspection'].length && !d['expiring']['license'].length) { <p class="text-sm text-slate-500">موردی نیست.</p> }
          </div>
        </div>
        @if (d['buffet']['low_stock'].length) {
          <div class="card mt-4 p-4 text-sm"><h2 class="mb-2 font-bold">کالاهای رو‌به‌اتمام بوفه</h2>@for (b of d['buffet']['low_stock']; track b['id']) { <span class="badge badge-warn me-1">{{ b['name'] }} ({{ b['stock'] }})</span> }</div>
        }
      } @else { <div class="card p-10 text-center text-slate-500">در حال بارگذاری…</div> }
    </div>
  `,
})
export class ServicesOverviewComponent {
  private api = inject(ServicesApi);
  fa = faDigits;
  d = signal<Row | null>(null);
  constructor() { this.api.get('overview').subscribe({ next: (r) => this.d.set(r) }); }
}
