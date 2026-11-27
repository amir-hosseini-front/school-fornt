import { Component, computed, input } from '@angular/core';
import { faDigits } from './jalali';

export interface ChartPoint {
  label: string;
  value: number | null;
}

/** نمودار خطی ساده (SVG) برای روند نمرات؛ خط افقی قبولی اختیاری */
@Component({
  selector: 'app-line-chart',
  standalone: true,
  template: `
    <svg dir="ltr" [attr.viewBox]="'0 0 ' + W + ' ' + H" class="h-auto w-full" role="img" [attr.aria-label]="ariaLabel()">
      @for (g of grid(); track g.y) {
        <line [attr.x1]="PAD_L" [attr.x2]="W - PAD_R" [attr.y1]="g.y" [attr.y2]="g.y" class="stroke-slate-200 dark:stroke-slate-800" stroke-width="1" />
        <text [attr.x]="PAD_L - 6" [attr.y]="g.y + 4" text-anchor="end" class="fill-slate-500 text-[10px]">{{ fa(g.value) }}</text>
      }
      @if (passY() !== null) {
        <line [attr.x1]="PAD_L" [attr.x2]="W - PAD_R" [attr.y1]="passY()" [attr.y2]="passY()" class="stroke-red-400" stroke-dasharray="4 4" stroke-width="1" />
      }
      @if (path()) { <path [attr.d]="path()" fill="none" class="stroke-brand-600 dark:stroke-brand-400" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" /> }
      @for (p of dots(); track $index) {
        <circle [attr.cx]="p.x" [attr.cy]="p.y" r="4" class="fill-brand-600 dark:fill-brand-400" />
        <text [attr.x]="p.x" [attr.y]="p.y - 9" text-anchor="middle" class="fill-slate-700 text-[10px] font-bold dark:fill-slate-200">{{ fa(p.value) }}</text>
      }
      @for (l of labels(); track $index) {
        <text [attr.x]="l.x" [attr.y]="H - 8" text-anchor="middle" class="fill-slate-500 text-[10px]">{{ l.text }}</text>
      }
    </svg>
  `,
})
export class LineChartComponent {
  points = input<ChartPoint[]>([]);
  max = input(20);
  pass = input<number | null>(null);

  readonly W = 600;
  readonly H = 240;
  readonly PAD_L = 34;
  readonly PAD_R = 14;
  private readonly PAD_T = 22;
  private readonly PAD_B = 30;

  fa = faDigits;

  private x(i: number): number {
    const n = this.points().length;
    const inner = this.W - this.PAD_L - this.PAD_R;
    return n <= 1 ? this.PAD_L + inner / 2 : this.PAD_L + (inner * i) / (n - 1);
  }

  private y(v: number): number {
    const inner = this.H - this.PAD_T - this.PAD_B;
    return this.PAD_T + inner - (Math.max(0, Math.min(v, this.max())) / (this.max() || 1)) * inner;
  }

  grid = computed(() => [0, 0.25, 0.5, 0.75, 1].map((f) => ({ value: Math.round(this.max() * f * 10) / 10, y: this.y(this.max() * f) })));
  passY = computed(() => (this.pass() === null ? null : this.y(this.pass()!)));
  dots = computed(() => this.points().map((p, i) => ({ p, i })).filter((o) => o.p.value !== null).map((o) => ({ x: this.x(o.i), y: this.y(o.p.value!), value: o.p.value! })));
  path = computed(() => this.dots().map((d, i) => `${i ? 'L' : 'M'}${d.x.toFixed(1)},${d.y.toFixed(1)}`).join(' '));
  labels = computed(() => this.points().map((p, i) => ({ x: this.x(i), text: p.label.split('—').pop()!.trim() })));
  ariaLabel = computed(() => 'نمودار روند معدل: ' + this.points().map((p) => `${p.label} ${p.value ?? 'بدون نمره'}`).join('، '));
}

/** نمودار میله‌ای ساده برای توزیع نمرات */
@Component({
  selector: 'app-bar-chart',
  standalone: true,
  template: `
    <svg dir="ltr" [attr.viewBox]="'0 0 ' + W + ' ' + H" class="h-auto w-full" role="img" [attr.aria-label]="ariaLabel()">
      @for (b of bars(); track $index) {
        <rect [attr.x]="b.x" [attr.y]="b.y" [attr.width]="b.w" [attr.height]="b.h" rx="4" class="fill-brand-500 dark:fill-brand-400" />
        <text [attr.x]="b.x + b.w / 2" [attr.y]="b.y - 5" text-anchor="middle" class="fill-slate-700 text-[11px] font-bold dark:fill-slate-200">{{ fa(b.value) }}</text>
        <text [attr.x]="b.x + b.w / 2" [attr.y]="H - 8" text-anchor="middle" class="fill-slate-500 text-[10px]">{{ b.label }}</text>
      }
      <line [attr.x1]="0" [attr.x2]="W" [attr.y1]="H - 26" [attr.y2]="H - 26" class="stroke-slate-300 dark:stroke-slate-700" />
    </svg>
  `,
})
export class BarChartComponent {
  values = input<number[]>([]);
  labels = input<string[]>([]);

  readonly W = 600;
  readonly H = 220;
  fa = faDigits;

  bars = computed(() => {
    const vals = this.values();
    const top = Math.max(1, ...vals);
    const n = vals.length || 1;
    const slot = this.W / n;
    const w = slot * 0.6;
    const base = this.H - 26;
    return vals.map((v, i) => {
      const h = (v / top) * (base - 28);
      return { x: i * slot + (slot - w) / 2, y: base - h, w, h, value: v, label: this.labels()[i] ?? '' };
    });
  });

  ariaLabel = computed(() => 'نمودار توزیع نمرات: ' + this.values().map((v, i) => `${this.labels()[i]}: ${v} نفر`).join('، '));
}
